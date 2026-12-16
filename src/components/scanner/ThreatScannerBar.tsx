'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ArrowRight, ChevronDown, Loader2, Radio, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import { RiskBadge } from '@/components/risk/risk-badge';
import { InputTypeSelector } from '@/components/scanner/input-type-selector';
import { ScanProgress } from '@/components/scanner/scan-progress';
import { ScannerActions } from '@/components/scanner/scanner-actions';
import { ScannerError } from '@/components/scanner/scanner-error';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { InputTypePreference, ScannerMode, ScanResult } from '@/core/detection/types';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import { trackEvent } from '@/lib/analytics';
import { executeApiScan } from '@/services/scan/scan.service';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { cn } from '@/lib/utils';

gsap.registerPlugin(useGSAP);

export const SAMPLE_THREAT_PRESETS: Array<{
  id: string;
  label: string;
  category: string;
  value: string;
}> = [
  {
    id: 'digital-arrest-upi',
    label: '1. Digital Arrest + TRAI & UPI',
    category: 'Digital Arrest',
    value:
      'URGENT TRAI & CBI Notice: Your Aadhaar and mobile number are linked to money laundering Case #CBI-2026-8472. Arrest warrant issued — stay on WhatsApp video call within 2 hours and transfer verification deposit Rs. 25,000 to UPI ID cbi.escrow-verify@ybl immediately. Kisi ko mat batana warna turant giraftari hogi.',
  },
  {
    id: 'typosquat-banking-url',
    label: '2. Typosquatted Banking URL',
    category: 'URL Phishing',
    value: 'https://sbi-kyc.paypa1-verify.xyz/auth/login?session=94821',
  },
  {
    id: 'banking-trojan-apk',
    label: '3. Banking Trojan APK + C2',
    category: 'Malicious APK',
    value:
      'Download RBI Banking Security Update https://apkpure-mirror.xyz/downloads/rbi-protect-v4.apk (SHA256: 4a7f9c12e8b3d0194f2a6c8e1d7b5a3c9e0f2b4d6a8c1e3f5a7b9d0c2e4f6a8b). Enable unknown sources and grant READ_SMS, RECEIVE_SMS, BIND_ACCESSIBILITY_SERVICE, SYSTEM_ALERT_WINDOW, REQUEST_INSTALL_PACKAGES. C2: https://api.telegram.org/bot7123456:AAFakeToken/sendMessage',
  },
];

const SAMPLE_PROMPTS: Record<ScannerMode, string> = {
  unified: SAMPLE_THREAT_PRESETS[0]!.value,
  phishing:
    'Dear Customer, your SBI YONO KYC is suspended. Verify via https://sbi-kyc.paypa1-verify.xyz/auth/login and share your OTP immediately.',
  email:
    'From: "SBI Support" <alert@sbi-kyc-portal.example>\nSubject: Urgent KYC Suspension\n\nDear Customer, your SBI YONO KYC is suspended. Verify via https://sbi-kyc.paypa1-verify.xyz/auth/login and share your OTP immediately.',
  sms: 'Dear Customer, your electricity connection will be disconnected tonight at 9:30 PM. Update bill via http://power-desk-pay.example and enter your OTP.',
  whatsapp:
    'Hi, I am HR manager recruiting for part-time online job from home. Earn Rs 5000 daily liking videos on Telegram. Pay registration fee Rs 500 to start.',
  url: SAMPLE_THREAT_PRESETS[1]!.value,
  'digital-arrest': SAMPLE_THREAT_PRESETS[0]!.value,
  application: SAMPLE_THREAT_PRESETS[2]!.value,
};

