'use client';

import Link from 'next/link';
import { ArrowRight, Trash2 } from 'lucide-react';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';
import { RiskBadge } from '@/components/risk/risk-badge';
import { useSessionScanStore } from '@/stores/session-scan.store';

export default function HistoryPage() {
  const scans = useSessionScanStore((s) => s.scans);
  const selectScan = useSessionScanStore((s) => s.selectScan);
  const resetSession = useSessionScanStore((s) => s.resetSession);

  return (
    <WorkspacePlaceholder
      title="Session Scan History"
      description="Transient in-memory list of completed assessments in this browser session."
      phaseTarget="In-Memory Only · Resets on Refresh"
    >
      <div className="space-y-3">
        <section className="cs-card flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <h2 className="cs-card-title">Privacy-First Session Memory</h2>
            <p className="mt-1 text-[12px] text-[#9A9E9F]">
              Completed scans are held strictly in volatile memory during this session and are never
              written to localStorage, cookies, or a server database.
            </p>
          </div>
          {scans.length > 0 && (
            <button
              type="button"
              onClick={resetSession}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#4A1C20] bg-[#2B1215] px-3 py-1.5 text-[11.5px] font-medium text-[#FCA5A5] hover:bg-[#3B191D]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Session ({scans.length})</span>
            </button>
          )}
        </section>

        {scans.length === 0 ? (
          <section className="cs-card p-6 text-center">
            <p className="text-[13px] font-medium text-[#E6EBEB]">No completed scans in this session</p>
            <p className="mt-1 text-[12px] text-[#9A9E9F]">
              Run an assessment in the Unified Threat Scanner to inspect evidence and session metrics.
            </p>
            <Link
              href="/scan"
              className="mt-4 inline-flex items-center gap-1.5 rounded-[8px] border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] hover:bg-[#193537]"
            >
              <span>Open Unified Scanner</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </section>
        ) : (
          <div className="space-y-2.5">
            {scans.map(({ result }) => (
              <article
                key={result.scanId}
                className="cs-card flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <RiskBadge level={result.riskLevel} />
                    <span className="cs-mono-meta text-[12px] font-medium text-[#FBFBFB]">
                      {result.riskScore} / 100
                    </span>
                    <span className="cs-mono-meta text-[10.5px] uppercase text-[#7D8587]">
                      {result.inputType} · {result.findings.length} findings
                    </span>
                  </div>
                  <p className="cs-mono-meta truncate text-[11.5px] text-[#B8C0C1]">
                    {result.analyzedContentPreview}
                  </p>
                </div>

                <Link
                  href={result.inputType === 'url' ? '/scan/url' : '/scan'}
                  onClick={() => selectScan(result.scanId)}
                  className="inline-flex items-center gap-1 rounded-[7px] border border-[#1E3B3E] bg-[#0D1E20] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] hover:bg-[#132728]"
                >
                  <span>Inspect Report</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </WorkspacePlaceholder>
  );
}
