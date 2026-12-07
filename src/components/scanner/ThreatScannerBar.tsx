'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ArrowRight, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import { RiskBadge } from '@/components/risk/risk-badge';
import { InputTypeSelector } from '@/components/scanner/input-type-selector';
import { ScanProgress } from '@/components/scanner/scan-progress';
import { ScannerActions } from '@/components/scanner/scanner-actions';
import { ScannerError } from '@/components/scanner/scanner-error';
import type { InputTypePreference, ScannerMode, ScanResult } from '@/core/detection/types';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { cn } from '@/lib/utils';

gsap.registerPlugin(useGSAP);

const SAMPLE_PROMPTS: Record<ScannerMode, string> = {
  unified:
    'URGENT: Your bank KYC is suspended. Send your OTP immediately at http://kyc-verify-update-alert.example/login to avoid account freeze.',
  phishing:
    'Dear Customer, your electricity connection will be disconnected tonight at 9:30 PM. Update bill via http://power-desk-pay.example and share your OTP.',
  url: 'http://sbi-reward-claims-portal.example/auth?token=94821',
  'digital-arrest':
    'CBI Cyber Cell Notice: Your Aadhaar is linked to illegal parcel #8472. Stay on Skype video call and transfer security deposit immediately to avoid digital arrest.',
  application:
    'Install com.fastloan.instantcash.apk from unknown sources and grant READ_SMS, SYSTEM_ALERT_WINDOW, BIND_ACCESSIBILITY_SERVICE permissions.',
};

const QUICK_EXAMPLES: { label: string; value: string }[] = [
  { label: 'Phishing SMS', value: SAMPLE_PROMPTS.phishing },
  { label: 'Deceptive URL', value: SAMPLE_PROMPTS.url },
  { label: 'Digital Arrest', value: SAMPLE_PROMPTS['digital-arrest'] },
  { label: 'Risky APK', value: SAMPLE_PROMPTS.application },
  {
    label: 'Legitimate Notice',
    value: 'Security reminder: Never share your OTP, UPI PIN, or password with anyone claiming to be bank staff.',
  },
];

interface ThreatScannerBarProps {
  mode?: ScannerMode;
  compact?: boolean;
  showInlineVerdict?: boolean;
  className?: string;
}

