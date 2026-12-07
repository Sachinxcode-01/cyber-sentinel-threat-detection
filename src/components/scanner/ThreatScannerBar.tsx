'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ClipboardPaste,
  Info,
  SendHorizontal,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  SCANNER_MAX_LENGTH,
  validateScannerSubmission,
} from '@/core/detection/scanner-schema';
import { useWorkspaceStore } from '@/stores/workspace-store';
import type { ScannerMode, ScannerSubmissionResult } from '@/types/scanner';
import { cn } from '@/lib/utils';

const SAMPLE_PROMPTS: Record<ScannerMode, string> = {
  unified:
    'URGENT: Your bank KYC is suspended. Verify immediately at http://kyc-verify-update-alert.example/login to avoid account freeze.',
  phishing:
    'Dear Customer, your electricity connection will be disconnected tonight at 9:30 PM. Update bill via http://power-desk-pay.example',
  url: 'http://sbi-reward-claims-portal.example/auth?token=94821',
  'digital-arrest':
    'CBI Cyber Cell Notice: Your Aadhaar is linked to illegal parcel #8472. Stay on Skype video call and transfer security deposit immediately.',
  application:
    'com.fastloan.instantcash.apk | Requests READ_SMS, SYSTEM_ALERT_WINDOW, BIND_ACCESSIBILITY_SERVICE permissions',
};

interface ThreatScannerBarProps {
  mode?: ScannerMode;
  compact?: boolean;
  className?: string;
}

export function ThreatScannerBar({
  mode = 'unified',
  compact = true,
  className,
}: ThreatScannerBarProps) {
  const searchQuery = useWorkspaceStore((s) => s.searchQuery);
  const setSearchQuery = useWorkspaceStore((s) => s.setSearchQuery);

  const [value, setValue] = useState(() => useWorkspaceStore.getState().searchQuery);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScannerSubmissionResult | null>(null);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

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

  const handleValidateSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setPasteNotice(null);
    const outcome = validateScannerSubmission(value, mode);
    if (!outcome.success) {
      setError(outcome.error);
      setResult(null);
      return;
    }
    setError(null);
    setResult(outcome.data);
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
      setError(null);
    } catch {
      setPasteNotice('Clipboard permission denied — press Ctrl+V inside the input box.');
    }
  };

  const handleClear = () => {
    setValue('');
    setError(null);
    setResult(null);
    setPasteNotice(null);
  };

  const handleLoadSample = () => {
    setValue(SAMPLE_PROMPTS[mode]);
    setError(null);
    setResult(null);
    setPasteNotice(null);
  };

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <form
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
            rows={compact ? 1 : 3}
            dir="auto"
            maxLength={SCANNER_MAX_LENGTH}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(null);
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
              'cs-scanner-textarea w-full resize-none bg-transparent text-[12.5px] leading-relaxed text-[#FBFBFB] focus:outline-none',
              compact ? 'min-h-6 py-0.5' : 'min-h-18',
            )}
          />

          <div className="flex shrink-0 items-center gap-1.5">
            {value.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear scanner input"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[#1B2C2F] bg-[#0B1416] text-[#8E9698] transition-colors hover:border-[#2A4246] hover:text-[#FBFBFB]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={handlePaste}
              aria-label="Paste from clipboard"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#1B2C2F] bg-[#0B1416] text-[#8E9698] transition-colors hover:border-[#2A4246] hover:text-[#19C0BA]"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
            </button>

            <button
              type="submit"
              aria-label="Scan Threat"
              className="inline-flex h-7 items-center gap-1.5 rounded-[7px] bg-[#E8EFEF] px-2.5 text-[11.5px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA]"
            >
              <span className="hidden sm:inline">Scan Threat</span>
              <span className="sm:hidden">Scan</span>
              <SendHorizontal className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Bottom toolbar row matching reference */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#142629] bg-[#070F11]/85 px-3.5 py-2 text-[11px]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1 rounded-[5px] border border-[#1B2D30] bg-[#0C1719] px-2 py-0.5 text-[10.5px] text-[#C5CDCE] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB]"
            >
              <span>+ Sample input</span>
            </button>

            <span className="cs-mono-meta text-[10.5px] text-[#667072]">
              {value.length} / {SCANNER_MAX_LENGTH}
            </span>

            {pasteNotice && <span className="text-[10.5px] text-[#EAB308]">{pasteNotice}</span>}
          </div>

          <Link
            href="/assistant"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#B8C1C2] transition-colors hover:text-[#37E5DB]"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#19C0BA]" />
            <span>Cybersecurity Assistant</span>
          </Link>
        </div>
      </form>

      {/* Validation error feedback */}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-[#4A1C20] bg-[#1D0D0F]/95 px-3 py-2 text-[11.5px] text-[#FCA5A5]"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#EF4444]" />
          <span>{error}</span>
        </div>
      )}

      {/* Phase 01 honest validation notice (never fabricates risk scores) */}
      {result && (
        <div
          role="status"
          className="flex flex-col gap-1 rounded-lg border border-[#1E3B3E] bg-[#091517]/95 px-3.5 py-2.5 text-[11.5px] text-[#D8E0E0]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-medium text-[#37E5DB]">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>Phase 01 Validation Passed — Engine Pending Phase 02</span>
            </div>
            <span className="cs-mono-meta rounded-sm border border-[#1A3336] bg-[#0E1E20] px-1.5 py-0.5 text-[10px] text-[#9A9E9F]">
              Format: {result.detectedFormat} · {result.characterCount} chars
            </span>
          </div>
          <p className="text-[#9A9E9F]">{result.phaseNotice}</p>
          <p className="cs-mono-meta truncate text-[10.5px] text-[#6E787A]">
            Defanged preview: {result.normalizedPreview}
          </p>
        </div>
      )}
    </div>
  );
}
