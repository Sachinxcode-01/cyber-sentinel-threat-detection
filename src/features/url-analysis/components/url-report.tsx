'use client';

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Download } from 'lucide-react';
import { RiskGauge } from '@/components/risk/risk-gauge';
import { RiskRadar } from '@/components/risk/risk-radar';
import type { ScanResult } from '@/core/detection/types';
import { getRiskLevelMeta } from '@/core/scoring/risk-levels';
import { LimitationsPanel } from '@/features/scan-report/components/limitations-panel';
import { ReportHeader } from '@/features/scan-report/components/report-header';
import { SafetyActions } from '@/features/scan-report/components/safety-actions';
import { ReputationResults } from '@/features/threat-intelligence/components/reputation-results';
import { ReputationSummary } from '@/features/threat-intelligence/components/reputation-summary';
import { DomainInspection } from '@/features/url-analysis/components/domain-inspection';
import { ImpersonationPanel } from '@/features/url-analysis/components/impersonation-panel';
import { ProtocolInspection } from '@/features/url-analysis/components/protocol-inspection';
import { QueryAnalysis } from '@/features/url-analysis/components/query-analysis';
import { UnicodeAnalysis } from '@/features/url-analysis/components/unicode-analysis';
import { UrlAnatomy } from '@/features/url-analysis/components/url-anatomy';
import { UrlRiskBreakdown } from '@/features/url-analysis/components/url-risk-breakdown';

gsap.registerPlugin(useGSAP);

interface UrlReportProps {
  result: ScanResult;
  onReset: () => void;
}

function downloadSanitizedReport(result: ScanResult) {
  const sanitizedExport = {
    scanId: result.scanId,
    analyzedAt: result.analyzedAt,
    engineVersion: result.engineVersion,
    rulesVersion: result.rulesVersion,
    defangedUrls: result.extractedUrls,
    riskScore: result.riskScore,
    riskLevel: result.riskLevel,
    categories: result.categories,
    scoreContributions: result.scoreContributions,
    contextualModifiers: result.contextualModifiers,
    urlStructuralDetails: result.urlDetails.map((u) => ({
      protocol: u.protocol,
      hostname: u.hostname,
      registrableDomain: u.registrableDomain,
      subdomain: u.subdomain,
      port: u.port,
      path: u.path,
      redactedQueryParams: u.redactedQueryParams,
      warnings: u.warnings,
    })),
    reputation: result.reputation ?? null,
    recommendations: result.recommendations,
    limitations: result.limitations,
  };

  const blob = new Blob([JSON.stringify(sanitizedExport, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cybersentinel-url-report-${result.scanId}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function UrlReport({ result, onReset }: UrlReportProps) {
  const reportRef = useRef<HTMLDivElement>(null);
  const primaryAnalysis = result.urlAnalyses?.[0];
  const riskMeta = getRiskLevelMeta(result.riskLevel);

  useGSAP(
    () => {
      if (!reportRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.cs-url-report-block',
          { opacity: 0, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.25,
            stagger: 0.04,
            ease: 'power2.out',
            clearProps: 'transform',
          },
        );
      });
      return () => mm.revert();
    },
    { scope: reportRef, dependencies: [result.scanId] },
  );

  if (!primaryAnalysis) return null;

  return (
    <div ref={reportRef} className="space-y-3">
      <div className="cs-url-report-block">
        <ReportHeader result={result} onReset={onReset} />
      </div>

      {/* Top Analytical Row: Gauge + Radar */}
      <div className="cs-url-report-block grid grid-cols-1 gap-3 lg:grid-cols-12">
        <section
          aria-label="URL Risk Gauge"
          className="cs-card flex flex-col justify-between p-4 lg:col-span-5"
        >
          <h2 className="cs-card-title mb-2">URL Risk Assessment</h2>
          <RiskGauge
            score={result.riskScore}
            riskLevel={result.riskLevel}
            scanId={`${result.scanId}-${result.riskScore}`}
          />
          <p className="mt-3 rounded-[8px] border border-[#182628] bg-[#081012] p-2.5 text-[11.5px] leading-relaxed text-[#B8C0C1]">
            {riskMeta.summary}
          </p>
        </section>

        <section
          aria-label="URL Risk Radar"
          className="cs-card flex flex-col justify-between p-4 lg:col-span-7"
        >
          <h2 className="cs-card-title mb-1">Signal Profile Radar</h2>
          <RiskRadar scan={result} />
        </section>
      </div>

      {/* Interactive URL Anatomy */}
      <div className="cs-url-report-block">
        <UrlAnatomy analysis={primaryAnalysis} />
      </div>

      {/* Coverage & External Reputation Results */}
      {result.reputation && (
        <div className="cs-url-report-block space-y-3">
          <ReputationSummary reputation={result.reputation} />
          {result.reputation.providers.length > 0 && (
            <ReputationResults results={result.reputation.providers} />
          )}
        </div>
      )}

      {/* Domain & Protocol Inspection */}
      <div className="cs-url-report-block grid grid-cols-1 gap-3 md:grid-cols-2">
        <DomainInspection analysis={primaryAnalysis} />
        <ProtocolInspection analysis={primaryAnalysis} />
      </div>

      {/* Brand Impersonation & Unicode Homograph Analysis */}
      <div className="cs-url-report-block grid grid-cols-1 gap-3 lg:grid-cols-2">
        <ImpersonationPanel analysis={primaryAnalysis} />
        <UnicodeAnalysis analysis={primaryAnalysis} />
      </div>

      {/* Query Analysis & Structural Breakdown */}
      <div className="cs-url-report-block">
        <QueryAnalysis analysis={primaryAnalysis} />
      </div>

      <div className="cs-url-report-block">
        <UrlRiskBreakdown result={result} indicators={primaryAnalysis.indicators} />
      </div>

      {/* Safety Recommendations */}
      <div className="cs-url-report-block">
        <SafetyActions
          recommendations={result.recommendations}
          riskLevel={result.riskLevel}
          categories={result.categories}
        />
      </div>

      {/* Limitations & Report Footer */}
      <div className="cs-url-report-block">
        <LimitationsPanel limitations={result.limitations} />
      </div>

      <footer className="cs-url-report-block cs-card flex flex-wrap items-center justify-between gap-3 p-4 text-[11px] text-[#7D8587]">
        <div className="space-y-0.5">
          <p className="cs-mono-meta text-[#B8C0C1]">
            Engine v{result.engineVersion} · Rules {result.rulesVersion} · Analyzed{' '}
            {new Date(result.analyzedAt).toLocaleString()}
          </p>
          <p>
            Coverage:{' '}
            {result.reputation?.coverageLabel ?? 'Local URL structural & domain analysis completed'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => downloadSanitizedReport(result)}
          className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#1E3B3E] bg-[#0C191B] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] transition-colors hover:border-[#2E585D] hover:bg-[#132728] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export Sanitized JSON</span>
        </button>
      </footer>
    </div>
  );
}
