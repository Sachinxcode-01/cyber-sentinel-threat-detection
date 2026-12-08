'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ScanResult } from '@/core/detection/types';
import { readAndValidateEmailFile } from '@/core/security/file-validation';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import { trackEvent } from '@/lib/analytics';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';

export type EmailInputMode = 'quick' | 'advanced' | 'eml-file';

export function useEmailScan() {
  const scans = useSessionScanStore((s) => s.scans);
  const latestScanId = useSessionScanStore((s) => s.latestScanId);
  const isScanning = useSessionScanStore((s) => s.isScanning);
  const runCommunicationScan = useSessionScanStore((s) => s.runCommunicationScan);
  const clearActiveReport = useSessionScanStore((s) => s.clearActiveReport);
  const clearError = useSessionScanStore((s) => s.clearError);
  const dataMode = useWorkspaceStore((s) => s.dataMode);
  const setDataMode = useWorkspaceStore((s) => s.setDataMode);

  const [inputMode, setInputMode] = useState<EmailInputMode>('quick');
  const [subject, setSubject] = useState('');
  const [fromAddress, setFromAddress] = useState('');
  const [replyToAddress, setReplyToAddress] = useState('');
  const [rawHeaders, setRawHeaders] = useState('');
  const [body, setBody] = useState('');
  const [rawEml, setRawEml] = useState('');
  const [uploadedFilename, setUploadedFilename] = useState<string | null>(null);
  const [uploadedFileSize, setUploadedFileSize] = useState<number | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const activeEntry = scans.find((s) => s.result.scanId === latestScanId) ?? null;
  const activeResult: ScanResult | null =
    activeEntry?.result.channel === 'email' ? activeEntry.result : null;

  const handleFileSelected = useCallback(async (file: File | null) => {
    setValidationError(null);
    if (!file) return;
    const outcome = await readAndValidateEmailFile(file);
    if (!outcome.success) {
      setValidationError(outcome.error);
      setRawEml('');
      setUploadedFilename(null);
      setUploadedFileSize(null);
      return;
    }
    setRawEml(outcome.content);
    setUploadedFilename(outcome.filename);
    setUploadedFileSize(outcome.sizeBytes);
  }, []);

  const submitEmailScan = useCallback(() => {
    setValidationError(null);
    clearError();

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (inputMode === 'eml-file' && !rawEml.trim()) {
      setValidationError('Please select a local .eml or .txt email file (max 2 MB) first.');
      return;
    }

    if (inputMode !== 'eml-file' && body.length > SCANNER_MAX_LENGTH) {
      setValidationError(
        `Email body exceeds the ${SCANNER_MAX_LENGTH.toLocaleString('en-US')} character inspection limit.`,
      );
      return;
    }

    const outcome = runCommunicationScan({
      mode: 'email',
      channel: 'email',
      email:
        inputMode === 'eml-file'
          ? { rawEml }
          : {
              subject: subject.trim() || undefined,
              from: fromAddress.trim() || undefined,
              replyTo: replyToAddress.trim() || undefined,
              rawHeaders: inputMode === 'advanced' ? rawHeaders.trim() || undefined : undefined,
              body,
            },
      signal: controller.signal,
    });

    if (!outcome.ok) {
      setValidationError(outcome.error ?? 'Unable to parse or analyze email submission.');
      return;
    }

    if (dataMode === 'sample') {
      setDataMode('live');
    }

    trackEvent('scan_completed', {
      mode: 'email',
      riskLevel: outcome.result.riskLevel,
      inputType: outcome.result.inputType,
    });
  }, [
    inputMode,
    rawEml,
    body,
    subject,
    fromAddress,
    replyToAddress,
    rawHeaders,
    clearError,
    runCommunicationScan,
    dataMode,
    setDataMode,
  ]);

  const handleClear = useCallback(() => {
    abortRef.current?.abort();
    setSubject('');
    setFromAddress('');
    setReplyToAddress('');
    setRawHeaders('');
    setBody('');
    setRawEml('');
    setUploadedFilename(null);
    setUploadedFileSize(null);
    setValidationError(null);
    clearError();
    clearActiveReport();
  }, [clearActiveReport, clearError]);

  return {
    inputMode,
    setInputMode,
    subject,
    setSubject,
    fromAddress,
    setFromAddress,
    replyToAddress,
    setReplyToAddress,
    rawHeaders,
    setRawHeaders,
    body,
    setBody,
    rawEml,
    setRawEml,
    uploadedFilename,
    uploadedFileSize,
    validationError,
    setValidationError,
    isScanning,
    activeResult,
    activeOriginalText:
      activeResult?.communicationAssessment?.parsedEmailSummary
        ? [
            activeResult.communicationAssessment.parsedEmailSummary.subject
              ? `Subject: ${activeResult.communicationAssessment.parsedEmailSummary.subject}`
              : '',
            activeEntry?.transientOriginalText ?? '',
          ]
            .filter(Boolean)
            .join('\n\n')
        : activeEntry?.transientOriginalText ?? '',
    handleFileSelected,
    submitEmailScan,
    handleClear,
  };
}