const QUICK_EXAMPLES: { label: string; value: string }[] = [
  { label: 'Digital Arrest + UPI', value: SAMPLE_THREAT_PRESETS[0]!.value },
  { label: 'Typosquatted URL', value: SAMPLE_THREAT_PRESETS[1]!.value },
  { label: 'Trojan APK + C2', value: SAMPLE_THREAT_PRESETS[2]!.value },
  {
    label: 'Legitimate Notice',
    value:
      'Security reminder: Never share your OTP, UPI PIN, or password with anyone claiming to be bank staff.',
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
  const setSearchQuery = useWorkspaceStore((s) => s.setSearchQuery);
  const dataMode = useWorkspaceStore((s) => s.dataMode);
  const setDataMode = useWorkspaceStore((s) => s.setDataMode);

  const runScan = useSessionScanStore((s) => s.runScan);
  const enrichScanResult = useSessionScanStore((s) => s.enrichScanResult);
  const isScanning = useSessionScanStore((s) => s.isScanning);
  const storeError = useSessionScanStore((s) => s.error);
  const cancelledNotice = useSessionScanStore((s) => s.cancelledNotice);
  const clearActiveReport = useSessionScanStore((s) => s.clearActiveReport);
  const clearError = useSessionScanStore((s) => s.clearError);
  const scans = useSessionScanStore((s) => s.scans);
  const latestScanId = useSessionScanStore((s) => s.latestScanId);

  const [value, setValue] = useState(() => useWorkspaceStore.getState().searchQuery);
  const [inputTypePref, setInputTypePref] = useState<InputTypePreference>('auto');
  const [liveIntelEnabled, setLiveIntelEnabled] = useState(false);
  const [isEnrichingLive, setIsEnrichingLive] = useState(false);
  const [liveNotice, setLiveNotice] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [presetIndex, setPresetIndex] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);

  const activeScan: ScanResult | null =
    scans.find((s) => s.result.scanId === latestScanId)?.result ?? null;

  useEffect(() => {
    if (useWorkspaceStore.getState().searchQuery) {
      setSearchQuery('');
    }
    return useWorkspaceStore.subscribe((state) => {
      if (state.searchQuery) {
        setValue(state.searchQuery);
        setSearchQuery('');
        setLocalError(null);
        clearError();
        if (typeof containerRef.current?.scrollIntoView === 'function') {
          containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        textareaRef.current?.focus({ preventScroll: true });
      }
    });
  }, [setSearchQuery, clearError]);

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

  const handleValidateSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isScanning || isEnrichingLive) return;

    setPasteNotice(null);
    setLiveNotice(null);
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

    trackEvent('scan_completed', {
      mode,
      riskLevel: outcome.result.riskLevel,
      inputType: outcome.result.inputType,
    });

    if (!liveIntelEnabled) {
      return;
    }

    setIsEnrichingLive(true);
    try {
      const liveOutcome = await executeApiScan({
        content: value,
        mode,
        inputType: inputTypePref,
        consentExternalIntel: true,
        signal: controller.signal,
      });

      if (liveOutcome.status === 'success') {
        enrichScanResult(outcome.result.scanId, liveOutcome.result);
      } else if (liveOutcome.status === 'error') {
        setLiveNotice('Live API enrichment unavailable — showing local heuristic verdict.');
      }
    } finally {
      setIsEnrichingLive(false);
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
    setLiveNotice(null);
    clearError();
    clearActiveReport();
  };

  const handleLoadSample = (sampleText?: string) => {
    if (sampleText) {
      setValue(sampleText);
    } else if (mode === 'unified') {
      const preset = SAMPLE_THREAT_PRESETS[presetIndex % SAMPLE_THREAT_PRESETS.length];
      setValue(preset?.value ?? SAMPLE_PROMPTS.unified);
      setPresetIndex((prev) => (prev + 1) % SAMPLE_THREAT_PRESETS.length);
    } else {
      setValue(SAMPLE_PROMPTS[mode]);
    }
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
              className="rounded-[5px] border border-[#1B2D30] bg-[#0B1517] px-2 py-0.5 text-[10.5px] text-[#B8C1C2] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
            >
              {ex.label}
            </button>
          ))}
        </div>
      )}

      <form
        ref={formRef}
        onSubmit={(e) => void handleValidateSubmit(e)}
        aria-label="Suspicious Text or URL Scanner"
        className="cs-scanner-form overflow-hidden rounded-xl border bg-linear-to-b from-[#0E1E22]/95 to-[#081012]/95 shadow-[0_12px_36px_rgba(0,0,0,0.72)] transition-colors"
      >
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="sr-only"
        />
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
            ref={textareaRef}
            id={`scanner-input-${mode}`}
            rows={compact ? 1 : 4}
            dir="auto"
            maxLength={SCANNER_MAX_LENGTH}
            value={value}
            disabled={isScanning || isEnrichingLive}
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
                void handleValidateSubmit();
              }
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !compact) {
                e.preventDefault();
                void handleValidateSubmit();
              }
            }}
            placeholder="Paste a suspicious message, URL or application link..."
            className={cn(
              'cs-scanner-textarea w-full resize-none rounded-sm bg-transparent text-[12.5px] leading-relaxed text-[#FBFBFB] focus-visible:ring-1 focus-visible:ring-[#19C0BA]/60 focus-visible:outline-none',
              compact ? 'min-h-6 py-0.5' : 'min-h-22',
            )}
          />

          <ScannerActions
            hasValue={value.length > 0}
            isScanning={isScanning || isEnrichingLive}
            onClear={handleClear}
            onPaste={handlePaste}
            onCancel={handleCancel}
          />
        </div>

        {/* Bottom toolbar row matching reference */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#142629] bg-[#070F11]/85 px-3.5 py-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center">
              <button
                type="button"
                onClick={() => handleLoadSample()}
                disabled={isScanning}
                className="inline-flex items-center gap-1 rounded-l-[5px] border border-[#1B2D30] bg-[#0C1719] px-2 py-0.5 text-[10.5px] text-[#C5CDCE] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none disabled:opacity-50"
              >
                <span>+ Sample input</span>
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Sample threat scenarios"
                    disabled={isScanning}
                    className="inline-flex items-center rounded-r-[5px] border border-l-0 border-[#1B2D30] bg-[#0C1719] px-1 py-0.5 text-[#9A9E9F] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none disabled:opacity-50"
                  >
                    <ChevronDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-65">
                  <DropdownMenuLabel>Threat Test Presets</DropdownMenuLabel>
                  {SAMPLE_THREAT_PRESETS.map((preset) => (
                    <DropdownMenuItem
                      key={preset.id}
                      onSelect={() => handleLoadSample(preset.value)}
                    >
                      <span className="truncate">{preset.label}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <InputTypeSelector
              value={inputTypePref}
              onChange={setInputTypePref}
              disabled={isScanning || isEnrichingLive}
            />

            <button
              type="button"
              aria-pressed={liveIntelEnabled}
              disabled={isScanning || isEnrichingLive}
              onClick={() => {
                setLiveIntelEnabled((prev) => !prev);
                setLiveNotice(null);
              }}
              title="Consent to real-time checks via VirusTotal, Google Safe Browsing, URLhaus, AlienVault OTX, Chainabuse, MalwareBazaar, and RDAP"
              className={cn(
                'inline-flex items-center gap-1 rounded-[5px] border px-2 py-0.5 text-[10.5px] font-medium transition-colors focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none disabled:opacity-50',
                liveIntelEnabled
                  ? 'border-[#19C0BA]/70 bg-[#112B2D] text-[#37E5DB]'
                  : 'border-[#1B2D30] bg-[#0C1719] text-[#9A9E9F] hover:border-[#19C0BA] hover:text-[#37E5DB]',
              )}
            >
              <Radio
                className={cn('h-3 w-3', liveIntelEnabled ? 'text-[#2CE0D6]' : 'text-[#7D8587]')}
                aria-hidden="true"
              />
              <span>{liveIntelEnabled ? 'Live Intel: ON' : 'Live Intel: OFF'}</span>
            </button>

            <span
              className={cn(
                'cs-mono-meta text-[10.5px]',
                overLimit ? 'text-[#EF4444]' : 'text-[#8A9496]',
              )}
            >
              {charCount.toLocaleString('en-US')} / {SCANNER_MAX_LENGTH.toLocaleString('en-US')}
            </span>

            {pasteNotice && <span className="text-[10.5px] text-[#EAB308]">{pasteNotice}</span>}
            {liveNotice && <span className="text-[10.5px] text-[#EAB308]">{liveNotice}</span>}
          </div>

          <Link
            href="/assistant"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#B8C1C2] transition-colors hover:text-[#37E5DB] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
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
            : (cancelledNotice ?? '')}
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
          className="flex flex-col gap-2.5 rounded-lg border border-[#1E3B3E] bg-[#091517]/95 px-3.5 py-2.5 text-[11.5px] text-[#D8E0E0] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <RiskBadge level={activeScan.riskLevel} />
            <span className="cs-mono-meta shrink-0 font-medium text-[#FBFBFB]">
              {activeScan.riskScore}/100
            </span>
            {isEnrichingLive ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded border border-[#19C0BA]/50 bg-[#0F2628] px-1.5 py-0.5 text-[10px] text-[#37E5DB]">
                <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" />
                <span>Checking live APIs…</span>
              </span>
            ) : (
              activeScan.moduleStatuses?.some((m) => m.mode === 'live-api') && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded border border-[#19C0BA]/50 bg-[#0F2628] px-1.5 py-0.5 text-[10px] text-[#37E5DB]">
                  <Radio className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Live Intel</span>
                </span>
              )
            )}
            <span className="min-w-0 truncate text-[#9A9E9F]">
              {activeScan.findings.length === 0
                ? 'No threat pattern indicators detected (not proof of safety)'
                : `${activeScan.findings.length} indicator${activeScan.findings.length === 1 ? '' : 's'} · ${activeScan.categories.slice(0, 2).join(', ')}`}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={clearActiveReport}
              className="inline-flex items-center gap-1 rounded-[5px] border border-[#1B2C2F] bg-[#0B1416] px-2 py-1 text-[10.5px] text-[#9A9E9F] transition-colors hover:text-[#FBFBFB] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
            <Link
              href={activeScan.inputType === 'url' ? '/scan/url' : '/scan'}
              className="inline-flex items-center gap-1 rounded-[5px] border border-[#1E3B3E] bg-[#132728] px-2.5 py-1 text-[10.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#193537] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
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
