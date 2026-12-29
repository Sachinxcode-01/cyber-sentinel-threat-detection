'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Download, FileText, PhoneCall, ScanSearch, Sparkles } from 'lucide-react';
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
import { LiveTelemetryFeed } from '@/components/telemetry/LiveTelemetryFeed';
import { downloadJsonReport, downloadPdfReport } from '@/lib/export-report';
import { useDashboardData } from '@/providers/DashboardDataProvider';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function OperationsCenterDashboard() {
  const dataset = useDashboardData();
  const setDataMode = useWorkspaceStore((s) => s.setDataMode);
  const setTimeRange = useWorkspaceStore((s) => s.setTimeRange);
  const scans = useSessionScanStore((s) => s.scans);
  const latestScanId = useSessionScanStore((s) => s.latestScanId);
  const activeScan =
    scans.find((s) => s.result.scanId === latestScanId)?.result ?? scans[0]?.result ?? null;

  const [telemetryMeta, setTelemetryMeta] = useState<{
    status: 'live' | 'curated-fallback';
    count: number;
  }>({ status: 'curated-fallback', count: 6 });

  const handleTelemetryLoaded = useCallback(
    (status: 'live' | 'curated-fallback', count: number) => {
      setTelemetryMeta({ status, count });
    },
    [],
  );

  const vectorRows = activeScan?.vectorScores
    ? [
      { label: 'Phishing', score: activeScan.vectorScores.phishing },
      { label: 'URL Deception', score: activeScan.vectorScores.urlDeception },
      { label: 'Authority Coercion', score: activeScan.vectorScores.authorityCoercion },
      { label: 'Malicious App', score: activeScan.vectorScores.maliciousApp },
      { label: 'Social Engineering', score: activeScan.vectorScores.socialEngineering },
    ]
    : null;

  return (
    <div className="relative mx-auto w-full max-w-[1600px] px-3 pt-2 pb-5 md:px-5 lg:px-6">
      {/* Animated star-dust / particle sky & petroleum nebula matching reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-160 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_64%_at_44%_42%,rgba(20,92,102,0.28)_0%,rgba(10,42,50,0.14)_48%,rgba(2,6,7,0)_78%)]" />
        <ParticleFieldBackdrop />
      </div>

      {/* Macro 2-Column Operations Layout matching 1440x929 Reference */}
      <div className="relative z-10 flex flex-col gap-3 lg:flex-row lg:items-stretch">
        {/* Left + Center Main Operations Workspace (~78%) */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          {/* Upper Stage: Heading + Activity (left) | Full Unclipped 3D Globe (right) | Full-Width Scanner (bottom) */}
          <div className="relative grid grid-cols-1 gap-3 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)] 2xl:grid-cols-[380px_minmax(0,1fr)]">
            {/* Top-left heading + Above-the-fold CTA */}
            <div className="relative z-10 order-1 pt-1 lg:col-start-1 lg:row-start-1">
              <h1 className="cs-title-page cs-text-rise">Cyber Security Operations Center</h1>
              <div
                aria-hidden="true"
                className="cs-rule-draw mt-2 h-px w-12 bg-linear-to-r from-[#19C0BA] to-transparent"
              />
              <p className="cs-subtitle-page cs-subtitle-rise mt-2">
                Intelligent threat assessment for phishing, digital arrest scams, deceptive links
                and malicious applications.
              </p>

              <div className="cs-stagger mt-3 flex flex-wrap items-center gap-2">
                <Link
                  href="/scan"
                  className="cs-interactive-btn inline-flex items-center gap-1.5 rounded-lg bg-[#19C0BA] px-3.5 py-1.5 text-[12px] font-medium text-[#020607] hover:bg-[#37E5DB] hover:shadow-[0_4px_16px_rgba(25,192,186,0.28)] focus-visible:ring-2 focus-visible:ring-[#37E5DB] focus-visible:outline-none"
                >
                  <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Scan Threat Now</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
                <Link
                  href="/emergency"
                  className="cs-interactive-btn inline-flex items-center gap-1.5 rounded-lg border border-[#3A2224] bg-[#170D0F]/90 px-3 py-1.5 text-[12px] font-medium text-[#FCA5A5] hover:border-[#5B2B30] hover:bg-[#241316] focus-visible:ring-2 focus-visible:ring-[#EF4444] focus-visible:outline-none"
                >
                  <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Emergency Help (1930)</span>
                </Link>
              </div>
            </div>

            {/* Interactive 3D Globe: full sphere cleanly framed above the scanner bar */}
            <div className="cs-reveal-up relative z-10 order-2 aspect-square max-h-96 w-full min-w-0 sm:aspect-auto sm:h-88 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-80 lg:max-h-none lg:self-center xl:h-107.5 2xl:h-117.5">
              <CyberGlobe
                arcs={dataset.globeArcs}
                isIllustrative={dataset.isIllustrative}
                liveFeedCount={telemetryMeta.count}
                feedStatus={telemetryMeta.status}
                cameraZ={4.25}
                minZoomDistance={3.2}
                maxZoomDistance={5.2}
              />
            </div>

            {/* Scanner Bar positioned cleanly at the bottom spanning full width (prioritized above activity card on mobile) */}
            <div className="cs-reveal-up relative z-10 order-3 w-full min-w-0 rounded-xl border border-[#1B3B3E]/90 bg-[#050B0D]/85 p-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)] lg:order-4 lg:col-span-2 lg:row-start-3">
              <ThreatScannerBar mode="unified" compact />
            </div>

            {/* Scam Detection Activity anchored cleanly bottom-left on desktop */}
            <section
              aria-label="Scam Detection Activity"
              className="cs-card cs-interactive-card order-4 w-full p-3.5 lg:order-3 lg:col-start-1 lg:row-start-2 lg:self-end"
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

          {/* Lower Row: 2x2 Metric Grid (left) + Detection Sequence Timeline (center) */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="cs-stagger grid grid-cols-2 gap-2.5 md:col-span-6 lg:col-span-5">
              {dataset.metrics.map((metric) => (
                <MetricCard key={metric.id} metric={metric} />
              ))}
            </div>

            <section
              aria-label="Detection Sequence"
              className="cs-card cs-interactive-card flex flex-col justify-between p-3.5 md:col-span-6 lg:col-span-7"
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
                onSelectWindow={setTimeRange}
              />
            </section>
          </div>
        </div>

        {/* Right Analytics Column (~22% width, matching reference 3-card stack) */}
        <aside
          aria-label="Threat Analytics Summary"
          className="cs-stagger flex w-full shrink-0 flex-col gap-3 lg:w-72 xl:w-76.5"
        >
          {/* Top Right: Latest Risk Assessment Radar (Secondary priority highlight) */}
          <section
            aria-label="Latest Risk Assessment"
            className="cs-card cs-interactive-card border-[#1C383B]! p-3.5"
          >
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

            {!dataset.isIllustrative && dataset.sessionCount === 0 && (
              <div className="mt-2.5 flex flex-col gap-2 rounded-lg border border-[#18282A] bg-[#081012] p-2.5 text-[11px]">
                <p className="leading-relaxed text-[#9A9E9F]">
                  No scans in this window yet. Paste a suspicious link/message below or preview
                  illustrative telemetry.
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDataMode('sample')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[5px] border border-[#1E3B3E] bg-[#0F2123] px-2.5 py-1.5 text-[10.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#173235] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
                  >
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>View Sample Demo</span>
                  </button>
                </div>
              </div>
            )}

            {!dataset.isIllustrative && activeScan && (
              <div className="mt-2.5 space-y-2.5 border-t border-[#142325] pt-2.5">
                {vectorRows && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="font-medium text-[#DDE3E4]">Threat Vector Confidence</span>
                      <span className="cs-mono-meta text-[#37E5DB] uppercase">
                        {activeScan.inputType}
                      </span>
                    </div>
                    {vectorRows.map((row) => (
                      <div key={row.label} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-[#9A9E9F]">{row.label}</span>
                          <span className="cs-mono-meta text-[#E6EBEB]">{row.score}%</span>
                        </div>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-[#111E20]">
                          <div
                            className="h-full rounded-full bg-[#2CE0D6] transition-all duration-300"
                            style={{ width: `${row.score}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeScan.explanations && activeScan.explanations.length > 0 && (
                  <div className="rounded-md border border-[#182628] bg-[#081012] p-2">
                    <p className="mb-1 text-[10px] font-medium tracking-wide text-[#7D8587] uppercase">
                      Why Flagged
                    </p>
                    <ul className="space-y-1 text-[10.5px] leading-snug text-[#D2DADB]">
                      {activeScan.explanations.slice(0, 3).map((reason) => (
                        <li key={reason} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#2CE0D6]" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeScan.extractedIocs && (
                  <div className="flex flex-wrap gap-1">
                    {activeScan.extractedIocs.upiIds.slice(0, 2).map((upi) => (
                      <span
                        key={upi}
                        className="cs-mono-meta rounded border border-[#3F2A14] bg-[#1F150A] px-1.5 py-0.5 text-[9.5px] text-[#FBBF24]"
                      >
                        UPI: {upi}
                      </span>
                    ))}
                    {activeScan.extractedIocs.claimedAgencies.slice(0, 2).map((ag) => (
                      <span
                        key={ag}
                        className="rounded border border-[#3D1C22] bg-[#1F0E12] px-1.5 py-0.5 text-[9.5px] text-[#FDA4AF]"
                      >
                        Agency: {ag}
                      </span>
                    ))}
                    {activeScan.extractedIocs.apkPermissions.slice(0, 2).map((perm) => (
                      <span
                        key={perm}
                        className="cs-mono-meta rounded border border-[#1E3B3E] bg-[#0D1E20] px-1.5 py-0.5 text-[9.5px] text-[#37E5DB]"
                      >
                        {perm}
                      </span>
                    ))}
                    {activeScan.extractedIocs.urls.slice(0, 1).map((u) => (
                      <span
                        key={u}
                        className="cs-mono-meta max-w-full truncate rounded border border-[#18282A] bg-[#091315] px-1.5 py-0.5 text-[9.5px] text-[#9AC8C9]"
                      >
                        {u}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => downloadJsonReport(activeScan)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-[5px] border border-[#1A2D30] bg-[#0A1517] px-2 py-1 text-[10px] font-medium text-[#C5CDCE] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB]"
                  >
                    <Download className="h-3 w-3" aria-hidden="true" />
                    <span>Export JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadPdfReport(activeScan)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-[5px] border border-[#1E3B3E] bg-[#102325] px-2 py-1 text-[10px] font-medium text-[#37E5DB] transition-colors hover:bg-[#173235]"
                  >
                    <FileText className="h-3 w-3" aria-hidden="true" />
                    <span>Export PDF</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Middle Right: Threat Detection Trend */}
            <section aria-label="Threat Detection Trend" className="cs-card cs-interactive-card p-3.5">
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

      {/* Threat Indicator Telemetry Feed (Configured Providers / Curated Offline + Local Session) */}
      <LiveTelemetryFeed onTelemetryLoaded={handleTelemetryLoaded} />

      {/* Live Session Recent Indicators Strip (renders below fold when session scans exist) */}
      {!dataset.isIllustrative && dataset.recentIndicators.length > 0 && (
        <section aria-label="Recent Detected Indicators" className="cs-card mt-3 p-3.5">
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
                className="flex flex-col justify-between rounded-lg border border-[#182628] bg-[#081012] p-2.5 text-[11px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <RiskBadge level={ind.severity} />
                  <span className="text-[10px] text-[#7D8587] uppercase">{ind.category}</span>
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