export function ThreatScannerBar({
  mode = 'unified',
  compact = true,
  showInlineVerdict = true,
  className,
}: ThreatScannerBarProps) {
  const searchQuery = useWorkspaceStore((s) => s.searchQuery);
  const setSearchQuery = useWorkspaceStore((s) => s.setSearchQuery);
  const dataMode = useWorkspaceStore((s) => s.dataMode);
  const setDataMode = useWorkspaceStore((s) => s.setDataMode);

  const runScan = useSessionScanStore((s) => s.runScan);
  const isScanning = useSessionScanStore((s) => s.isScanning);
  const storeError = useSessionScanStore((s) => s.error);
  const cancelledNotice = useSessionScanStore((s) => s.cancelledNotice);
  const clearActiveReport = useSessionScanStore((s) => s.clearActiveReport);
  const clearError = useSessionScanStore((s) => s.clearError);
  const scans = useSessionScanStore((s) => s.scans);
  const latestScanId = useSessionScanStore((s) => s.latestScanId);

  const [value, setValue] = useState(() => useWorkspaceStore.getState().searchQuery);
  const [inputTypePref, setInputTypePref] = useState<InputTypePreference>('auto');
  const [localError, setLocalError] = useState<string | null>(null);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);

  const activeScan: ScanResult | null =
    scans.find((s) => s.result.scanId === latestScanId)?.result ?? null;

  useEffect(() => {
    if (searchQuery) {
      setSearchQuery('');
    }
    return useWorkspaceStore.subscribe((state) => {
      if (state.searchQuery) {
        setValue(state.searchQuery);
        setSearchQuery('');
      }
    });
  }, [searchQuery, setSearchQuery]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  useGSAP(
    () => {
      if (!formRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.to(formRef.current, {
          boxShadow: isFocused
            ? '0 12px 38px rgba(0,0,0,0.78), 0 0 0 1px rgba(25,192,186,0.45)'
            : '0 12px 36px rgba(0,0,0,0.72), 0 0 0 0 rgba(25,192,186,0)',
          duration: 0.2,
          ease: 'power2.out',
        });
      });
      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [isFocused] },
  );

  useGSAP(
    () => {
      if (!verdictRef.current || !activeScan) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          verdictRef.current,
          { opacity: 0, y: 6 },
          { opacity: 1, y: 0, duration: 0.26, ease: 'power2.out' },
        );
      });
      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [activeScan?.scanId] },
  );

  const handleValidateSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isScanning) return;

    setPasteNotice(null);
    setLocalError(null);
    clearError();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const outcome = runScan({
      content: value,
      mode,
      inputType: inputTypePref,
      signal: controller.signal,
    });

    if (!outcome.ok) {
      if (outcome.error) {
        setLocalError(outcome.error);
      }
      return;
    }

    // Ensure dashboard reflects genuine session scan data rather than mixing demo numbers
    if (dataMode === 'sample') {
      setDataMode('live');
    }
  };

  const handleCancel = () => {
    abortControllerRef.current?.abort();
  };

  const handlePaste = async () => {
    setPasteNotice(null);
    if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) {
      setPasteNotice('Clipboard access unavailable — press Ctrl+V inside the input box.');
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setPasteNotice('Clipboard is empty.');
        return;
      }
      setValue(text.slice(0, SCANNER_MAX_LENGTH));
      setLocalError(null);
      clearError();
    } catch {
      setPasteNotice('Clipboard permission denied — press Ctrl+V inside the input box.');
    }
  };

  const handleClear = () => {
    setValue('');
    setLocalError(null);
    setPasteNotice(null);
    clearError();
    clearActiveReport();
  };

  const handleLoadSample = (sampleText = SAMPLE_PROMPTS[mode]) => {
    setValue(sampleText);
    setLocalError(null);
    setPasteNotice(null);
    clearError();
  };

  const displayedError = localError ?? storeError;
  const charCount = value.length;
  const overLimit = charCount > SCANNER_MAX_LENGTH;

  return (
    <div ref={containerRef} className={cn('flex flex-col gap-2', className)}>
      {!compact && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[#7D8587]">Examples:</span>
          {QUICK_EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => handleLoadSample(ex.value)}
              className="rounded-[5px] border border-[#1B2D30] bg-[#0B1517] px-2 py-0.5 text-[10.5px] text-[#B8C1C2] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
            >
              {ex.label}
            </button>
          ))}
        </div>
      )}

      <form
        ref={formRef}
        onSubmit={handleValidateSubmit}
        aria-label="Suspicious Text or URL Scanner"
        className="cs-scanner-form overflow-hidden rounded-xl border bg-linear-to-b from-[#0E1E22]/95 to-[#081012]/95 shadow-[0_12px_36px_rgba(0,0,0,0.72)] transition-colors"
      >
        {/* Top input row */}
        <div className="flex items-start gap-2.5 px-3.5 py-2.5">
          <Sparkles
            className="mt-1 h-4 w-4 shrink-0 text-[#2FE3DA]"
            strokeWidth={1.75}
            aria-hidden="true"
          />

          <label htmlFor={`scanner-input-${mode}`} className="sr-only">
            Paste a suspicious message, URL or application link
          </label>
          <textarea
            id={`scanner-input-${mode}`}
            rows={compact ? 1 : 4}
            dir="auto"
            maxLength={SCANNER_MAX_LENGTH}
            value={value}
            disabled={isScanning}
            aria-invalid={Boolean(displayedError)}
            aria-describedby={displayedError ? `scanner-error-${mode}` : undefined}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onChange={(e) => {
              setValue(e.target.value);
              if (localError || storeError) {
                setLocalError(null);
                clearError();
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && compact) {
                e.preventDefault();
                handleValidateSubmit();
              }
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !compact) {
                e.preventDefault();
                handleValidateSubmit();
              }
            }}
            placeholder="Paste a suspicious message, URL or application link..."
            className={cn(
              'cs-scanner-textarea w-full resize-none rounded-sm bg-transparent text-[12.5px] leading-relaxed text-[#FBFBFB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]/60',
              compact ? 'min-h-6 py-0.5' : 'min-h-22',
            )}
          />

          <ScannerActions
            hasValue={value.length > 0}
            isScanning={isScanning}
            onClear={handleClear}
            onPaste={handlePaste}
            onCancel={handleCancel}
          />
        </div>

        {/* Bottom toolbar row matching reference */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#142629] bg-[#070F11]/85 px-3.5 py-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleLoadSample()}
              disabled={isScanning}
              className="inline-flex items-center gap-1 rounded-[5px] border border-[#1B2D30] bg-[#0C1719] px-2 py-0.5 text-[10.5px] text-[#C5CDCE] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50"
            >
              <span>+ Sample input</span>
            </button>

            <InputTypeSelector
              value={inputTypePref}
              onChange={setInputTypePref}
              disabled={isScanning}
            />

            <span
              className={cn(
                'cs-mono-meta text-[10.5px]',
                overLimit ? 'text-[#EF4444]' : 'text-[#667072]',
              )}
            >
              {charCount.toLocaleString('en-US')} / {SCANNER_MAX_LENGTH.toLocaleString('en-US')}
            </span>

            {pasteNotice && <span className="text-[10.5px] text-[#EAB308]">{pasteNotice}</span>}
          </div>

          <Link
            href="/assistant"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#B8C1C2] transition-colors hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
            <span>Cybersecurity Assistant</span>
          </Link>
        </div>
      </form>

      {/* Accessible live-region announcement */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {isScanning
          ? 'Threat analysis in progress.'
          : activeScan
            ? `Analysis complete. Indicator risk score ${activeScan.riskScore} out of 100, classified as ${activeScan.riskLevel}. ${activeScan.findings.length} indicators found.`
            : cancelledNotice ?? ''}
      </div>

      {/* Validation error feedback (never clears user input) */}
      {displayedError && (
        <div id={`scanner-error-${mode}`}>
          <ScannerError
            message={displayedError}
            onDismiss={() => {
              setLocalError(null);
              clearError();
            }}
          />
        </div>
      )}

      {cancelledNotice && (
        <div className="rounded-lg border border-[#3F3412] bg-[#1F1A0B] px-3 py-2 text-[11.5px] text-[#FDE047]">
          {cancelledNotice}
        </div>
      )}

      {/* Stage progress on expanded scanner view */}
      {!compact && (
        <ScanProgress
          isScanning={isScanning}
          completedScanId={activeScan?.scanId ?? null}
          durationMs={activeScan?.durationMs}
        />
      )}

      {/* Compact inline verdict strip for Dashboard Operations Center */}
      {compact && showInlineVerdict && activeScan && (
        <div
          ref={verdictRef}
          role="region"
          aria-label="Latest Threat Assessment Summary"
          className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[#1E3B3E] bg-[#091517]/95 px-3.5 py-2.5 text-[11.5px] text-[#D8E0E0]"
        >
          <div className="flex flex-wrap items-center gap-2">
            <RiskBadge level={activeScan.riskLevel} />
            <span className="cs-mono-meta font-medium text-[#FBFBFB]">
              {activeScan.riskScore}/100
            </span>
            <span className="text-[#9A9E9F]">
              {activeScan.findings.length === 0
                ? 'No threat pattern indicators detected (not proof of safety)'
                : `${activeScan.findings.length} indicator${activeScan.findings.length === 1 ? '' : 's'} · ${activeScan.categories.slice(0, 2).join(', ')}`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearActiveReport}
              className="inline-flex items-center gap-1 rounded-[5px] border border-[#1B2C2F] bg-[#0B1416] px-2 py-1 text-[10.5px] text-[#9A9E9F] transition-colors hover:text-[#FBFBFB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
            <Link
              href={activeScan.inputType === 'url' ? '/scan/url' : '/scan'}
              className="inline-flex items-center gap-1 rounded-[5px] border border-[#1E3B3E] bg-[#132728] px-2.5 py-1 text-[10.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#193537] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
            >
              <span>Full Analysis Report</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
