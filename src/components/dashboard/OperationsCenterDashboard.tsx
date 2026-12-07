'use client';

import { DetectionSequenceChart } from '@/components/charts/DetectionSequenceChart';
import { RiskAssessmentRadar } from '@/components/charts/RiskAssessmentRadar';
import { ScamActivityChart } from '@/components/charts/ScamActivityChart';
import { ThreatDetectionTrendChart } from '@/components/charts/ThreatDetectionTrendChart';
import { DashboardCardHeader } from '@/components/dashboard/DashboardCardHeader';
import { DetectionEnginePanel } from '@/components/dashboard/DetectionEnginePanel';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { CyberGlobe } from '@/components/globe/CyberGlobe';
import { ThreatScannerBar } from '@/components/scanner/ThreatScannerBar';
import { useDashboardData } from '@/providers/DashboardDataProvider';

export function OperationsCenterDashboard() {
  const dataset = useDashboardData();

  return (
    <div className="relative mx-auto w-full max-w-[1600px] px-3 pt-2 pb-5 md:px-5 lg:px-6">
      {/* Subtle atmospheric star-dust backdrop matching reference upper sky */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-35"
        style={{
          backgroundImage:
            'radial-gradient(rgba(180,235,235,0.28) 1px, transparent 1px), radial-gradient(rgba(25,192,186,0.16) 1px, transparent 1px)',
          backgroundSize: '84px 84px, 130px 130px',
          backgroundPosition: '12px 18px, 48px 64px',
        }}
      />

      {/* Macro 2-Column Operations Layout matching 1440x929 Reference */}
      <div className="relative z-10 flex flex-col gap-3 lg:flex-row lg:items-stretch">
        {/* Left + Center Main Operations Workspace (~78%) */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          {/* Upper Stage: Heading + Central 3D Globe + Floating Timeline + Scanner Bar */}
          <div className="relative flex min-h-107.5 flex-col justify-between overflow-hidden rounded-xl lg:min-h-122">
            {/* Top-left heading floating cleanly over globe stage */}
            <div className="relative z-10 max-w-135 pt-2">
              <h1 className="cs-title-page">Cyber Security Operations Center</h1>
              <p className="cs-subtitle-page mt-1">
                Intelligent threat assessment for phishing, digital arrest scams, deceptive links
                and malicious applications.
              </p>
            </div>

            {/* Interactive 3D Globe: centered backdrop on desktop, stacked stage on mobile */}
            <div className="relative my-2 h-72.5 w-full sm:h-82.5 lg:pointer-events-auto lg:absolute lg:inset-0 lg:my-0 lg:h-full">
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
            />
          </section>

          {/* Bottom Right: Scam Detection Engine + Analysis Coverage */}
          <DetectionEnginePanel
            data={dataset.detectionEngine}
            isIllustrative={dataset.isIllustrative}
          />
        </aside>
      </div>
    </div>
  );
}
