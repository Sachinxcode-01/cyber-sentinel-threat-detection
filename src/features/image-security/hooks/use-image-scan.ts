'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { validateImageBytes } from '@/core/image/image-validator';
import {
  DEFAULT_PREPROCESSING,
  type PreprocessingSettings,
} from '@/core/image/image-preprocessor';
import { normalizeOcrLanguages } from '@/core/ocr/language-registry';
import { terminateSharedOcrEngine, type OcrProgressEvent } from '@/core/ocr/ocr-engine';
import {
  analyzeSingleImage,
  disposeVisualAssessment,
  type VisualImageAssessment,
} from '@/services/visual-analysis/image-analysis.service';
import { useSessionScanStore } from '@/stores/session-scan.store';

export type ImageScanStage =
  | 'idle'
  | 'selected'
  | 'loading-assets'
  | 'recognizing'
  | 'analyzing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export function useImageScan() {
  const [files, setFiles] = useState<File[]>([]);
  const [activeFile, setActiveFile] = useState<File | null>(null);
  const [assessment, setAssessment] = useState<VisualImageAssessment | null>(null);
  const [stage, setStage] = useState<ImageScanStage>('idle');
  const [progress, setProgress] = useState<OcrProgressEvent | null>(null);
  const [languages, setLanguages] = useState<string[]>(['eng']);
  const [preprocessing, setPreprocessing] = useState<PreprocessingSettings>(DEFAULT_PREPROCESSING);
  const [channelHint, setChannelHint] = useState<'unknown' | 'whatsapp' | 'sms' | 'email' | 'general-text'>('unknown');
  const [error, setError] = useState<string | null>(null);
  const [multiMode, setMultiMode] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const addScanResult = useSessionScanStore((s) => s.addScanResult);

  const validateFiles = useCallback(async (incoming: File[]): Promise<File[]> => {
    const accepted: File[] = [];
    for (const file of incoming) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const outcome = validateImageBytes(bytes, file.type);
      if (!outcome.success) {
        setError(outcome.error.message);
      } else {
        accepted.push(file);
      }
    }
    return accepted;
  }, []);

  const selectFiles = useCallback(
    async (incoming: File[]) => {
      setError(null);
      const accepted = await validateFiles(incoming);
      if (accepted.length === 0) return;
      setFiles((prev) => {
        const next = [...prev, ...accepted].slice(0, 5);
        return next;
      });
      setActiveFile((prev) => prev ?? accepted[0] ?? null);
      setStage('selected');
    },
    [validateFiles],
  );

  const removeFile = useCallback((target: File) => {
    setFiles((prev) => {
      const next = prev.filter((f) => f !== target);
      setActiveFile((cur) => (cur === target ? (next[0] ?? null) : cur));
      if (next.length === 0) setStage('idle');
      return next;
    });
  }, []);

  const clearAll = useCallback(async () => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (assessment) disposeVisualAssessment(assessment);
    await terminateSharedOcrEngine();
    setFiles([]);
    setActiveFile(null);
    setAssessment(null);
    setStage('idle');
    setProgress(null);
    setError(null);
    setPreprocessing(DEFAULT_PREPROCESSING);
  }, [assessment]);

  const cancel = useCallback(async () => {
    abortRef.current?.abort();
    abortRef.current = null;
    await terminateSharedOcrEngine();
    setStage('cancelled');
    setProgress(null);
  }, []);

  const runAnalysis = useCallback(async () => {
    const file = activeFile;
    if (!file) {
      setError('Select an image first.');
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    setStage('loading-assets');
    setProgress(null);
    try {
      const result = await analyzeSingleImage(file, {
        languages: normalizeOcrLanguages(languages),
        preprocessing,
        signal: controller.signal,
        channelHint,
        onProgress: (event) => {
          setProgress(event);
          if (event.status === 'recognizing text') setStage('recognizing');
          else if (event.status.includes('loading')) setStage('loading-assets');
        },
      });
      if (controller.signal.aborted) {
        setStage('cancelled');
        return;
      }
      if (assessment) disposeVisualAssessment(assessment);
      setAssessment(result);
      if (result.error) {
        setStage('failed');
        setError(result.error);
      } else {
        setStage(result.scan ? 'completed' : 'completed');
        if (result.scan) {
          addScanResult(result.scan, result.ocr.text);
        }
      }
    } catch (err) {
      setStage('failed');
      setError(err instanceof Error ? err.message : 'Image analysis failed.');
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }, [activeFile, languages, preprocessing, channelHint, addScanResult, assessment]);

  /** Re-runs detection over user-corrected text via the shared session store. */
  const analyzeCorrectedText = useCallback(
    (correctedText: string) => {
      if (!assessment) return;
      const runScan = useSessionScanStore.getState().runScan;
      const outcome = runScan({ content: correctedText, mode: 'unified', channel: channelHint });
      if (outcome.ok) {
        setAssessment((prev) =>
          prev ? { ...prev, scan: outcome.result } : prev,
        );
        setStage('completed');
      } else {
        setError(outcome.error ?? 'Corrected-text analysis failed.');
      }
    },
    [assessment, channelHint],
  );

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      void terminateSharedOcrEngine();
    };
  }, []);

  return {
    files,
    setFiles,
    activeFile,
    setActiveFile,
    assessment,
    setAssessment,
    stage,
    setStage,
    progress,
    languages,
    setLanguages,
    preprocessing,
    setPreprocessing,
    channelHint,
    setChannelHint,
    error,
    setError,
    multiMode,
    setMultiMode,
    selectFiles,
    removeFile,
    clearAll,
    cancel,
    runAnalysis,
    analyzeCorrectedText,
  };
}
