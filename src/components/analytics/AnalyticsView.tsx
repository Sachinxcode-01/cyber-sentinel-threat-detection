'use client';

import Link from 'next/link';
import { ScamActivityChart } from '@/components/charts/ScamActivityChart';
import { ThreatDetectionTrendChart } from '@/components/charts/ThreatDetectionTrendChart';
import { PageHeader } from '@/components/ui/page-header';
import { useDashboardData } from '@/providers/DashboardDataProvider';

export function AnalyticsView() {
  const dataset = useDashboardData();
  const categories = Object.entries(dataset.categoryCounts).filter(([, count]) => count > 0);
  const totalCategorized = categories.reduce((sum, [, count]) => sum + count, 0);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6 md:px-6">
      <PageHeader
        eyebrow={dataset.isIllustrative ? 'Sample Data (Demo)' : 'Live Session Telemetry'}
        title="Threat Analytics"
        description="Session breakdown of completed scans, risk activity, and indicator categories."
      />
      <div className="cs-stagger space-y-3">
        <div className="cs-stagger grid grid-cols-1 gap-3 md:grid-cols-2">
          <section aria-label="Scam Detection Activity" className="cs-card p-4">
            <h2 className="cs-card-title mb-2.5">Scam Detection Activity</h2>
            <ScamActivityChart
              histogram={dataset.scamActivity.histogram}
              rangeStart={dataset.scamActivity.rangeStart}
              rangeEnd={dataset.scamActivity.rangeEnd}
              waveMin={dataset.scamActivity.waveMin}
              waveMid={dataset.scamActivity.waveMid}
              waveMax={dataset.scamActivity.waveMax}
              isIllustrative={dataset.isIllustrative}
            />
          </section>
          <section aria-label="Threat Detection Trend" className="cs-card p-4">
            <h2 className="cs-card-title mb-2.5">Threat Detection Trend</h2>
            <ThreatDetectionTrendChart
              totalLabel={dataset.detectionTrend.totalLabel}
              unitLabel={dataset.detectionTrend.unitLabel}
              bars={dataset.detectionTrend.bars}
              isIllustrative={dataset.isIllustrative}
            />
          </section>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {dataset.metrics.map((m) => (
            <section key={m.id} className="cs-card p-4">
              <p className="text-[11px] text-[#9A9E9F]">{m.title}</p>
              <p className="cs-metric-value mt-2 text-[22px]">{m.value}</p>
              <p className="mt-1 text-[10.5px] text-[#7D8587]">{m.meta}</p>
            </section>
          ))}
        </div>

        <section className="cs-card p-5">
          <h2 className="cs-card-title mb-3">
            Communication Channel &amp; Phishing Indicator Breakdown
          </h2>
          {dataset.isIllustrative ? (
            <p className="text-[12px] text-[#9A9E9F]">
              Switch to Live Session mode and run scans in Email, SMS, WhatsApp, or Phishing
              workspaces to populate genuine session counts.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {[
                { label: 'Phishing Scans', value: dataset.communicationStats.phishingAssessments },
                { label: 'Email Scans', value: dataset.communicationStats.emailAssessments },
                { label: 'SMS Scans', value: dataset.communicationStats.smsAssessments },
                { label: 'Messaging Scans', value: dataset.communicationStats.messagingAssessments },
                {
                  label: 'High-Risk Comm.',
                  value: dataset.communicationStats.highRiskCommunications,
                },
                { label: 'Critical Findings', value: dataset.communicationStats.criticalFindings },
                {
                  label: 'Credential Cues',
                  value: dataset.communicationStats.credentialIndicators,
                },
                {
                  label: 'Impersonation Cues',
                  value: dataset.communicationStats.impersonationIndicators,
                },
                {
                  label: 'Financial Cues',
                  value: dataset.communicationStats.financialFraudIndicators,
                },
                {
                  label: 'Social Eng. Cues',
                  value: dataset.communicationStats.socialEngineeringIndicators,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-[#182628] bg-[#081012] p-3"
                >
                  <p className="text-[10.5px] text-[#8A9496]">{stat.label}</p>
                  <p className="cs-metric-value mt-1 text-[18px]">{stat.value}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="cs-card p-5">
          <h2 className="cs-card-title mb-3">Application Security Assessment Breakdown</h2>
          {dataset.isIllustrative ? (
            <p className="text-[12px] text-[#9A9E9F]">
              Switch to Live Session mode and run assessments in the Application Security Inspector
              (/scan/application) to populate genuine session application counts.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {[
                { label: 'App Assessments', value: dataset.applicationStats.applicationAssessments },
                { label: 'APK Inspections', value: dataset.applicationStats.apkMetadataInspections },
                { label: 'Permission Checks', value: dataset.applicationStats.permissionAssessments },
                { label: 'Hash Rep. Checks', value: dataset.applicationStats.fileReputationChecks },
                { label: 'High-Risk Apps', value: dataset.applicationStats.highRiskAppAssessments },
                { label: 'Critical Apps', value: dataset.applicationStats.criticalRiskAppAssessments },
                { label: 'Perm. Combo Cues', value: dataset.applicationStats.detectedPermissionIndicators },
                { label: 'Identity Concerns', value: dataset.applicationStats.applicationIdentityConcerns },
                { label: 'Incomplete Checks', value: dataset.applicationStats.incompleteInspections },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-[#182628] bg-[#081012] p-3"
                >
                  <p className="text-[10.5px] text-[#8A9496]">{stat.label}</p>
                  <p className="cs-metric-value mt-1 text-[18px]">{stat.value}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="cs-card p-5">
          <h2 className="cs-card-title mb-3">Threat Category Distribution</h2>
          {categories.length === 0 ? (
            <p className="text-[12.5px] text-[#9A9E9F]">
              No completed scans in this session yet.{' '}
              <Link href="/scan" className="text-[#19C0BA] hover:underline">
                Run a threat scan
              </Link>{' '}
              to populate genuine session analytics.
            </p>
          ) : (
            <div className="space-y-2.5">
              {categories.map(([cat, count]) => {
                const pct = totalCategorized > 0 ? Math.round((count / totalCategorized) * 100) : 0;
                return (
                  <div
                    key={cat}
                    className="space-y-1.5 rounded-lg border border-[#182628] bg-[#081012] px-3 py-2 text-[12px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="uppercase tracking-wide text-[#E6EBEB]">{cat}</span>
                      <span className="cs-mono-meta font-medium text-[#37E5DB]">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#111E20]">
                      <div
                        className="h-full rounded-full bg-[#19C0BA]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
