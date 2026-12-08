'use client';

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { RiskBreakdown } from '@/components/risk/risk-breakdown';
import { RiskGauge } from '@/components/risk/risk-gauge';
import type { ScanResult } from '@/core/detection/types';
import { getRiskLevelMeta } from '@/core/scoring/risk-levels';
import { AttachmentSummary } from '@/features/email-security/components/attachment-summary';
import { AuthenticationPanel } from '@/features/email-security/components/authentication-panel';
import { EmailContentPanel } from '@/features/email-security/components/email-content-panel';
import { EmailHeaderInspector } from '@/features/email-security/components/email-header-inspector';
import { SenderIdentityPanel } from '@/features/email-security/components/sender-identity-panel';
import { CredentialRiskPanel } from '@/features/phishing/components/credential-risk-panel';
import { EmbeddedUrlPanel } from '@/features/phishing/components/embedded-url-panel';
import { ThreatCategoryPanel } from '@/features/phishing/components/threat-category-panel';
import { EvidencePanel } from '@/features/scan-report/components/evidence-panel';
import { LimitationsPanel } from '@/features/scan-report/components/limitations-panel';
import { ReportHeader } from '@/features/scan-report/components/report-header';
import { SafetyActions } from '@/features/scan-report/components/safety-actions';
import { ManipulationRadar } from '@/features/social-engineering/components/manipulation-radar';

gsap.registerPlugin(useGSAP);

export function EmailReport({
  result,
  originalText,
  onReset,
}: {
  result: ScanResult;
  originalText: string;
  onReset: () => void;
}) {
  const reportRef = useRef<HTMLDivElement>(null);
  const riskMeta = getRiskLevelMeta(result.riskLevel);
  const assessment = result.communicationAssessment;

  useGSAP(
    () => {
      if (!reportRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.cs-email-block',
          { opacity: 0, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.26,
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

  return (
    <div ref={reportRef} className="space-y-3">
      <div className="cs-email-block">
        <ReportHeader result={result} onReset={onReset} />
      </div>

      {/* Top Row: Gauge + Radar + Breakdown */}
      <div className="cs-email-block grid grid-cols-1 gap-3 lg:grid-cols-12">
        <section
          aria-label="Email Risk Assessment"
          className="cs-card flex flex-col justify-between p-4 lg:col-span-4"
        >
          <h2 className="cs-card-title mb-2">Email Risk Assessment</h2>
          <RiskGauge score={result.riskScore} riskLevel={result.riskLevel} scanId={result.scanId} />
          <p className="mt-3 rounded-lg border border-[#182628] bg-[#081012] p-2.5 text-[11.5px] leading-relaxed text-[#B8C0C1]">
            {riskMeta.summary}
          </p>
        </section>

        <div className="lg:col-span-4">
          <ManipulationRadar
            indicators={assessment?.manipulationIndicators ?? []}
            overallScore={result.riskScore}
            scanId={result.scanId}
          />
        </div>

        <section
          aria-label="Explainable Score Contributions"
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

      {assessment && (
        <div className="cs-email-block">
          <ThreatCategoryPanel assessment={assessment} />
        </div>
      )}

      {/* Email Header Inspector & Reported Auth */}
      {assessment?.emailAuthentication && (
        <div className="cs-email-block">
          <AuthenticationPanel auth={assessment.emailAuthentication} />
        </div>
      )}

      {assessment?.senderAssessment && (
        <div className="cs-email-block">
          <SenderIdentityPanel sender={assessment.senderAssessment} />
        </div>
      )}

      {assessment && (
        <div className="cs-email-block">
          <EmailHeaderInspector assessment={assessment} />
        </div>
      )}

      {assessment && (
        <div className="cs-email-block">
          <AttachmentSummary attachments={assessment.attachmentIndicators} />
        </div>
      )}

      {originalText.length > 0 && (
        <div className="cs-email-block">
          <EmailContentPanel
            originalText={originalText}
            findings={result.findings}
            scanId={result.scanId}
            convertedFromHtml={Boolean(
              assessment?.parsedEmailSummary?.warnings.some((w) => w.includes('HTML-only')),
            )}
          />
        </div>
      )}

      {assessment && (
        <div className="cs-email-block">
          <CredentialRiskPanel indicators={assessment.sensitiveDataIndicators} />
        </div>
      )}

      <div className="cs-email-block">
        <EmbeddedUrlPanel result={result} />
      </div>

      <div className="cs-email-block grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <EvidencePanel findings={result.findings} />
        </div>
        <div className="lg:col-span-5">
          <SafetyActions
            recommendations={result.recommendations}
            riskLevel={result.riskLevel}
            categories={result.categories}
          />
        </div>
      </div>

      <div className="cs-email-block">
        <LimitationsPanel limitations={result.limitations} />
      </div>
    </div>
  );
}
