'use client';

import { useCallback, useState } from 'react';
import type { ScanResult } from '@/core/detection/types';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import { trackEvent } from '@/lib/analytics';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function useSmsScan() {
  const scans = useSessionScanStore((s) => s.scans);
  const latestScanId = useSessionScanStore((s) => s.latestScanId);
  const isScanning = useSessionScanStore((s) => s.isScanning);
  const runCommunicationScan = useSessionScanStore((s) => s.runCommunicationScan);
  const clearActiveReport = useSessionScanStore((s) => s.clearActiveReport);
  const clearError = useSessionScanStore((s) => s.clearError);
  const dataMode = useWorkspaceStore((s) => s.dataMode);
  const setDataMode = useWorkspaceStore((s) => s.setDataMode);

  const [message, setMessage] = useState('');
  const [senderId, setSenderId] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  const activeEntry = scans.find((s) => s.result.scanId === latestScanId) ?? null;
  const activeResult: ScanResult | null =
    activeEntry?.result.channel === 'sms' ? activeEntry.result : null;

  const submitSmsScan = useCallback(() => {
    setValidationError(null);
    setPasteNotice(null);
    clearError();

    const outcome = runCommunicationScan({
      content: message,
      mode: 'sms',
      channel: 'sms',
      senderContext: {
        smsSenderId: senderId.trim() || undefined,
      },
    });

    if (!outcome.ok) {
      setValidationError(outcome.error ?? 'Please enter a valid SMS message.');
      return;
    }

    if (dataMode === 'sample') {
      setDataMode('live');
    }

    trackEvent('scan_completed', {
      mode: 'sms',
      riskLevel: outcome.result.riskLevel,
      inputType: outcome.result.inputType,
    });
  }, [message, senderId, clearError, runCommunicationScan, dataMode, setDataMode]);

  const handlePaste = useCallback(async () => {
    setPasteNotice(null);
    if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) {
      setPasteNotice('Clipboard unavailable — press Ctrl+V inside the SMS input.');
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setPasteNotice('Clipboard is empty.');
        return;
      }
      setMessage(text.slice(0, SCANNER_MAX_LENGTH));
      setValidationError(null);
    } catch {
      setPasteNotice('Clipboard permission denied — press Ctrl+V inside the SMS input.');
    }
  }, []);

  const handleClear = useCallback(() => {
    setMessage('');
    setSenderId('');
    setValidationError(null);
    setPasteNotice(null);
    clearError();
    clearActiveReport();
  }, [clearActiveReport, clearError]);

  return {
    message,
    setMessage,
    senderId,
    setSenderId,
    validationError,
    setValidationError,
    pasteNotice,
    isScanning,
    activeResult,
    activeOriginalText: activeEntry?.transientOriginalText ?? '',
    submitSmsScan,
    handlePaste,
    handleClear,
  };
}
