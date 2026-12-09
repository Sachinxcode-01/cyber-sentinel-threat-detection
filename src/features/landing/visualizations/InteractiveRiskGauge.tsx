'use client';

import { useState } from 'react';
import { AlertCircle, ShieldAlert } from 'lucide-react';
import { RiskGauge } from '@/components/risk/risk-gauge';
import { RiskBadge } from '@/components/risk/risk-badge';
import { RISK_BAND_EXPLAINERS } from '@/features/landing/content/landing-content';
import { cn } from '@/lib/utils';

export function InteractiveRiskGauge() {
  const [selectedIdx, setSelectedIdx] = useState(2); // Default to Suspicious (40-59)
  const active = RISK_BAND_EXPLAINERS[selectedIdx] ?? RISK_BAND_EXPLAINERS[0]!;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: Educational Band Selector */}
      <div className="space-y-2 lg:col-span-7">
        <p className="cs-mono-meta mb-2 text-[11px] uppercase tracking-wider text-[#19C0BA]">
          Educational Demonstration · Select a Risk Classification Band
        </p>
        <div
          role="tablist"
          aria-label="Illustrative risk classification bands"
          className="space-y-2"
        >
          {RISK_BAND_EXPLAINERS.map((band, idx) => {
            const activeTab = idx === selectedIdx;
            return (
              <button
                key={band.level}
                type="button"
                role="tab"
                aria-selected={activeTab}
                onClick={() => setSelectedIdx(idx)}
                className={cn(
                  'flex w-full flex-col gap-1.5 rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] sm:flex-row sm:items-center sm:justify-between',
                  activeTab
                    ? 'border-[#19C0BA] bg-[#0F2123]'
                    : 'border-[#1C292B] bg-[#0A1113] hover:border-[#244347]',
                )}
              >
                <div className="flex items-center gap-2.5">
                  <RiskBadge level={band.level} showRange />
                  <span className="text-[13px] font-medium text-[#FBFBFB]">{band.label}</span>
                </div>
                <span className="cs-mono-meta text-[11px] text-[#9A9E9F]">
                  Sample index: {band.sampleScore}/100
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Reused RiskGauge + Classification Explanation */}
      <div
        role="tabpanel"
        aria-label={`${active.label} explanation`}
        className="cs-card flex flex-col justify-between gap-4 p-5 lg:col-span-5"
      >
        <div className="flex flex-col items-center border-b border-[#142325] pb-4">
          <span className="cs-mono-meta mb-2 rounded border border-[#1E3B3E] bg-[#0B191B] px-2 py-0.5 text-[10px] text-[#37E5DB]">
            Illustrative Example ({active.rangeLabel})
          </span>
          <RiskGauge
            score={active.sampleScore}
            riskLevel={active.level}
            scanId={`explainer-${active.level}`}
          />
        </div>

        <div className="space-y-3 text-[12.5px]">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-[#8A9496]">
              Classification Meaning
            </p>
            <p className="mt-1 leading-relaxed text-[#E2E8E8]">{active.summary}</p>
          </div>

          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-[#19C0BA]">
              Recommended Next Action
            </p>
            <p className="mt-1 leading-relaxed text-[#B8C4C5]">{active.nextAction}</p>
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-[#1B2B2E] bg-[#070E10] p-3 text-[11.5px] text-[#9A9E9F]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#EAB308]" aria-hidden="true" />
            <span>{active.limitationNote}</span>
          </div>

          <div className="flex items-start gap-2 text-[11px] text-[#8A9496]">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#19C0BA]" aria-hidden="true" />
            <span>
              Scores represent detected warning indicators, not a statistical probability of fraud. A
              low score does not guarantee content is safe.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
