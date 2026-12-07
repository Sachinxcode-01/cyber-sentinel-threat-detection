'use client';

import Link from 'next/link';
import { RiskBadge } from '@/components/risk/risk-badge';
import { DetectionSequenceChart } from '@/components/charts/DetectionSequenceChart';
import { RiskAssessmentRadar } from '@/components/charts/RiskAssessmentRadar';
import { ScamActivityChart } from '@/components/charts/ScamActivityChart';
import { ThreatDetectionTrendChart } from '@/components/charts/ThreatDetectionTrendChart';
import { DashboardCardHeader } from '@/components/dashboard/DashboardCardHeader';
import { DetectionEnginePanel } from '@/components/dashboard/DetectionEnginePanel';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { CyberGlobe } from '@/components/globe/CyberGlobe';
import { ParticleFieldBackdrop } from '@/components/globe/ParticleFieldBackdrop';
import { ThreatScannerBar } from '@/components/scanner/ThreatScannerBar';
import { useDashboardData } from '@/providers/DashboardDataProvider';

export function OperationsCenterDashboard() {
  const dataset = useDashboardData();

  return (
    <div className="relative mx-auto w-full max-w-[1600px] px-3 pt-2 pb-5 md:px-5 lg:px-6">
      {/* Animated star-dust / particle sky & petroleum nebula matching reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[560px] overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_64%_at_44%_42%,rgba(20,92,102,0.28)_0%,rgba(10,42,50,0.14)_48%,rgba(2,6,7,0)_78%)]" />
        <ParticleFieldBackdrop />
      </div>

      {/* Macro 2-Column Operations Layout matching 1440x929 Reference */}
      <div className="relative z-10 flex flex-col gap-3 lg:flex-row lg:items-stretch">
        {/* Left + Center Main Operations Workspace (~78%) */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          {/* Upper Stage: Heading + Central 3D Globe + Floating Timeline + Scanner Bar */}
          <div className="relative flex min-h-107.5 flex-col justify-between overflow-hidden rounded-xl lg:min-h-125">
            {/* Top-left heading floating cleanly over globe stage */}
            <div className="relative z-10 max-w-135 pt-2">
              <h1 className="cs-title-page">Cyber Security Operations Center</h1>
              <p className="cs-subtitle-page mt-1">
                Intelligent threat assessment for phishing, digital arrest scams, deceptive links
                and malicious applications.
              </p>
            </div>

            {/* Interactive 3D Globe: full sphere positioned cleanly above the scanner bar */}
            <div className="relative my-1 h-80 w-full sm:h-90 lg:pointer-events-auto lg:absolute lg:top-0 lg:right-0 lg:bottom-20 lg:left-14 lg:my-0 lg:h-auto lg:w-auto">
              <CyberGlobe arcs={dataset.globeArcs} isIllustrative={dataset.isIllustrative} />
            </div>

            {/* Bottom Stage Overlay: Floating Scam Detection Activity (left) + Scanner Input (center) */}
            <div className="relative z-10 mt-auto flex flex-col gap-3 pt-2 lg:flex-row lg:items-end">
              {/* Scanner prioritized above secondary cards on narrow mobile viewports */}
              <div className="order-1 min-w-0 flex-1 lg:order-2">
                <ThreatScannerBar mode="unified" compact />
              </div>

              <section
                aria-label="Scam Detection Activity"
                className="cs-card order-2 w-full shrink-0 p-3.5 lg:order-1 lg:w-63.5 xl:w-66"
              >
                <DashboardCardHeader
                  title="Scam Detection Activity"
                  href="/analytics"
                  hrefLabel="View Analytics"
                  badgeText={dataset.isIllustrative ? 'Sample' : undefined}
                  className="mb-2.5"
                />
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
            </div>
          </div>

          {/* Lower Row: 2x2 Metric Grid (left) + Detection Sequence Timeline (center) */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="grid grid-cols-2 gap-2.5 md:col-span-6 lg:col-span-5">
              {dataset.metrics.map((metric) => (
                <MetricCard key={metric.id} metric={metric} />
              ))}
            </div>

            <section
              aria-label="Detection Sequence"
              className="cs-card flex flex-col justify-between p-3.5 md:col-span-6 lg:col-span-7"
            >
              <DashboardCardHeader
                title="Detection Sequence"
                href="/history"
                hrefLabel="View Scan History"
                badgeText={dataset.isIllustrative ? 'Sample' : undefined}
                className="mb-2"
              />
              <DetectionSequenceChart
                alertsValue={dataset.detectionSequence.alertsValue}
                alertsLabel={dataset.detectionSequence.alertsLabel}
                resolvedValue={dataset.detectionSequence.resolvedValue}
                resolvedLabel={dataset.detectionSequence.resolvedLabel}
                windowLabel={dataset.detectionSequence.windowLabel}
                points={dataset.detectionSequence.points}
                isIllustrative={dataset.isIllustrative}
              />
            </section>
          </div>
        </div>

        {/* Right Analytics Column (~22% width, matching reference 3-card stack) */}
        <aside
          aria-label="Threat Analytics Summary"
          className="flex w-full shrink-0 flex-col gap-3 lg:w-72 xl:w-76.5"
        >
          {/* Top Right: Latest Risk Assessment Radar */}
          <section aria-label="Latest Risk Assessment" className="cs-card p-3.5">
            <DashboardCardHeader
              title="Latest Risk Assessment"
              href="/scan"
              hrefLabel="Open Unified Scanner"
              badgeText={dataset.isIllustrative ? 'Sample' : undefined}
              className="mb-1"
            />
            <RiskAssessmentRadar
              overallScore={dataset.riskRadar.overallScore}
              subtitle={dataset.riskRadar.subtitle}
              dimensions={dataset.riskRadar.dimensions}
              isIllustrative={dataset.isIllustrative}
            />
          </section>

          {/* Middle Right: Threat Detection Trend */}
          <section aria-label="Threat Detection Trend" className="cs-card p-3.5">
            <DashboardCardHeader
              title="Threat Detection Trend"
              href="/analytics"
              hrefLabel="View Full Threat Trend"
              badgeText={dataset.isIllustrative ? 'Sample' : undefined}
              className="mb-1.5"
            />
            <ThreatDetectionTrendChart
              totalLabel={dataset.detectionTrend.totalLabel}
              unitLabel={dataset.detectionTrend.unitLabel}
              bars={dataset.detectionTrend.bars}
              isIllustrative={dataset.isIllustrative}
            />
          </section>

          {/* Bottom Right: Scam Detection Engine + Analysis Coverage */}
          <DetectionEnginePanel
            data={dataset.detectionEngine}
            isIllustrative={dataset.isIllustrative}
          />
        </aside>
      </div>

      {/* Live Session Recent Indicators Strip (renders below fold when session scans exist) */}
      {!dataset.isIllustrative && dataset.recentIndicators.length > 0 && (
        <section
          aria-label="Recent Detected Indicators"
          className="cs-card mt-3 p-3.5"
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="cs-card-title">Recent Session Indicators</h2>
              <span className="rounded border border-[#193335] bg-[#0D1E20] px-1.5 py-0.5 text-[9.5px] text-[#19C0BA]">
                In-memory · resets on refresh
              </span>
            </div>
            <Link
              href="/history"
              className="text-[11px] font-medium text-[#19C0BA] hover:text-[#37E5DB]"
            >
              View Session History ({dataset.sessionCount})
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-4">
            {dataset.recentIndicators.slice(0, 4).map((ind) => (
              <div
                key={ind.id}
                className="flex flex-col justify-between rounded-[8px] border border-[#182628] bg-[#081012] p-2.5 text-[11px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <RiskBadge level={ind.severity} />
                  <span className="text-[10px] uppercase text-[#7D8587]">{ind.category}</span>
                </div>
                <p className="mt-1.5 font-medium text-[#E6EBEB]">{ind.title}</p>
                <p className="cs-mono-meta mt-1 truncate text-[10px] text-[#7D8587]">
                  {ind.evidence}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
