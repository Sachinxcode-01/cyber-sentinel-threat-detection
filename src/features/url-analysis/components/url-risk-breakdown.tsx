import { Layers } from 'lucide-react';
import { RiskBreakdown } from '@/components/risk/risk-breakdown';
import type { ScanResult } from '@/core/detection/types';
import type { IndicatorStrength, StructuralIndicator } from '@/core/url/types';
import { cn } from '@/lib/utils';

const STRENGTH_STYLE: Record<IndicatorStrength, { label: string; className: string }> = {
  strong: {
    label: 'Strong Indicator',
    className: 'border-[#5E2326] bg-[#2B1215] text-[#FCA5A5]',
  },
  moderate: {
    label: 'Moderate Indicator',
    className: 'border-[#543213] bg-[#291808] text-[#FB923C]',
  },
  weak: {
    label: 'Weak Indicator',
    className: 'border-[#3F3412] bg-[#211B0C] text-[#FDE047]',
  },
};

export function UrlRiskBreakdown({
  result,
  indicators,
}: {
  result: ScanResult;
  indicators: StructuralIndicator[];
}) {
  return (
    <section aria-label="Explainable URL Structural and Score Breakdown" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Structural Indicators &amp; Explainable Score</h2>
        </div>
        <span className="cs-mono-meta text-[10.5px] text-[#7D8587]">
          {indicators.length} structural rule(s) triggered
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-7">
          {indicators.length === 0 ? (
            <div className="rounded-[8px] border border-[#182628] bg-[#081012] p-3 text-[11.5px] text-[#9A9E9F]">
              No structural red flags matched local rules. Note: absence of structural warnings does
              not guarantee a destination is safe.
            </div>
          ) : (
            indicators.map((ind) => {
              const sMeta = STRENGTH_STYLE[ind.strength];
              return (
                <article
                  key={ind.id}
                  className="rounded-[8px] border border-[#182628] bg-[#081012] p-3 text-[11.5px]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-[#FBFBFB]">{ind.title}</span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'rounded border px-1.5 py-0.5 text-[10px] font-medium',
                          sMeta.className,
                        )}
                      >
                        {sMeta.label}
                      </span>
                      <span className="cs-mono-meta text-[10px] text-[#7D8587]">{ind.ruleId}</span>
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#9A9E9F]">
                    {ind.description}
                  </p>
                </article>
              );
            })
          )}
        </div>

        <div className="lg:col-span-5">
          <RiskBreakdown
            contributions={result.scoreContributions}
            modifiers={result.contextualModifiers}
            totalScore={result.riskScore}
          />
        </div>
      </div>
    </section>
  );
}
