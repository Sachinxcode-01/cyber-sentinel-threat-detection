'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  ClipboardPaste,
  Globe,
  Link2,
  Loader2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { ScannerError } from '@/components/scanner/scanner-error';
import { REPUTATION_MAX_URL_LENGTH } from '@/core/security/validation';
import { IntelligenceConsent } from '@/features/threat-intelligence/components/intelligence-consent';
import { UrlReport } from '@/features/url-analysis/components/url-report';
import { useUrlScan } from '@/features/url-analysis/hooks/use-url-scan';
import { cn } from '@/lib/utils';

const URL_TEST_EXAMPLES: { label: string; value: string }[] = [
  {
    label: 'Lookalike Bank',
    value: 'http://sbi-kyc-verify-portal.example/login?session=secret98765',
  },
  {
    label: 'Unicode Homograph',
    value: 'https://xn--pple-43d.example/account/verify',
  },
  {
    label: 'APK Download',
    value: 'https://rewards-claim-desk.example/downloads/update-kyc.apk',
  },
  {
    label: 'Internal IP (SSRF Guard)',
    value: 'http://127.0.0.1:8080/admin',
  },
  {
    label: 'Benign Example',
    value: 'https://www.example.com/security-notice',
  },
];

export function UrlScanner() {
  const {
    inputValue,
    setInputValue,
    validationError,
    clearValidationError,
    clearReputationError,
    pasteNotice,
    enableExternalCheck,
    setEnableExternalCheck,
    selectedProviders,
    toggleProvider,
    reputationState,
    reputationError,
    providerStatuses,
    isScanning,
    activeUrlResult,
    submitUrlScan,
    requestConsent,
    declineExternalLookup,
    confirmExternalLookup,
    cancelExternalLookup,
    handlePaste,
    handleClear,
  } = useUrlScan();

  const primaryAnalysis = activeUrlResult?.urlAnalyses?.[0];

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Operations Center</span>
      </Link>

      {/* Header */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">URL Security Scanner</h1>
          <p className="cs-subtitle-page mt-1">
            Inspect suspicious web links locally for structural risk, brand impersonation, Unicode
            deception, and optional consented threat reputation.
          </p>
        </div>

        <span className="cs-mono-meta inline-flex items-center gap-1.5 rounded-[7px] border border-[#193335] bg-[#0B1618] px-2.5 py-1 text-[10.5px] text-[#37E5DB]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {enableExternalCheck
              ? 'Mode: Local + Consented Reputation'
              : 'Mode: Local-Only Default'}
          </span>
        </span>
      </div>

      {/* Quick Fictional Examples */}
      <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-[#7D8587]">Fictional Test URLs:</span>
        {URL_TEST_EXAMPLES.map((ex) => (
          <button
            key={ex.label}
            type="button"
            onClick={() => {
              setInputValue(ex.value);
            }}
            className="rounded-[5px] border border-[#1B2D30] bg-[#0B1517] px-2 py-0.5 text-[10.5px] text-[#B8C1C2] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
          >
            {ex.label}
          </button>
        ))}
      </div>

      {/* URL Scanner Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitUrlScan();
        }}
        aria-label="URL Security Scanner Input"
        className="cs-scanner-form mb-4 overflow-hidden rounded-xl border bg-linear-to-b from-[#0E1E22]/95 to-[#081012]/95 shadow-[0_12px_36px_rgba(0,0,0,0.72)]"
      >
        <div className="flex flex-wrap items-center gap-2.5 px-3.5 py-3 sm:flex-nowrap">
          <Sparkles className="h-4 w-4 shrink-0 text-[#2FE3DA]" aria-hidden="true" />
          <label htmlFor="url-scanner-input" className="sr-only">
            Enter a suspicious URL to inspect
          </label>
          <input
            id="url-scanner-input"
            type="text"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              if (validationError) clearValidationError();
            }}
            placeholder="Paste or type a URL to inspect (e.g., https://secure-login.example/verify)"
            spellCheck={false}
            autoComplete="off"
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? 'url-scanner-error' : undefined}
            className="cs-mono-meta cs-url-input min-w-0 flex-1 bg-transparent text-[13px] text-[#FBFBFB] focus:outline-none"
          />

          <div className="flex shrink-0 items-center gap-1.5">
            {inputValue.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear URL input"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[#1B2C2F] bg-[#0B1416] text-[#8E9698] transition-colors hover:border-[#2A4246] hover:text-[#FBFBFB] focus-visible:ring-2 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={handlePaste}
              aria-label="Paste URL from clipboard"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#1B2C2F] bg-[#0B1416] text-[#8E9698] transition-colors hover:border-[#2A4246] hover:text-[#19C0BA] focus-visible:ring-2 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
            >
              <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="submit"
              disabled={isScanning}
              aria-busy={isScanning}
              className="inline-flex h-7 items-center gap-1.5 rounded-[7px] bg-[#E8EFEF] px-3 text-[11.5px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB] focus-visible:ring-2 focus-visible:ring-[#19C0BA] focus-visible:outline-none disabled:opacity-50"
            >
              {isScanning ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Analyzing…</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Analyze URL</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Bottom Control Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#152528] bg-[#070F11]/90 px-3.5 py-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[#B8C0C1]">
              <input
                type="checkbox"
                checked={enableExternalCheck}
                onChange={(e) => setEnableExternalCheck(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#19C0BA]"
              />
              <span>Prompt for optional external reputation lookup after local scan</span>
            </label>
          </div>

          <span
            className={cn(
              'cs-mono-meta text-[10.5px]',
              inputValue.length > REPUTATION_MAX_URL_LENGTH ? 'text-[#FCA5A5]' : 'text-[#7D8587]',
            )}
          >
            {inputValue.length} / {REPUTATION_MAX_URL_LENGTH}
          </span>
        </div>
      </form>

      {pasteNotice && (
        <p className="mb-3 rounded-lg border border-[#1B2C2F] bg-[#091417] px-3 py-2 text-[11.5px] text-[#9A9E9F]">
          {pasteNotice}
        </p>
      )}

      {validationError && (
        <div id="url-scanner-error" className="mb-3">
          <ScannerError message={validationError} onDismiss={clearValidationError} />
        </div>
      )}

      {/* Accessible status announcement */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {reputationState === 'checking'
          ? 'External reputation lookup in progress.'
          : activeUrlResult
            ? `URL analysis complete. Risk score ${activeUrlResult.riskScore} out of 100.`
            : ''}
      </div>

      {/* Reputation Consent / Progress / Policy Notice Panels */}
      {activeUrlResult && primaryAnalysis && (
        <div className="mb-4 space-y-3">
          {reputationState === 'ineligible' && (
            <section
              role="status"
              className="cs-card border-[#3F3412] bg-[#1E180A]/60 p-3.5 text-[11.5px] text-[#FDE047]"
            >
              <div className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium">
                    External Reputation Lookup Skipped (Local Analysis Completed)
                  </p>
                  <p className="mt-0.5 text-[#E5D38A]">{primaryAnalysis.eligibility.reason}</p>
                </div>
              </div>
            </section>
          )}

          {reputationState === 'idle' && primaryAnalysis.eligibility.eligible && (
            <section className="cs-card flex flex-wrap items-center justify-between gap-3 p-3.5 text-[11.5px]">
              <div>
                <p className="font-medium text-[#E6EBEB]">
                  Local URL analysis completed without external network requests
                </p>
                <p className="text-[#9A9E9F]">
                  Optionally check this URL against configured threat intelligence providers
                  (requires explicit consent).
                </p>
              </div>
              <button
                type="button"
                onClick={requestConsent}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#0D1E20] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#132728] focus-visible:ring-2 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Check External Reputation</span>
              </button>
            </section>
          )}

          {reputationState === 'consent-required' && (
            <IntelligenceConsent
              defangedUrl={primaryAnalysis.parsed.defangedUrl}
              selectedProviders={selectedProviders}
              onToggleProvider={toggleProvider}
              providerStatuses={providerStatuses}
              onApprove={confirmExternalLookup}
              onDecline={declineExternalLookup}
            />
          )}

          {reputationState === 'consent-declined' && (
            <section className="cs-card flex flex-wrap items-center justify-between gap-3 p-3.5 text-[11.5px]">
              <p className="text-[#B8C0C1]">
                External lookup declined. Showing complete local structural, brand, and Unicode
                analysis.
              </p>
              <button
                type="button"
                onClick={requestConsent}
                className="text-[11px] font-medium text-[#19C0BA] hover:text-[#37E5DB]"
              >
                Review Consent Options
              </button>
            </section>
          )}

          {reputationState === 'checking' && (
            <section className="cs-card flex flex-wrap items-center justify-between gap-3 p-3.5 text-[11.5px]">
              <div className="flex items-center gap-2 text-[#37E5DB]">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Querying consented threat intelligence providers...</span>
              </div>
              <button
                type="button"
                onClick={cancelExternalLookup}
                className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#4A1C20] bg-[#2B1215] px-2.5 py-1 text-[11px] font-medium text-[#FCA5A5] hover:bg-[#3B191D]"
              >
                <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                <span>Cancel Lookup</span>
              </button>
            </section>
          )}

          {reputationState === 'cancelled' && (
            <section className="cs-card flex flex-wrap items-center justify-between gap-3 border-[#3F3412] p-3.5 text-[11.5px] text-[#FDE047]">
              <span>External reputation request was cancelled. Local analysis remains intact.</span>
              <button
                type="button"
                onClick={requestConsent}
                className="inline-flex items-center gap-1 text-[#37E5DB] hover:underline"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </section>
          )}

          {reputationState === 'error' && reputationError && (
            <ScannerError message={reputationError} onDismiss={clearReputationError} />
          )}
        </div>
      )}

      {/* Report Workspace or Initial State */}
      {activeUrlResult ? (
        <UrlReport result={activeUrlResult} onReset={handleClear} />
      ) : (
        <section className="cs-card p-5">
          <div className="mb-2.5 flex items-center gap-2 text-[12.5px] font-medium text-[#FBFBFB]">
            <ShieldAlert className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
            <span>Zero-Fetch URL Security Inspection</span>
          </div>
          <ul className="space-y-2 text-[12px] text-[#9A9E9F]">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                Submitted URLs are parsed safely with public-suffix resolution (tldts), defanged
                (hxxps://), and displayed as inert text — CyberSentinel never visits or fetches
                submitted destinations.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                Detects Punycode &amp; mixed-script homographs, alternate/private IP encodings,
                embedded userinfo (@), lookalike brand domains, redirect parameters, and sensitive
                query tokens.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                Local analysis is always the default; optional Google Safe Browsing v5 (hash-prefix)
                and URLhaus lookups run only with your explicit per-lookup consent.
              </span>
            </li>
          </ul>
        </section>
      )}
    </div>
  );
}
