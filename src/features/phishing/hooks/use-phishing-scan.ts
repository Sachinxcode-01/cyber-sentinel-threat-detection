'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CommunicationChannel, ScanResult } from '@/core/detection/types';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import { trackEvent } from '@/lib/analytics';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function usePhishingScan(defaultChannel: CommunicationChannel = 'unknown') {
  const scans = useSessionScanStore((s) => s.scans);
  const latestScanId = useSessionScanStore((s) => s.latestScanId);
  const isScanning = useSessionScanStore((s) => s.isScanning);
  const runCommunicationScan = useSessionScanStore((s) => s.runCommunicationScan);
  const clearActiveReport = useSessionScanStore((s) => s.clearActiveReport);
  const clearError = useSessionScanStore((s) => s.clearError);
  const dataMode = useWorkspaceStore((s) => s.dataMode);
  const setDataMode = useWorkspaceStore((s) => s.setDataMode);

  const [channel, setChannel] = useState<CommunicationChannel>(defaultChannel);
  const [content, setContent] = useState('');
  const [senderAddress, setSenderAddress] = useState('');
  const [subject, setSubject] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [cancelledNotice, setCancelledNotice] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const activeEntry = scans.find((s) => s.result.scanId === latestScanId) ?? null;
  const activeResult: ScanResult | null = activeEntry?.result ?? null;

  const submitPhishingScan = useCallback(
    (overrideText?: string) => {
      const targetText = overrideText ?? content;
      setValidationError(null);
      setPasteNotice(null);
      setCancelledNotice(null);
      clearError();

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const outcome = runCommunicationScan({
        content: targetText,
        mode: 'phishing',
        channel,
        senderContext: {
          senderAddress: senderAddress.trim() || undefined,
          subject: subject.trim() || undefined,
        },
        signal: controller.signal,
      });

      if (!outcome.ok) {
        if (outcome.cancelled) {
          setCancelledNotice('Analysis cancelled before completion.');
        } else if (outcome.error) {
          setValidationError(outcome.error);
        }
        return;
      }

      if (dataMode === 'sample') {
        setDataMode('live');
      }

      trackEvent('scan_completed', {
        mode: 'phishing',
        riskLevel: outcome.result.riskLevel,
        inputType: outcome.result.inputType,
      });
    },
    [content, channel, senderAddress, subject, clearError, runCommunicationScan, dataMode, setDataMode],
  );

  const handlePaste = useCallback(async () => {
    setPasteNotice(null);
    if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) {
      setPasteNotice('Clipboard access unavailable — press Ctrl+V inside the message field.');
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setPasteNotice('Clipboard is empty.');
        return;
      }
      setContent(text.slice(0, SCANNER_MAX_LENGTH));
      setValidationError(null);
    } catch {
      setPasteNotice('Clipboard permission denied — press Ctrl+V inside the message field.');
    }
  }, []);

  const handleClear = useCallback(() => {
    abortRef.current?.abort();
    setContent('');
    setSenderAddress('');
    setSubject('');
    setValidationError(null);
    setPasteNotice(null);
    setCancelledNotice(null);
    clearError();
    clearActiveReport();
  }, [clearActiveReport, clearError]);

  return {
    channel,
    setChannel,
    content,
    setContent,
    senderAddress,
    setSenderAddress,
    subject,
    setSubject,
    validationError,
    setValidationError,
    pasteNotice,
    cancelledNotice,
    isScanning,
    activeResult,
    activeOriginalText: activeEntry?.transientOriginalText ?? '',
    submitPhishingScan,
    handlePaste,
    handleClear,
    cancelScan: () => abortRef.current?.abort(),
  };
}
