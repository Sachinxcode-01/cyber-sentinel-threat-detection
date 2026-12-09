'use client';

import Link from 'next/link';
import { ArrowRight, BarChart3, ShieldCheck } from 'lucide-react';
import { DetectionEnginePanel } from '@/components/dashboard/DetectionEnginePanel';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { DetectionActivityChart } from '@/features/landing/visualizations/DetectionActivityChart';
import { ThreatDistributionChart } from '@/features/landing/visualizations/ThreatDistributionChart';
import { useDashboardData } from '@/providers/DashboardDataProvider';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { cn } from '@/lib/utils';

export function SecurityAnalyticsSection() {
  const dataset = useDashboardData();
  const dataMode = useWorkspaceStore((s) => s.dataMode);
  const setDataMode = useWorkspaceStore((s) => s.setDataMode);

  const isSample = dataMode === 'sample';

  return (
    <section
      id="security-analytics"
      aria-labelledby="security-analytics-heading"
      className="py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="security-analytics-heading">
          <SectionHeading
            eyebrow="TRANSPARENT ANALYTICS"
            title="Understand cybersecurity through actionable analytics."
            description="Inspect your current browser session's scan telemetry or toggle explicitly labeled illustrative sample data to preview how CyberSentinel visualizes trends, indicator distribution, and analysis coverage."
            action={
              <div
                role="group"
                aria-label="Analytics data mode selector"
                className="inline-flex rounded-lg border border-[#1C292B] bg-[#081012] p-1"
              >
                <button
                  type="button"
                  aria-pressed={!isSample}
                  onClick={() => setDataMode('live')}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-[11.5px] font-medium transition-colors',
                    !isSample
                      ? 'bg-[#132728] text-[#37E5DB]'
                      : 'text-[#9A9E9F] hover:text-[#FBFBFB]',
                  )}
                >
                  Live Session ({dataset.sessionCount})
                </button>
                <button
                  type="button"
                  aria-pressed={isSample}
                  onClick={() => setDataMode('sample')}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-[11.5px] font-medium transition-colors',
                    isSample
                      ? 'bg-[#132728] text-[#37E5DB]'
                      : 'text-[#9A9E9F] hover:text-[#FBFBFB]',
                  )}
                >
                  Illustrative Sample Data
                </button>
              </div>
            }
          />
        </div>

        {/* Mode Transparency Banner */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#1B2E31] bg-[#071012] px-4 py-2.5 text-[12px]">
          <div className="flex items-center gap-2 text-[#C8D2D3]">
            <BarChart3 className="h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
            <span>
              {isSample
                ? 'Active Data Mode: Illustrative Sample Data — static demonstration values shown for visualization preview, not live global attacks.'
                : `Active Data Mode: Current User Session — reflects ${dataset.sessionCount} scan(s) completed locally in volatile memory during this session.`}
            </span>
          </div>
          <Link
            href="/analytics"
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#37E5DB] hover:underline"
          >
            <span>Open Full Analytics</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Top Metric Summary */}
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {dataset.metrics.map((metric) => (
            <MetricCard key={metric.id} metric={metric} />
          ))}
        </div>

        {/* Reused Dashboard Charts Row */}
        <DetectionActivityChart dataset={dataset} />

        {/* Lower Row: Threat Category Distribution + Engine & Provider Status */}
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="cs-card p-4 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="cs-card-title">Threat Category Distribution</h3>
              <span className="cs-mono-meta rounded border border-[#1B2C2F] bg-[#0B1618] px-1.5 py-0.5 text-[9.5px] text-[#37E5DB]">
                {isSample ? 'Illustrative Sample' : 'Live Session'}
              </span>
            </div>
            <ThreatDistributionChart
              categoryCounts={dataset.categoryCounts}
              isIllustrative={dataset.isIllustrative}
            />
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[#8A9496]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
              <span>
                Private scan histories are never exposed publicly. Live session metrics clear on
                page refresh.
              </span>
            </p>
          </div>

          <div className="lg:col-span-5">
            <DetectionEnginePanel
              data={dataset.detectionEngine}
              isIllustrative={dataset.isIllustrative}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
