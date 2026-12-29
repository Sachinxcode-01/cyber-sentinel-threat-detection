'use client';

import { useEffect, useRef, useState } from 'react';
import { Globe, Loader2, RotateCcw, ShieldAlert, Square } from 'lucide-react';
import { ScannerError } from '@/components/scanner/scanner-error';
import type { ScanResult } from '@/core/detection/types';
import type { ReputationProviderId } from '@/core/security/validation';
import { UrlDetails } from '@/features/scan-report/components/url-details';
import { IntelligenceConsent } from '@/features/threat-intelligence/components/intelligence-consent';
import { ReputationResults } from '@/features/threat-intelligence/components/reputation-results';
import { ReputationSummary } from '@/features/threat-intelligence/components/reputation-summary';
import type { ProviderStatusMetadata } from '@/services/intelligence/providers/provider.interface';
import type { ReputationAggregationOutput } from '@/services/intelligence/reputation-aggregator';
import { useSessionScanStore } from '@/stores/session-scan.store';

export function EmbeddedUrlPanel({ result }: { result: ScanResult }) {
  const updateScanReputation = useSessionScanStore((s) => s.updateScanReputation);
  const [flowState, setFlowState] = useState<
    'idle' | 'consent' | 'declined' | 'checking' | 'completed' | 'cancelled' | 'error'
  >('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedProviders, setSelectedProviders] = useState<ReputationProviderId[]>([
    'google-safe-browsing',
    'urlhaus',
    'virustotal',
    'alienvault-otx',
  ]);
  const [providerStatuses, setProviderStatuses] = useState<ProviderStatusMetadata[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const primaryEligibleAnalysis = result.urlAnalyses?.find((a) => a.eligibility.eligible);

  useEffect(() => {
    let active = true;
    fetch('/api/health', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { providers?: ProviderStatusMetadata[] } | null) => {
        if (active && data?.providers) {
          setProviderStatuses(data.providers);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, []);

  if (result.urlDetails.length === 0) {
    return null;
  }

  const toggleProvider = (id: ReputationProviderId) => {
    setSelectedProviders((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleConfirmLookup = async () => {
    if (!primaryEligibleAnalysis) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setFlowState('checking');
    setErrorMsg(null);

    try {
      // Strictly send ONLY the extracted eligible URL, never the email or SMS body
      const res = await fetch('/api/reputation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: primaryEligibleAnalysis.parsed.originalInput,
          providers: selectedProviders,
          consent: true,
        }),
        signal: controller.signal,
      });

      const payload = (await res.json()) as
        | { success: true; data: ReputationAggregationOutput }
        | { success: false; error?: { message?: string } };

      if (!res.ok || !payload.success) {
        setErrorMsg(
          !payload.success
            ? (payload.error?.message ?? 'External reputation lookup could not be completed.')
            : 'External reputation lookup could not be completed.',
        );
        setFlowState('error');
        return;
      }

      updateScanReputation(result.scanId, payload.data);
      setFlowState('completed');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setFlowState('cancelled');
        return;
      }
      setErrorMsg('Network request failed. Local structural URL analysis remains intact.');
      setFlowState('error');
    }
  };

  return (
    <div className="space-y-3">
      <UrlDetails urls={result.urlDetails} />

      {primaryEligibleAnalysis && flowState === 'idle' && (
        <section className="cs-card flex flex-wrap items-center justify-between gap-3 p-3.5 text-[11.5px]">
          <div>
            <p className="font-medium text-[#E6EBEB]">
              Optional External URL Reputation Check (Per-URL Consent)
            </p>
            <p className="text-[#9A9E9F]">
              Only the selected public URL ({primaryEligibleAnalysis.parsed.defangedUrl}) is checked
              — message bodies and email headers are never transmitted.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFlowState('consent')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#0D1E20] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#132728] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA]"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Check Extracted URL Reputation</span>
          </button>
        </section>
      )}

      {!primaryEligibleAnalysis && (
        <section className="cs-card flex items-start gap-2 border-[#3F3412] bg-[#1E180A]/60 p-3 text-[11.5px] text-[#FDE047]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Extracted URLs contain sensitive parameters or internal/non-routable hosts and were
            excluded from external reputation lookups by privacy/SSRF policy.
          </span>
        </section>
      )}

      {flowState === 'consent' && primaryEligibleAnalysis && (
        <IntelligenceConsent
          defangedUrl={primaryEligibleAnalysis.parsed.defangedUrl}
          selectedProviders={selectedProviders}
          onToggleProvider={toggleProvider}
          providerStatuses={providerStatuses}
          onApprove={() => void handleConfirmLookup()}
          onDecline={() => setFlowState('declined')}
        />
      )}

      {flowState === 'declined' && (
        <section className="cs-card flex flex-wrap items-center justify-between gap-3 p-3 text-[11.5px] text-[#B8C0C1]">
          <span>External URL lookup declined. Local structural analysis remains complete.</span>
          <button
            type="button"
            onClick={() => setFlowState('consent')}
            className="text-[#19C0BA] hover:underline"
          >
            Review Consent
          </button>
        </section>
      )}

      {flowState === 'checking' && (
        <section className="cs-card flex flex-wrap items-center justify-between gap-3 p-3 text-[11.5px]">
          <div className="flex items-center gap-2 text-[#37E5DB]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Checking consented URL reputation providers...</span>
          </div>
          <button
            type="button"
            onClick={() => abortRef.current?.abort()}
            className="inline-flex items-center gap-1 rounded border border-[#4A1C20] bg-[#2B1215] px-2.5 py-1 text-[11px] text-[#FCA5A5]"
          >
            <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
            <span>Cancel</span>
          </button>
        </section>
      )}

      {flowState === 'cancelled' && (
        <section className="cs-card flex flex-wrap items-center justify-between gap-3 border-[#3F3412] p-3 text-[11.5px] text-[#FDE047]">
          <span>External URL check cancelled. Local analysis remains intact.</span>
          <button
            type="button"
            onClick={() => setFlowState('consent')}
            className="inline-flex items-center gap-1 text-[#37E5DB] hover:underline"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </section>
      )}

      {flowState === 'error' && errorMsg && (
        <ScannerError
          message={errorMsg}
          onDismiss={() => {
            setErrorMsg(null);
            setFlowState('idle');
          }}
        />
      )}

      {result.reputation && (
        <div className="space-y-3">
          <ReputationSummary reputation={result.reputation} />
          {result.reputation.providers.length > 0 && (
            <ReputationResults results={result.reputation.providers} />
          )}
        </div>
      )}
    </div>
  );
}
