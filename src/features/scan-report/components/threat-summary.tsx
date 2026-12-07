'use client';

import { RiskBreakdown } from '@/components/risk/risk-breakdown';
import { RiskGauge } from '@/components/risk/risk-gauge';
import { RiskRadar } from '@/components/risk/risk-radar';
import type { ScanResult } from '@/core/detection/types';
import { getRiskLevelMeta } from '@/core/scoring/risk-levels';

export function ThreatSummary({ result }: { result: ScanResult }) {
  const meta = getRiskLevelMeta(result.riskLevel);

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
      <section
        aria-label="Risk Gauge and Summary"
        className="cs-card flex flex-col justify-between p-4 lg:col-span-4"
      >
        <h2 className="cs-card-title mb-2">Threat Risk Assessment</h2>
        <RiskGauge score={result.riskScore} riskLevel={result.riskLevel} scanId={result.scanId} />
        <p className="mt-3 rounded-[8px] border border-[#182628] bg-[#081012] p-2.5 text-[11.5px] leading-relaxed text-[#B8C0C1]">
          {meta.summary}
        </p>
      </section>

      <section
        aria-label="6-Axis Threat Signal Radar"
        className="cs-card flex flex-col justify-between p-4 lg:col-span-4"
      >
        <h2 className="cs-card-title mb-1">Signal Profile Radar</h2>
        <RiskRadar scan={result} />
      </section>

      <section
        aria-label="Explainable Score Breakdown"
        className="cs-card flex flex-col justify-between p-4 lg:col-span-4"
      >
        <h2 className="cs-card-title mb-2.5">Explainable Score Contributions</h2>
        <RiskBreakdown
          contributions={result.scoreContributions}
          modifiers={result.contextualModifiers}
          totalScore={result.riskScore}
        />
      </section>
    </div>
  );
}
