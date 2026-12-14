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
import type { ScanResult } from '@/core/detection/types';

gsap.registerPlugin(useGSAP);

interface ScanReportViewProps {
  result: ScanResult;
  originalText: string;
  onReset: () => void;
  detailMode?: 'simple' | 'advanced';
}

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
        </>
      )}

      <div className="cs-report-block">
        <LimitationsPanel limitations={result.limitations} />
      </div>
    </div>
  );
}
