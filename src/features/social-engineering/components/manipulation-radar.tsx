'use client';

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { RiskAssessmentRadar } from '@/components/charts/RiskAssessmentRadar';
import type { ManipulationIndicator } from '@/core/detection/types';
import type { RadarDimension } from '@/types/dashboard';

gsap.registerPlugin(useGSAP);

const RADAR_SIX_KEYS: readonly ManipulationIndicator['dimension'][] = [
  'urgency',
  'fear',
  'authority',
  'financial-pressure',
  'credential-solicitation',
  'trust-exploitation',
];

const SHORT_LABELS: Record<ManipulationIndicator['dimension'], string> = {
  urgency: 'Urgency',
  fear: 'Fear',
  authority: 'Authority',
  secrecy: 'Secrecy',
  'financial-pressure': 'Financial',
  'reward-manipulation': 'Reward',
  'trust-exploitation': 'Trust',
  'credential-solicitation': 'Credential',
  isolation: 'Isolation',
  'verification-avoidance': 'Bypass',
};

interface ManipulationRadarProps {
  indicators: ManipulationIndicator[];
  overallScore: number;
  scanId: string;
}

export function ManipulationRadar({
  indicators,
  overallScore,
  scanId,
}: ManipulationRadarProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!containerRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          containerRef.current,
          { opacity: 0.7, scale: 0.98 },
          { opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out', clearProps: 'transform' },
        );
      });
      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [scanId] },
  );

  // Pick top 6 active dimensions (defaulting to the core 6 axes when inactive)
  const activeExtra = indicators.filter(
    (ind) => ind.score > 0 && !RADAR_SIX_KEYS.includes(ind.dimension),
  );
  const selectedDims: ManipulationIndicator[] = [];
  for (const ind of indicators) {
    if (RADAR_SIX_KEYS.includes(ind.dimension)) {
      selectedDims.push(ind);
    }
  }
  for (const extra of activeExtra) {
    const replaceIdx = selectedDims.findIndex((d) => d.score === 0);
    if (replaceIdx !== -1) {
      selectedDims[replaceIdx] = extra;
    }
  }

  const radarDimensions: RadarDimension[] = selectedDims.slice(0, 6).map((ind) => ({
    key: ind.dimension,
    label: ind.label,
    shortLabel: SHORT_LABELS[ind.dimension],
    score: ind.score,
    description: ind.description,
  }));

  const activeCount = indicators.filter((i) => i.score > 0).length;

  return (
    <section aria-label="Social Engineering Manipulation Radar" ref={containerRef} className="cs-card p-4">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 className="cs-card-title">Social Engineering Indicator Radar</h2>
        <span className="cs-mono-meta rounded border border-[#193335] bg-[#0D1E20] px-2 py-0.5 text-[10px] text-[#37E5DB]">
          {activeCount} / 10 tactics observed
        </span>
      </div>

      <p className="mb-2 text-[11px] text-[#8A9496]">
        Heuristic indicator strength derived from matched communication rules — not psychological profiling.
      </p>

      <RiskAssessmentRadar
        overallScore={String(overallScore)}
        subtitle={
          activeCount > 0
            ? `${activeCount} manipulation tactic${activeCount === 1 ? '' : 's'} detected in message`
            : 'No manipulation tactics observed'
        }
        dimensions={radarDimensions}
        isIllustrative={false}
      />
    </section>
  );
}
