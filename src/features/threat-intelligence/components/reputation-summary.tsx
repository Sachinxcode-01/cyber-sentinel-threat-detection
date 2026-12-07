'use client';

import { CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import type { ScanReputationSummary } from '@/core/detection/types';

export function ReputationSummary({ reputation }: { reputation: ScanReputationSummary }) {
  const statusTone =
    reputation.hasListedThreat
      ? 'border-[#4A1C20] bg-[#210D10] text-[#FCA5A5]'
      : reputation.assessmentStatus === 'complete'
        ? 'border-[#1B4A4A] bg-[#0B2324] text-[#37E5DB]'
        : 'border-[#3F3412] bg-[#1E180A] text-[#FDE047]';

  const Icon = reputation.hasListedThreat
    ? ShieldAlert
    : reputation.assessmentStatus === 'complete'
      ? CheckCircle2
      : Info;

  return (
    <section aria-label="External Reputation Coverage Summary" className="cs-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Assessment Coverage &amp; Reputation Summary</h2>
        </div>
        <span
          className={`cs-mono-meta inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] uppercase ${statusTone}`}
        >
          {reputation.assessmentStatus}
        </span>
      </div>

      <p className="mt-1.5 text-[12px] text-[#C5CDCE]">{reputation.coverageLabel}</p>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="rounded-[7px] border border-[#182628] bg-[#081012] px-3 py-2 text-[11px]">
          <span className="text-[#7D8587]">Local Structural Analysis</span>
          <p className="cs-mono-meta mt-0.5 font-medium uppercase text-[#37E5DB]">
            {reputation.coverage.localStructural}
          </p>
        </div>
        <div className="rounded-[7px] border border-[#182628] bg-[#081012] px-3 py-2 text-[11px]">
          <span className="text-[#7D8587]">Domain &amp; Brand Analysis</span>
          <p className="cs-mono-meta mt-0.5 font-medium uppercase text-[#37E5DB]">
            {reputation.coverage.domainAnalysis}
          </p>
        </div>
        <div className="rounded-[7px] border border-[#182628] bg-[#081012] px-3 py-2 text-[11px]">
          <span className="text-[#7D8587]">Unicode Homograph Inspection</span>
          <p className="cs-mono-meta mt-0.5 font-medium uppercase text-[#37E5DB]">
            {reputation.coverage.unicodeInspection}
          </p>
        </div>
      </div>
    </section>
  );
}
