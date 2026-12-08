'use client';

import type { ManipulationIndicator } from '@/core/detection/types';

export function ManipulationBreakdown({
  indicators,
}: {
  indicators: ManipulationIndicator[];
}) {
  const active = indicators.filter((i) => i.score > 0);
  const ordered = [...indicators].sort((a, b) => b.score - a.score);

  return (
    <section aria-label="Social Engineering Dimension Breakdown" className="cs-card p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="cs-card-title">Observed Manipulation Dimensions</h2>
        <span className="text-[10.5px] text-[#7D8587]">
          Heuristic indicator strength (0–100)
        </span>
      </div>

      {active.length === 0 ? (
        <p className="rounded-lg border border-[#182628] bg-[#081012] p-3 text-[12px] text-[#9A9E9F]">
          No coercive urgency, fear, authority, secrecy, or verification-avoidance indicators were
          triggered in this submission.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ordered.map((ind) => (
            <div
              key={ind.dimension}
              className="rounded-lg border border-[#182628] bg-[#081012] p-2.5"
            >
              <div className="mb-1 flex items-center justify-between gap-2 text-[11.5px]">
                <span className="font-medium text-[#E6EBEB]">{ind.label}</span>
                <span
                  className={
                    ind.score > 0
                      ? 'cs-mono-meta font-medium text-[#37E5DB]'
                      : 'cs-mono-meta text-[#7D8587]'
                  }
                >
                  {ind.score}/100
                </span>
              </div>
              <div
                className="cs-hatched-track h-1 w-full overflow-hidden rounded-full"
                role="progressbar"
                aria-label={`${ind.label} indicator strength`}
                aria-valuenow={ind.score}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-[#19C0BA] transition-all duration-300"
                  style={{ width: `${ind.score}%` }}
                />
              </div>
              <p className="mt-1.5 text-[10.5px] leading-snug text-[#8A9496]">{ind.description}</p>
              {ind.evidenceSnippets.length > 0 && (
                <p className="cs-mono-meta mt-1 truncate rounded bg-[#050A0B] px-1.5 py-0.5 text-[10px] text-[#B8C0C1]">
                  Cue: {ind.evidenceSnippets[0]}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
