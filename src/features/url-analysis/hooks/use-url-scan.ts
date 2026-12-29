'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ScanResult } from '@/core/detection/types';
import { urlInputSchema, type ReputationProviderId } from '@/core/security/validation';
import { REPUTATION_MAX_URL_LENGTH } from '@/core/security/validation';
import type { ProviderStatusMetadata } from '@/services/intelligence/providers/provider.interface';
import type { ReputationAggregationOutput } from '@/services/intelligence/reputation-aggregator';
import { trackEvent } from '@/lib/analytics';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';

export type ReputationFlowState =
  | 'idle'
  | 'consent-required'
  | 'consent-declined'
  | 'ineligible'
  | 'checking'
  | 'completed'
  | 'cancelled'
  | 'error';

export function useUrlScan() {
  const scans = useSessionScanStore((s) => s.scans);
  const latestScanId = useSessionScanStore((s) => s.latestScanId);
  const isScanning = useSessionScanStore((s) => s.isScanning);
  const runScan = useSessionScanStore((s) => s.runScan);
  const updateScanReputation = useSessionScanStore((s) => s.updateScanReputation);
  const clearActiveReport = useSessionScanStore((s) => s.clearActiveReport);
  const clearError = useSessionScanStore((s) => s.clearError);
  const dataMode = useWorkspaceStore((s) => s.dataMode);
  const setDataMode = useWorkspaceStore((s) => s.setDataMode);

  const [inputValue, setInputValue] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [enableExternalCheck, setEnableExternalCheck] = useState(false);
  const [selectedProviders, setSelectedProviders] = useState<ReputationProviderId[]>([
    'google-safe-browsing',
    'urlhaus',
    'virustotal',
    'alienvault-otx',
  ]);
  const [reputationState, setReputationState] = useState<ReputationFlowState>('idle');
  const [reputationError, setReputationError] = useState<string | null>(null);
  const [providerStatuses, setProviderStatuses] = useState<ProviderStatusMetadata[]>([]);
  const [statusLoading, setStatusLoading] = useState(true);

  const abortRef = useRef<AbortController | null>(null);

  const activeEntry = scans.find((s) => s.result.scanId === latestScanId) ?? null;
  const activeUrlResult: ScanResult | null =
    activeEntry && (activeEntry.result.urlAnalyses?.length ?? 0) > 0
      ? activeEntry.result
      : null;

  useEffect(() => {
    let active = true;
    fetch('/api/health', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { providers?: ProviderStatusMetadata[] } | null) => {
        if (active && data?.providers) {
          setProviderStatuses(data.providers);
        }
      })
      .catch(() => {
        // Silent fallback: local analysis always works even if health check fails
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, []);

  const toggleProvider = useCallback((id: ReputationProviderId) => {
    setSelectedProviders((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  const submitUrlScan = useCallback(
    (rawOverride?: string) => {
      const candidate = rawOverride ?? inputValue;
      setPasteNotice(null);
      setValidationError(null);
      setReputationError(null);
      clearError();

      const parsed = urlInputSchema.safeParse(candidate);
      if (!parsed.success) {
        setValidationError(parsed.error.issues[0]?.message ?? 'Please enter a valid URL.');
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;

      const outcome = runScan({
        content: parsed.data,
        mode: 'url',
        inputType: 'url',
        signal: controller.signal,
      });

      if (!outcome.ok) {
        if (outcome.error) setValidationError(outcome.error);
        return;
      }

      if (dataMode === 'sample') {
        setDataMode('live');
      }

      trackEvent('scan_completed', {
        mode: 'url',
        riskLevel: outcome.result.riskLevel,
        inputType: outcome.result.inputType,
      });

      const primaryAnalysis = outcome.result.urlAnalyses?.[0];
      if (!primaryAnalysis || !primaryAnalysis.eligibility.eligible) {
        setReputationState('ineligible');
      } else if (enableExternalCheck) {
        setReputationState('consent-required');
      } else {
        setReputationState('idle');
      }
    },
    [inputValue, clearError, runScan, dataMode, setDataMode, enableExternalCheck],
  );

  const requestConsent = useCallback(() => {
    if (!activeUrlResult) return;
    const primary = activeUrlResult.urlAnalyses?.[0];
    if (!primary || !primary.eligibility.eligible) {
      setReputationState('ineligible');
      return;
    }
    setReputationError(null);
    setReputationState('consent-required');
  }, [activeUrlResult]);

  const declineExternalLookup = useCallback(() => {
    setReputationError(null);
    setReputationState('consent-declined');
  }, []);

  const confirmExternalLookup = useCallback(async () => {
    if (!activeUrlResult || !activeEntry) return;
    const primary = activeUrlResult.urlAnalyses?.[0];
    if (!primary || !primary.eligibility.eligible) {
      setReputationState('ineligible');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setReputationState('checking');
    setReputationError(null);

    try {
      const response = await fetch('/api/reputation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: primary.parsed.originalInput,
          providers: selectedProviders,
          consent: true,
        }),
        signal: controller.signal,
      });

      const payload = (await response.json()) as
        | { success: true; data: ReputationAggregationOutput }
        | { success: false; error?: { code?: string; message?: string } };

      if (!response.ok || !payload.success) {
        const msg = !payload.success
          ? payload.error?.message ?? 'External reputation lookup could not be completed.'
          : 'External reputation lookup could not be completed.';
        setReputationError(msg);
        setReputationState('error');
        return;
      }

      updateScanReputation(activeUrlResult.scanId, payload.data);
      setReputationState('completed');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setReputationState('cancelled');
        return;
      }
      setReputationError(
        'Network request to reputation API failed. Local URL analysis remains complete and valid.',
      );
      setReputationState('error');
    }
  }, [activeUrlResult, activeEntry, selectedProviders, updateScanReputation]);

  const cancelExternalLookup = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const handlePaste = useCallback(async () => {
    setPasteNotice(null);
    if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) {
      setPasteNotice('Clipboard access unavailable — press Ctrl+V inside the URL input.');
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setPasteNotice('Clipboard is empty.');
        return;
      }
      setInputValue(text.trim().slice(0, REPUTATION_MAX_URL_LENGTH));
      setValidationError(null);
    } catch {
      setPasteNotice('Clipboard permission denied — press Ctrl+V inside the URL input.');
    }
  }, []);

  const handleClear = useCallback(() => {
    abortRef.current?.abort();
    setInputValue('');
    setValidationError(null);
    setPasteNotice(null);
    setReputationError(null);
    setReputationState('idle');
    clearError();
    clearActiveReport();
  }, [clearActiveReport, clearError]);

  return {
    inputValue,
    setInputValue,
    validationError,
    clearValidationError: () => setValidationError(null),
    clearReputationError: () => {
      setReputationError(null);
      setReputationState('idle');
    },
    pasteNotice,
    enableExternalCheck,
    setEnableExternalCheck,
    selectedProviders,
    toggleProvider,
    reputationState,
    reputationError,
    providerStatuses,
    statusLoading,
    isScanning,
    activeUrlResult,
    submitUrlScan,
    requestConsent,
    declineExternalLookup,
    confirmExternalLookup,
    cancelExternalLookup,
    handlePaste,
    handleClear,
  };
}
