'use client';

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { CheckCircle2, Loader2 } from 'lucide-react';
import type { ScanStageId } from '@/stores/session-scan.store';

gsap.registerPlugin(useGSAP);

const STAGES: { id: ScanStageId; label: string }[] = [
  { id: 'validating', label: 'Validating input' },
  { id: 'classifying', label: 'Classifying content' },
  { id: 'extracting-urls', label: 'Extracting URLs' },
  { id: 'evaluating', label: 'Evaluating indicators' },
  { id: 'scoring', label: 'Calculating risk' },
  { id: 'preparing', label: 'Preparing assessment' },
];

interface ScanProgressProps {
  isScanning: boolean;
  completedScanId: string | null;
  durationMs?: number;
}

export function ScanProgress({ isScanning, completedScanId, durationMs }: ScanProgressProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!rootRef.current || (!isScanning && !completedScanId)) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          rootRef.current,
          { opacity: 0, y: -4 },
          { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out' },
        );
      });
      return () => mm.revert();
    },
    { dependencies: [isScanning, completedScanId] },
  );

  if (!isScanning && !completedScanId) return null;

  return (
    <div
      ref={rootRef}
      className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#16282B] bg-[#071113]/90 px-3 py-1.5 text-[10.5px]"
    >
      <div className="flex items-center gap-2 text-[#C5CDCE]">
        {isScanning ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#37E5DB]" aria-hidden="true" />
            <span>Evaluating local detection rules…</span>
          </>
        ) : (
          <>
            <CheckCircle2 className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
            <span>
              Pipeline completed locally ({STAGES.length}/{STAGES.length} stages)
            </span>
          </>
        )}
      </div>

      {durationMs !== undefined && !isScanning && (
        <span className="cs-mono-meta text-[#7D8587]">Local analysis · {durationMs} ms</span>
      )}
    </div>
  );
}
