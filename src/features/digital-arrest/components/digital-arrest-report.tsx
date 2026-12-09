'use client';

import Link from 'next/link';
import { AlertTriangle, PhoneCall, ShieldAlert } from 'lucide-react';
import { RiskBreakdown } from '@/components/risk/risk-breakdown';
import { RiskGauge } from '@/components/risk/risk-gauge';
import type { DigitalArrestAssessmentResult } from '@/core/digital-arrest/types';
import { getRiskLevelMeta } from '@/core/scoring/risk-levels';
import { AuthorityInspection } from '@/features/digital-arrest/components/authority-inspection';
import { FinancialRiskPanel } from '@/features/digital-arrest/components/financial-risk-panel';
import { IncidentTimeline } from '@/features/digital-arrest/components/incident-timeline';
import { MessageInspector } from '@/features/phishing/components/message-inspector';
import { EvidencePanel } from '@/features/scan-report/components/evidence-panel';
import { LimitationsPanel } from '@/features/scan-report/components/limitations-panel';
import { ReportHeader } from '@/features/scan-report/components/report-header';
import { SafetyActions } from '@/features/scan-report/components/safety-actions';
import { ManipulationBreakdown } from '@/features/social-engineering/components/manipulation-breakdown';
import { ManipulationRadar } from '@/features/social-engineering/components/manipulation-radar';

interface DigitalArrestReportProps {
  assessment: DigitalArrestAssessmentResult;
  originalText: string;
  onReset: () => void;
}

export function DigitalArrestReport({
  assessment,
  originalText,
  onReset,
}: DigitalArrestReportProps) {
  const { scanResult, authorityInspection, questionnaireEvaluation, emergencyDecision, timeline } =
    assessment;
  const riskMeta = getRiskLevelMeta(scanResult.riskLevel);
  const commAssessment = scanResult.communicationAssessment;

  const situationQuery =
    emergencyDecision.activeSituations.length > 0
      ? `?situation=${encodeURIComponent(emergencyDecision.activeSituations.join(','))}`
      : '';
  const emergencyHref = `/emergency${situationQuery}`;

  return (
    <div className="space-y-3">
      {/* Immediate Emergency Banner (no animation delay when emergency policy triggers) */}
      {emergencyDecision.triggerEmergency && (
        <section
          aria-label="Immediate Emergency Containment Banner"
          className="cs-card border-[#4A1C20] bg-[#190B0D] p-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-2xl">
              <div className="mb-1 flex items-center gap-2 text-[#FCA5A5]">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="cs-mono-meta text-[10.5px] uppercase tracking-wider">
                  Emergency Policy Active · {emergencyDecision.severity.replace('-', ' ')}
                </span>
              </div>
              <h2 className="text-[14px] font-semibold text-[#FBFBFB]">
                {emergencyDecision.headline}
              </h2>
              <p className="mt-1 text-[12px] text-[#D8C5C6]">{emergencyDecision.summary}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="tel:1930"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/60 bg-[#3B1518] px-3 py-1.5 text-[12px] font-semibold text-[#FEE2E2] hover:bg-[#4D1B1F]"
              >
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Call 1930</span>
              </a>
              <Link
                href={emergencyHref}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#19C0BA]/50 bg-[#0D1E20] px-3 py-1.5 text-[12px] font-medium text-[#37E5DB] hover:bg-[#132C2F]"
              >
                <span>Open Emergency Action Plan →</span>
              </Link>
            </div>
          </div>
        </section>
      )}

      <ReportHeader result={scanResult} onReset={onReset} />

      {/* Questionnaire Uncertainty Notices if any answers were marked Unknown */}
      {questionnaireEvaluation && questionnaireEvaluation.uncertaintyNotices.length > 0 && (
        <section
          aria-label="Questionnaire Uncertainty Guidance"
          className="cs-card border-[#3F3412] bg-[#171307] p-4"
        >
          <div className="mb-1.5 flex items-center gap-2 text-[#FDE047]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h2 className="text-[12.5px] font-medium">
              Precautionary Guidance for Unknown Questionnaire Responses (
              {questionnaireEvaluation.completenessLabel})
            </h2>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-[11.5px] text-[#E5D39A]">
            {questionnaireEvaluation.uncertaintyNotices.map((notice) => (
              <li key={notice}>{notice}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Risk Gauge + Manipulation Radar + Explainable Breakdown */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <section
          aria-label="Digital Arrest Risk Assessment"
          className="cs-card flex flex-col justify-between p-4 lg:col-span-4"
        >
          <h2 className="cs-card-title mb-2">Digital Arrest Risk Score</h2>
          <RiskGauge
            score={scanResult.riskScore}
            riskLevel={scanResult.riskLevel}
            scanId={scanResult.scanId}
          />
          <p className="mt-3 rounded-lg border border-[#182628] bg-[#081012] p-2.5 text-[11.5px] leading-relaxed text-[#B8C0C1]">
            {riskMeta.summary}
          </p>
        </section>

        <div className="lg:col-span-4">
          <ManipulationRadar
            indicators={commAssessment?.manipulationIndicators ?? []}
            overallScore={scanResult.riskScore}
            scanId={scanResult.scanId}
          />
        </div>

        <section
          aria-label="Explainable Score Contributions"
          className="cs-card flex flex-col justify-between p-4 lg:col-span-4"
        >
          <h2 className="cs-card-title mb-2.5">Explainable Score Contributions</h2>
          <RiskBreakdown
            contributions={scanResult.scoreContributions}
            modifiers={scanResult.contextualModifiers}
            totalScore={scanResult.riskScore}
          />
        </section>
      </div>

      {/* Incident Escalation Timeline */}
      <IncidentTimeline stages={timeline} turns={assessment.transcriptTurns} />

      {/* Evidence Highlighting */}
      {originalText.length > 0 && (
        <MessageInspector
          originalText={originalText}
          findings={scanResult.findings}
          scanId={scanResult.scanId}
        />
      )}

      {/* Authority Impersonation + Financial Coercion */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <AuthorityInspection inspection={authorityInspection} />
        <FinancialRiskPanel findings={scanResult.findings} iocs={scanResult.extractedIocs} />
      </div>

      {/* Manipulation Tactics Breakdown */}
      {commAssessment && (
        <ManipulationBreakdown indicators={commAssessment.manipulationIndicators} />
      )}

      {/* Evidence Panel + Safety Actions */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <EvidencePanel findings={scanResult.findings} />
        </div>
        <div className="lg:col-span-5">
          <SafetyActions
            recommendations={scanResult.recommendations}
            riskLevel={scanResult.riskLevel}
            categories={scanResult.categories}
            emergencyHref={emergencyHref}
          />
        </div>
      </div>

      <LimitationsPanel limitations={scanResult.limitations} />
    </div>
  );
}
