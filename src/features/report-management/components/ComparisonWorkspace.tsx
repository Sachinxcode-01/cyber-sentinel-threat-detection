'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, ArrowLeft, GitCompareArrows } from 'lucide-react';
import Link from 'next/link';
import gsap from 'gsap';
import { RiskBadge } from '@/components/risk/risk-badge';
import type { HistoryScanRecord } from '@/core/history/types';

export function ComparisonWorkspace() {
  const searchParams = useSearchParams();
  const idsParam = searchParams.get('ids') ?? '';
  const ids = idsParam.split(',').filter(Boolean).slice(0, 3);

  const [records, setRecords] = useState<(HistoryScanRecord | null)[]>([]);
  const [loading, setLoading] = useState(true);
  const [prevIdsParam, setPrevIdsParam] = useState(idsParam);

  if (idsParam !== prevIdsParam) {
    setPrevIdsParam(idsParam);
    setLoading(true);
  }
  const compRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (ids.length < 2) return;
    let obsolete = false;
    void Promise.all(
      ids.map((id) =>
        fetch(`/api/history/${id}`, { cache: 'no-store' })
          .then((r) => r.json())
          .then((j) => (j.success ? (j.data as HistoryScanRecord) : null))
          .catch(() => null),
      ),
    ).then((results) => {
      if (obsolete) return;
      setRecords(results);
      setLoading(false);
    });
    return () => {
      obsolete = true;
    };
  }, [idsParam]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (prefersReducedMotion || !compRef.current || loading) return;
    const cols = compRef.current.querySelectorAll('[data-col]');
    gsap.fromTo(
      cols,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.3, stagger: 0.1, ease: 'power2.out', clearProps: 'transform,opacity' },
    );
  }, [loading, prefersReducedMotion]);

  if (ids.length < 2) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 text-center">
        <GitCompareArrows className="mx-auto mb-3 h-10 w-10 text-[#5A6468]" aria-hidden="true" />
        <p className="text-[13.5px] font-medium text-[#E6EBEB]">Select assessments to compare</p>
        <p className="mt-1 text-[12px] text-[#5A6468]">
          Choose 2–3 assessments from your history and click Compare.
        </p>
        <Link
          href="/history"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] hover:bg-[#193537]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to History</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6">
      <Link
        href="/history"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] hover:text-[#19C0BA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to History
      </Link>

      <div className="mb-5">
        <h1 className="cs-title-page">Assessment Comparison</h1>
        <p className="cs-subtitle-page mt-1">
          Comparing {ids.length} saved assessments side by side.
        </p>
      </div>

      {/* Version warning */}
      <div className="mb-4 flex items-start gap-2 rounded-lg border border-[#2B2800] bg-[#1A1600] p-3 text-[11.5px] text-[#FDE68A]">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Assessments run with different detection engine versions may not be directly comparable.
          A lower risk score does not confirm that an external threat has changed. These are saved
          assessment snapshots, not live security measurements.
        </span>
      </div>

      {loading && (
        <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${ids.length}, 1fr)` }}>
          {ids.map((id) => (
            <div key={id} className="h-80 animate-pulse rounded-xl border border-[#1C292B] bg-[#0B1113]" />
          ))}
        </div>
      )}

      {!loading && records.length > 0 && (
        <div
          ref={compRef}
          className="grid gap-4"
          style={{ gridTemplateColumns: `repeat(${records.length}, 1fr)` }}
        >
          {records.map((record, i) =>
            record ? (
              <div key={record.id} data-col className="cs-card flex flex-col gap-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#5A6468]">Assessment {i + 1}</span>
                  <RiskBadge level={record.riskLevel as Parameters<typeof RiskBadge>[0]['level']} />
                </div>

                <p className="text-[12.5px] font-medium text-[#E6EBEB] line-clamp-3">
                  {record.title ?? record.analyzedContentPreview.slice(0, 120)}
                </p>

                {/* Risk score */}
                <div className="rounded-lg border border-[#1C292B] bg-[#070E10] p-3 text-center">
                  <div className="text-[11px] text-[#5A6468] mb-1">Risk Score</div>
                  <div className={`text-[28px] font-bold ${
                    record.riskScore === null ? 'text-[#5A6468]'
                    : record.riskScore >= 70 ? 'text-[#FCA5A5]'
                    : record.riskScore >= 40 ? 'text-[#FDE68A]'
                    : 'text-[#6EE7B7]'
                  }`}>
                    {record.riskScore !== null ? record.riskScore : 'N/A'}
                    {record.riskScore !== null && <span className="text-[14px] text-[#5A6468]">/100</span>}
                  </div>
                </div>

                {/* Categories */}
                <div>
                  <div className="mb-1.5 text-[11px] text-[#5A6468]">Threat Categories</div>
                  <div className="flex flex-wrap gap-1">
                    {record.categories.length > 0 ? record.categories.map((cat) => (
                      <span key={cat} className="rounded border border-[#1C292B] bg-[#0B1113] px-1.5 py-0.5 text-[10.5px] text-[#9A9E9F]">
                        {cat}
                      </span>
                    )) : (
                      <span className="text-[11px] text-[#5A6468]">None detected</span>
                    )}
                  </div>
                </div>

                {/* Metadata */}
                <dl className="space-y-1 text-[11.5px]">
                  <div className="flex justify-between">
                    <dt className="text-[#5A6468]">Scanner</dt>
                    <dd className="text-[#9A9E9F]">{record.scannerType ?? record.inputType}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#5A6468]">Findings</dt>
                    <dd className="text-[#9A9E9F]">{record.findingsCount}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#5A6468]">Status</dt>
                    <dd className={`${
                      record.assessmentStatus === 'complete' ? 'text-[#6EE7B7]'
                      : record.assessmentStatus === 'partial' ? 'text-[#FDE68A]'
                      : 'text-[#9A9E9F]'
                    }`}>{record.assessmentStatus}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#5A6468]">Date</dt>
                    <dd className="text-[#9A9E9F]">{new Date(record.analyzedAt).toLocaleDateString()}</dd>
                  </div>
                  {record.summaryPayload?.engineVersion && (
                    <div className="flex justify-between">
                      <dt className="text-[#5A6468]">Engine</dt>
                      <dd className="cs-mono-meta text-[#9A9E9F]">{record.summaryPayload.engineVersion}</dd>
                    </div>
                  )}
                </dl>

                <Link
                  href={`/history/${record.id}`}
                  className="mt-auto text-[11.5px] text-[#19C0BA] hover:text-[#37E5DB]"
                >
                  View full details →
                </Link>
              </div>
            ) : (
              <div key={i} data-col className="cs-card flex items-center justify-center p-4 text-[12px] text-[#5A6468]">
                Assessment not found or inaccessible.
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}
