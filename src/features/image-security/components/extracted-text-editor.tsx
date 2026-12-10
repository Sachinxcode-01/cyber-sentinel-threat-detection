'use client';

import { useMemo, useState } from 'react';
import { Check, Copy, Eraser, RotateCcw, ScanText } from 'lucide-react';
import type { OCRTextRegion } from '@/core/image/types';
import { cn } from '@/lib/utils';

interface ExtractedTextEditorProps {
  ocrText: string;
  regions: OCRTextRegion[];
  onAnalyzeCorrected: (text: string) => void;
  onRerunOcr: () => void;
  disabled?: boolean;
}

/**
 * Extracted-text review and correction (§14).
 * Machine text, user corrections, and security findings stay visually
 * distinct. Low-confidence words are highlighted where the engine reported
 * them; corrected text without a reliable region mapping is never given
 * invented bounding boxes.
 */
export function ExtractedTextEditor({
  ocrText,
  regions,
  onAnalyzeCorrected,
  onRerunOcr,
  disabled = false,
}: ExtractedTextEditorProps) {
  const [corrected, setCorrected] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const value = corrected ?? ocrText;
  const isEdited = corrected !== null && corrected !== ocrText;

  const lowConfidenceCount = useMemo(
    () => regions.filter((r) => r.confidence !== undefined && r.confidence < 60).length,
    [regions],
  );

  const copyValue = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section aria-label="Extracted text" className="cs-card p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="cs-card-title flex items-center gap-2">
          <ScanText className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <span>Extracted Text</span>
          {isEdited && (
            <span className="rounded-[4px] border border-[#3F3412] bg-[#26200D] px-1.5 py-0.5 text-[9.5px] font-medium uppercase tracking-wide text-[#EAB308]">
              User-corrected
            </span>
          )}
        </h3>
        <span className="cs-mono-meta text-[10.5px] text-[#7D8587]">
          {value.length.toLocaleString('en-US')} chars
          {lowConfidenceCount > 0 && ` · ${lowConfidenceCount} low-confidence word${lowConfidenceCount === 1 ? '' : 's'}`}
        </span>
      </div>

      <p className="mb-2 text-[11px] leading-relaxed text-[#7D8587]">
        Machine-extracted text is shown for review. Correct any errors, then re-run analysis —
        detections use your corrected text, and image highlights are only shown where the
        original OCR region could be mapped reliably.
      </p>

      <label htmlFor="cs-extracted-text" className="sr-only">
        Extracted text (editable)
      </label>
      <textarea
        id="cs-extracted-text"
        value={value}
        disabled={disabled}
        rows={8}
        onChange={(e) => setCorrected(e.target.value)}
        className="cs-scanner-field w-full resize-y rounded-md border bg-[#060C0E] px-3 py-2 text-[12.5px] leading-relaxed text-[#FBFBFB] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-60"
      />

      {regions.length > 0 && (
        <div className="mt-2 max-h-28 overflow-y-auto rounded-md border border-[#142629] bg-[#070F11] p-2" aria-label="Low-confidence words">
          <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-[#8A9496]">
            Low-confidence words (review carefully)
          </p>
          <p className="flex flex-wrap gap-1">
            {regions
              .filter((r) => r.confidence !== undefined && r.confidence < 60)
              .slice(0, 30)
              .map((r) => (
                <span
                  key={r.id}
                  className="rounded-[4px] border border-[#4A2F10] bg-[#291B0B] px-1.5 py-0.5 text-[10.5px] text-[#F59E0B]"
                  title={`Engine confidence ${r.confidence}`}
                >
                  {r.text}
                  <span className="cs-mono-meta ml-1 opacity-70">{Math.round(r.confidence!)}%</span>
                </span>
              ))}
            {lowConfidenceCount === 0 && (
              <span className="text-[11px] text-[#7D8587]">No low-confidence words reported.</span>
            )}
          </p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={disabled || value.trim().length < 4}
          onClick={() => onAnalyzeCorrected(value)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-[7px] bg-[#E8EFEF] px-3 py-1.5 text-[11.5px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA] disabled:opacity-50',
          )}
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Analyse corrected text</span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setCorrected(null)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1.5 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Restore original OCR output</span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setCorrected('')}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1.5 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50"
        >
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Clear</span>
        </button>
        <button
          type="button"
          disabled={disabled || value.length === 0}
          onClick={() => void copyValue()}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1.5 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50"
          aria-live="polite"
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copied ? 'Copied' : 'Copy extracted text'}</span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onRerunOcr}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1.5 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Re-run OCR</span>
        </button>
      </div>
    </section>
  );
}
