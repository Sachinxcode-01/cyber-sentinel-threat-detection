'use client';

import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Download, Eye, RotateCcw } from 'lucide-react';
import type { ApplicationSecurityReport } from '@/core/application/types';
import { RiskBadge } from '@/components/risk/risk-badge';
import { RiskGauge } from '@/components/risk/risk-gauge';
import { EvidencePanel } from '@/features/scan-report/components/evidence-panel';
import { LimitationsPanel } from '@/features/scan-report/components/limitations-panel';
import { ApplicationOverview } from '@/features/application-security/components/application-overview';
import { ApplicationRiskRadar } from '@/features/application-security/components/application-risk-radar';
import { CertificateInspector } from '@/features/application-security/components/certificate-inspector';
import { FileValidationPanel } from '@/features/application-security/components/file-validation-panel';
import { HashInspector } from '@/features/application-security/components/hash-inspector';
import { PackageInspector } from '@/features/application-security/components/package-inspector';
import { PermissionInspector } from '@/features/application-security/components/permission-inspector';
import { ReputationConsent } from '@/features/application-security/components/reputation-consent';
import { ReputationResults } from '@/features/application-security/components/reputation-results';
import { SecurityRecommendations } from '@/features/application-security/components/security-recommendations';
import {
  APPLICATION_REPORT_NOTICE,
  buildSanitizedApplicationReportPayload,
  downloadApplicationJsonReport,
} from '@/lib/export-report';

gsap.registerPlugin(useGSAP);

interface ApplicationReportProps {
  report: ApplicationSecurityReport;
  isCheckingReputation: boolean;
  reputationDeclined: boolean;
  onCheckReputation: (consent: boolean) => void;
  onSkipReputation: () => void;
  onReset: () => void;
}

export function ApplicationReport({
  report,
  isCheckingReputation,
  reputationDeclined,
  onCheckReputation,
  onSkipReputation,
  onReset,
}: ApplicationReportProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useGSAP(
    () => {
      if (!rootRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.cs-app-report-block',
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.28,
            stagger: 0.04,
            ease: 'power2.out',
            clearProps: 'transform',
          },
        );
      });
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [report.scanId] },
  );

  const canQueryHash = Boolean(report.submittedSha256);
  const showConsentPrompt =
    canQueryHash && !report.reputation && !reputationDeclined;

  return (
    <div ref={rootRef} className="space-y-3">
      {/* Top Report Header + Gauge */}
      <section className="cs-app-report-block cs-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#142325] pb-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <RiskBadge level={report.riskLevel} showRange />
              <span className="cs-mono-meta text-[11px] text-[#9A9E9F]">
                Engine {report.engineVersion} · Rules {report.rulesVersion}
              </span>
            </div>
            <p className="text-[11px] text-[#8A9496]">{APPLICATION_REPORT_NOTICE}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen((v) => !v)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#1B2D30] bg-[#0A1517] px-3 py-1.5 text-[11.5px] font-medium text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB]"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{previewOpen ? 'Hide Export Preview' : 'Preview Report'}</span>
            </button>

            <button
              type="button"
              onClick={() => downloadApplicationJsonReport(report)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#102325] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] hover:bg-[#173235]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export Sanitized JSON</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-1.5 text-[11.5px] font-medium text-[#9A9E9F] hover:border-[#2A4246] hover:text-[#FBFBFB]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Assessment</span>
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 items-center gap-4 md:grid-cols-12">
          <div className="flex justify-center md:col-span-4">
            <RiskGauge
              score={report.riskScore}
              riskLevel={report.riskLevel}
              scanId={report.scanId}
            />
          </div>

          <div className="space-y-2 md:col-span-8">
            <h2 className="cs-card-title">Assessment Summary</h2>
            {report.explanations.length > 0 ? (
              <ul className="space-y-1.5 text-[12px] text-[#D2DADB]">
                {report.explanations.map((exp) => (
                  <li key={exp} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#37E5DB]" />
                    <span>{exp}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12px] text-[#9A9E9F]">
                No heuristic warning indicators matched the provided application inputs. Remember
                that static screening cannot guarantee an application is free of risk.
              </p>
            )}

            {report.submittedUrlDefanged && (
              <p className="cs-mono-meta rounded border border-[#182729] bg-[#070E10] px-2.5 py-1.5 text-[11px] text-[#9AC8C9]">
                Defanged URL: {report.submittedUrlDefanged}
              </p>
            )}
          </div>
        </div>
      </section>

      {previewOpen && (
        <section aria-label="Sanitized export preview" className="cs-card p-4">
          <h3 className="cs-card-title mb-2">Sanitized Report Export Preview</h3>
          <pre className="cs-mono-meta max-h-64 overflow-auto rounded-lg border border-[#162527] bg-[#060C0E] p-3 text-[10.5px] text-[#9AC8C9]">
            {JSON.stringify(buildSanitizedApplicationReportPayload(report), null, 2)}
          </pre>
        </section>
      )}

      {/* Center + Right Split */}
      <div className="cs-app-report-block grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-7">
          <ApplicationOverview report={report} />

          {report.apkMetadata && <FileValidationPanel archive={report.apkMetadata.archive} />}

          {(report.apkMetadata || report.identityAssessment) && (
            <PackageInspector
              apkMetadata={report.apkMetadata}
              identity={report.identityAssessment}
            />
          )}

          {report.submittedSha256 && <HashInspector sha256={report.submittedSha256} />}

          {showConsentPrompt && report.submittedSha256 && (
            <ReputationConsent
              sha256={report.submittedSha256}
              isChecking={isCheckingReputation}
              onApproveAndCheck={onCheckReputation}
              onSkip={onSkipReputation}
            />
          )}

          {report.reputation && <ReputationResults result={report.reputation} />}
        </div>

        <aside className="space-y-3 xl:col-span-5">
          <section aria-label="Application risk radar" className="cs-card p-3.5">
            <h3 className="cs-card-title mb-1">Application Risk Radar</h3>
            <ApplicationRiskRadar
              overallScore={report.riskScore}
              dimensions={report.radarDimensions}
              scanId={report.scanId}
            />
          </section>

          <CertificateInspector summary={report.apkMetadata?.certificates ?? null} />

          <SecurityRecommendations recommendations={report.recommendations} />
        </aside>
      </div>

      {/* Bottom Analytical Section */}
      {report.permissionAnalysis && (
        <div className="cs-app-report-block">
          <PermissionInspector
            analysis={report.permissionAnalysis}
            scanId={report.scanId}
          />
        </div>
      )}

      <div className="cs-app-report-block">
        <EvidencePanel findings={report.findings} />
      </div>

      <div className="cs-app-report-block">
        <LimitationsPanel limitations={report.limitations} />
      </div>
    </div>
  );
}
