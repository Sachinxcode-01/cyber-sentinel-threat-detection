'use client';

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { EvidencePanel } from '@/features/scan-report/components/evidence-panel';
import { HighlightedContent } from '@/features/scan-report/components/highlighted-content';
import { LimitationsPanel } from '@/features/scan-report/components/limitations-panel';
import { ReportHeader } from '@/features/scan-report/components/report-header';
import { SafetyActions } from '@/features/scan-report/components/safety-actions';
import { ThreatSummary } from '@/features/scan-report/components/threat-summary';
import { UrlDetails } from '@/features/scan-report/components/url-details';
import { ReputationResults } from '@/features/threat-intelligence/components/reputation-results';
import { ReputationSummary } from '@/features/threat-intelligence/components/reputation-summary';
import type { DetectionModuleStatus, ScanResult } from '@/core/detection/types';

gsap.registerPlugin(useGSAP);

interface ScanReportViewProps {
  result: ScanResult;
  originalText: string;
  onReset: () => void;
  detailMode?: 'simple' | 'advanced';
}

const MODULE_MODE_STYLE: Record<
  DetectionModuleStatus['mode'],
  { label: string; className: string }
> = {
  'live-api': {
    label: 'Live API',
    className: 'border-[#1B4A4A] bg-[#0B2324] text-[#37E5DB]',
  },
  'local-deterministic': {
    label: 'Local Rules',
    className: 'border-[#1E3B3E] bg-[#0D1E20] text-[#9AC8C9]',
  },
  'heuristic-fallback': {
    label: 'Heuristic',
    className: 'border-[#3F3412] bg-[#1F1A0B] text-[#FDE047]',
  },
  skipped: {
    label: 'Skipped',
    className: 'border-[#1C2628] bg-[#0A1113] text-[#7D8587]',
  },
};

export function ScanReportView({
  result,
  originalText,
  onReset,
  detailMode = 'advanced',
}: ScanReportViewProps) {
  const reportRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!reportRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.cs-report-block',
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.28,
            stagger: 0.05,
            ease: 'power2.out',
            clearProps: 'transform',
          },
        );
      });
      return () => mm.revert();
    },
    { scope: reportRef, dependencies: [result.scanId] },
  );

  return (
    <div ref={reportRef} className="space-y-3">
      <div className="cs-report-block">
        <ReportHeader result={result} onReset={onReset} />
      </div>

      <div className="cs-report-block grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ThreatSummary result={result} />
        </div>
        <div className="lg:col-span-5">
          <SafetyActions
            recommendations={result.recommendations}
            riskLevel={result.riskLevel}
            categories={result.categories}
          />
        </div>
      </div>

      {detailMode === 'advanced' && (
        <>
          {originalText.length > 0 && (
            <div className="cs-report-block">
              <HighlightedContent originalText={originalText} findings={result.findings} />
            </div>
          )}

          <div className="cs-report-block">
            <UrlDetails urls={result.urlDetails} />
          </div>

          <div className="cs-report-block">
            <EvidencePanel findings={result.findings} />
          </div>

          {result.moduleStatuses && result.moduleStatuses.length > 0 && (
            <section
              aria-label="Detection Engines and Live API Coverage"
              className="cs-report-block cs-card p-4"
            >
              <h2 className="cs-card-title mb-2.5">Detection Engines &amp; Live API Coverage</h2>
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {result.moduleStatuses.map((mod) => {
                  const style = MODULE_MODE_STYLE[mod.mode];
                  return (
                    <div
                      key={mod.moduleId}
                      className="rounded-lg border border-[#182628] bg-[#081012] p-2.5 text-[11px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[#E6EBEB]">{mod.label}</span>
                        <span
                          className={`cs-mono-meta rounded border px-1.5 py-0.5 text-[9.5px] uppercase ${style.className}`}
                        >
                          {style.label}
                        </span>
                      </div>
                      <p className="mt-1 text-[#9A9E9F]">{mod.detail}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {result.reputation && result.reputation.providers.length > 0 && (
            <div className="cs-report-block space-y-3">
              <ReputationSummary reputation={result.reputation} />
              <ReputationResults results={result.reputation.providers} />
            </div>
          )}
        </>
      )}

      <div className="cs-report-block">
        <LimitationsPanel limitations={result.limitations} />
      </div>
    </div>
  );
}
