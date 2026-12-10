'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { parseApkBuffer } from '@/core/application/apk-parser';
import { validateApkFileMetadata } from '@/core/application/archive-validator';
import type { ApkMetadataExtractionResult } from '@/core/application/metadata-extractor';
import type { ApkStaticMetadata } from '@/core/application/types';
import { ARCHIVE_LIMITS } from '@/core/security/archive-limits';
import type {
  ApkWorkerInboundMessage,
  ApkWorkerOutboundMessage,
  ApkWorkerStage,
} from '@/workers/apk-inspection.worker';

export type ApkInspectionStatus =
  | 'idle'
  | 'file-selected'
  | 'invalid-file'
  | 'inspecting'
  | 'completed'
  | 'cancelled'
  | 'error';

export interface SelectedApkInfo {
  name: string;
  sizeBytes: number;
  mimeType: string;
}

export function useApkInspection() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedInfo, setSelectedInfo] = useState<SelectedApkInfo | null>(null);
  const [status, setStatus] = useState<ApkInspectionStatus>('idle');
  const [stage, setStage] = useState<ApkWorkerStage | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<ApkStaticMetadata | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const activeRequestIdRef = useRef<string | null>(null);

  const cleanupExecution = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    activeRequestIdRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      cleanupExecution();
    };
  }, [cleanupExecution]);

  const selectFile = useCallback(
    (file: File | null) => {
      cleanupExecution();
      setMetadata(null);
      setStage(null);

      if (!file) {
        setSelectedFile(null);
        setSelectedInfo(null);
        setStatus('idle');
        setErrorMessage(null);
        setErrorCode(null);
        return;
      }

      const info: SelectedApkInfo = {
        name: file.name,
        sizeBytes: file.size,
        mimeType: file.type,
      };
      setSelectedInfo(info);

      const metaCheck = validateApkFileMetadata({
        name: file.name,
        size: file.size,
        type: file.type,
        maxBytes: ARCHIVE_LIMITS.maxApkFileBytes,
      });

      if (!metaCheck.valid) {
        setSelectedFile(null);
        setStatus('invalid-file');
        setErrorCode(metaCheck.errorCode ?? 'INVALID_SIGNATURE');
        setErrorMessage(metaCheck.errorMessage ?? 'Selected file failed validation.');
        return;
      }

      setSelectedFile(file);
      setStatus('file-selected');
      setErrorCode(null);
      setErrorMessage(null);
    },
    [cleanupExecution],
  );

  const cancelInspection = useCallback(() => {
    if (workerRef.current && activeRequestIdRef.current) {
      try {
        workerRef.current.postMessage({
          type: 'cancel',
          requestId: activeRequestIdRef.current,
        } satisfies ApkWorkerInboundMessage);
      } catch {
        // Ignore postMessage failure before terminate
      }
    }
    cleanupExecution();
    setStage(null);
    setStatus('cancelled');
    setErrorCode('CANCELLED');
    setErrorMessage('APK inspection was cancelled. Temporary buffers were released.');
  }, [cleanupExecution]);

  const clearSelection = useCallback(() => {
    cleanupExecution();
    setSelectedFile(null);
    setSelectedInfo(null);
    setMetadata(null);
    setStage(null);
    setErrorCode(null);
    setErrorMessage(null);
    setStatus('idle');
  }, [cleanupExecution]);

  const inspectSelectedFile = useCallback(
    async (fileOverride?: File): Promise<ApkMetadataExtractionResult | null> => {
      const targetFile = fileOverride ?? selectedFile;
      if (!targetFile) {
        setStatus('invalid-file');
        setErrorMessage('Select an Android .apk file before starting inspection.');
        return null;
      }

      cleanupExecution();
      setMetadata(null);
      setErrorMessage(null);
      setErrorCode(null);
      setStatus('inspecting');
      setStage('validating-archive');

      const requestId = `apk-req-${Date.now().toString(36)}`;
      activeRequestIdRef.current = requestId;
      const controller = new AbortController();
      abortRef.current = controller;

      let buffer: ArrayBuffer;
      try {
        buffer = await targetFile.arrayBuffer();
      } catch {
        setStatus('error');
        setStage(null);
        setErrorCode('READ_ERROR');
        setErrorMessage('Could not read the selected file locally.');
        return null;
      }

      if (controller.signal.aborted) {
        return null;
      }

      const handleOutcome = (outcome: ApkMetadataExtractionResult) => {
        cleanupExecution();
        setStage(null);
        if (outcome.ok) {
          setMetadata(outcome.metadata);
          setStatus('completed');
          setErrorCode(null);
          setErrorMessage(null);
        } else {
          setMetadata(null);
          setStatus('error');
          setErrorCode(outcome.code);
          setErrorMessage(outcome.error);
        }
        return outcome;
      };

      // Use isolated Web Worker when supported in the browser; fall back to bounded async execution in test runtimes
      if (typeof Worker !== 'undefined') {
        return new Promise<ApkMetadataExtractionResult | null>((resolve) => {
          let worker: Worker;
          try {
            worker = new Worker(
              new URL('../../../workers/apk-inspection.worker.ts', import.meta.url),
            );
          } catch {
            // Fallback if bundler worker construction is unavailable
            parseApkBuffer(buffer, {
              fileName: targetFile.name,
              fileSizeBytes: targetFile.size,
              mimeType: targetFile.type,
              maxApkFileBytes: ARCHIVE_LIMITS.maxApkFileBytes,
              signal: controller.signal,
            })
              .then((res) => resolve(handleOutcome(res)))
              .catch(() => {
                cleanupExecution();
                setStatus('error');
                setStage(null);
                setErrorMessage('Unexpected error inspecting APK metadata.');
                resolve(null);
              });
            return;
          }

          workerRef.current = worker;

          timeoutRef.current = setTimeout(() => {
            cleanupExecution();
            setStage(null);
            setStatus('error');
            setErrorCode('PROCESSING_TIMEOUT');
            setErrorMessage(
              `APK inspection exceeded the ${Math.round(ARCHIVE_LIMITS.processingTimeoutMs / 1000)}s processing limit and was stopped safely.`,
            );
            resolve(null);
          }, ARCHIVE_LIMITS.processingTimeoutMs);

          worker.onmessage = (event: MessageEvent<ApkWorkerOutboundMessage>) => {
            const msg = event.data;
            if (!msg || msg.requestId !== requestId) return;

            if (msg.type === 'progress') {
              setStage(msg.stage);
              return;
            }
            if (msg.type === 'result') {
              resolve(handleOutcome(msg.outcome));
              return;
            }
            if (msg.type === 'error') {
              cleanupExecution();
              setStage(null);
              setStatus('error');
              setErrorCode('WORKER_ERROR');
              setErrorMessage(msg.message);
              resolve(null);
            }
          };

          worker.onerror = () => {
            cleanupExecution();
            setStage(null);
            setStatus('error');
            setErrorCode('WORKER_ERROR');
            setErrorMessage('APK inspection worker terminated unexpectedly.');
            resolve(null);
          };

          // Transfer ArrayBuffer ownership so main thread does not retain duplicate APK bytes
          worker.postMessage(
            {
              type: 'inspect',
              requestId,
              fileName: targetFile.name,
              fileSizeBytes: targetFile.size,
              mimeType: targetFile.type,
              maxApkFileBytes: ARCHIVE_LIMITS.maxApkFileBytes,
              buffer,
            } satisfies ApkWorkerInboundMessage,
            [buffer],
          );
        });
      }

      try {
        const outcome = await parseApkBuffer(buffer, {
          fileName: targetFile.name,
          fileSizeBytes: targetFile.size,
          mimeType: targetFile.type,
          maxApkFileBytes: ARCHIVE_LIMITS.maxApkFileBytes,
          signal: controller.signal,
        });
        return handleOutcome(outcome);
      } catch {
        cleanupExecution();
        setStage(null);
        setStatus('error');
        setErrorCode('UNEXPECTED_ERROR');
        setErrorMessage('Unexpected error inspecting APK metadata.');
        return null;
      }
    },
    [selectedFile, cleanupExecution],
  );

  return {
    selectedFile,
    selectedInfo,
    status,
    stage,
    errorCode,
    errorMessage,
    metadata,
    selectFile,
    inspectSelectedFile,
    cancelInspection,
    clearSelection,
  };
}
