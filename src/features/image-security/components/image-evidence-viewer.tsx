'use client';

import { useMemo, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Eye, EyeOff, ZoomIn, ZoomOut } from 'lucide-react';
import type { VisualEvidence } from '@/services/visual-analysis/image-analysis.service';
import type { CoordinateTransform } from '@/core/image/types';
import { cn } from '@/lib/utils';

gsap.registerPlugin(useGSAP);

interface ImageEvidenceViewerProps {
  /** Processed canvas rendered as an <img> via object URL from the source file. */
  imageSrc: string | null;
  evidence: VisualEvidence[];
  transform: CoordinateTransform | null;
  activeEvidenceId: string | null;
  onSelectEvidence: (findingId: string | null) => void;
  imageAlt: string;
}

/**
 * Visual evidence overlay (§15): OCR regions that triggered detection rules
 * are drawn as boxes in processed-image space, mapped from original space.
 * Unmappable findings never get invented boxes. Click/hover/keyboard
 * inspection is synchronized with the textual evidence list.
 */
export function ImageEvidenceViewer({
  imageSrc,
  evidence,
  transform,
  activeEvidenceId,
  onSelectEvidence,
  imageAlt,
}: ImageEvidenceViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [showOverlay, setShowOverlay] = useState(true);
  const [measured, setMeasured] = useState<{
    src: string;
    width: number;
    height: number;
  } | null>(null);
  // Keyed by imageSrc so a stale measurement from a previous image is never
  // used for evidence percentages (no effect-driven reset needed).
  const naturalSize =
    measured && imageSrc && measured.src === imageSrc
      ? { width: measured.width, height: measured.height }
      : null;

  // Evidence boxes arrive in ORIGINAL image space (the service maps OCR
  // regions back through the preprocessing transform). The preview displays
  // the original file, so percentages are relative to its natural size.
  const mappedEvidence = useMemo(
    () => evidence.filter((ev) => ev.box !== null),
    [evidence],
  );

  useGSAP(
    () => {
      if (!containerRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.cs-evidence-box',
          { opacity: 0, scale: 0.94 },
          { opacity: 1, scale: 1, duration: 0.3, stagger: 0.06, ease: 'power2.out', clearProps: 'transform' },
        );
      });
      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [evidence.length, imageSrc] },
  );

  if (!imageSrc) {
    return (
      <div className="flex h-48 items-center justify-center rounded-lg border border-[#1B2D30] bg-[#081114] text-[12px] text-[#7D8587]">
        Select an image to preview it here.
      </div>
    );
  }

  const displayW = naturalSize?.width ?? transform?.originalWidth ?? 0;
  const displayH = naturalSize?.height ?? transform?.originalHeight ?? 0;

  return (
    <div ref={containerRef}>
      <div className="mb-2 flex flex-wrap items-center gap-2" role="group" aria-label="Image view controls">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.25) * 100) / 100))}
          aria-label="Zoom out"
          className="inline-flex items-center gap-1 rounded-md border border-[#1B2D30] bg-[#0B1517] px-2 py-1 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
        >
          <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Zoom out</span>
        </button>
        <span className="cs-mono-meta text-[10.5px] text-[#8A9496]" aria-live="polite">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(3, Math.round((z + 0.25) * 100) / 100))}
          aria-label="Zoom in"
          className="inline-flex items-center gap-1 rounded-md border border-[#1B2D30] bg-[#0B1517] px-2 py-1 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
        >
          <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Zoom in</span>
        </button>
        <button
          type="button"
          onClick={() => setShowOverlay((s) => !s)}
          aria-pressed={showOverlay}
          className="inline-flex items-center gap-1 rounded-md border border-[#1B2D30] bg-[#0B1517] px-2 py-1 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
        >
          {showOverlay ? (
            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{showOverlay ? 'Hide' : 'Show'} evidence</span>
        </button>
        {mappedEvidence.length > 0 && (
          <span className="text-[10.5px] text-[#7D8587]">
            {mappedEvidence.length} highlighted region{mappedEvidence.length === 1 ? '' : 's'}
          </span>
        )}
      </div>

      <div className="overflow-auto rounded-lg border border-[#1B2D30] bg-[#050A0C]">
        <div
          className="relative mx-auto w-fit"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt={imageAlt}
            className="max-h-[520px] w-auto max-w-full"
            onLoad={(e) => {
              const img = e.currentTarget;
              setMeasured({
                src: imageSrc ?? '',
                width: img.naturalWidth,
                height: img.naturalHeight,
              });
            }}
          />
          {showOverlay && displayW > 0 && displayH > 0 && (
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              {mappedEvidence.map((ev) => {
                const box = ev.box!;
                const left = (box.x / displayW) * 100;
                const top = (box.y / displayH) * 100;
                const width = (box.width / displayW) * 100;
                const height = (box.height / displayH) * 100;
                const isActive = activeEvidenceId === ev.findingId;
                return (
                  <button
                    key={ev.findingId}
                    type="button"
                    className={cn(
                      'cs-evidence-box pointer-events-auto absolute rounded-[3px] border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#37E5DB]',
                      isActive
                        ? 'border-[#37E5DB] bg-[#19C0BA]/25'
                        : 'border-[#EF4444]/80 bg-[#EF4444]/10 hover:border-[#37E5DB]',
                    )}
                    style={{
                      left: `${left}%`,
                      top: `${top}%`,
                      width: `${Math.max(width, 1.5)}%`,
                      height: `${Math.max(height, 3)}%`,
                    }}
                    aria-label={`Evidence: ${ev.title}${ev.regionText ? ` — "${ev.regionText}"` : ''}`}
                    onClick={() => onSelectEvidence(isActive ? null : ev.findingId)}
                    onMouseEnter={() => onSelectEvidence(ev.findingId)}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
      <p className="sr-only" role="status">
        {activeEvidenceId
          ? `Inspecting evidence: ${evidence.find((e) => e.findingId === activeEvidenceId)?.title ?? 'unknown'}`
          : 'No evidence region selected.'}
      </p>
    </div>
  );
}
