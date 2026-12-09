'use client';

import { DetectionSequenceChart } from '@/components/charts/DetectionSequenceChart';
import { ScamActivityChart } from '@/components/charts/ScamActivityChart';
import { ThreatDetectionTrendChart } from '@/components/charts/ThreatDetectionTrendChart';
import type { DashboardDataset } from '@/types/dashboard';

interface DetectionActivityChartProps {
  dataset: DashboardDataset;
}

export function DetectionActivityChart({ dataset }: DetectionActivityChartProps) {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
      <div className="cs-card p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="cs-card-title">Scam Detection Activity</h3>
          <span className="cs-mono-meta rounded border border-[#1B2C2F] bg-[#0B1618] px-1.5 py-0.5 text-[9.5px] text-[#37E5DB]">
            {dataset.isIllustrative ? 'Illustrative Sample' : 'Live Session'}
          </span>
        </div>
        <ScamActivityChart
          histogram={dataset.scamActivity.histogram}
          rangeStart={dataset.scamActivity.rangeStart}
          rangeEnd={dataset.scamActivity.rangeEnd}
          waveMin={dataset.scamActivity.waveMin}
          waveMid={dataset.scamActivity.waveMid}
          waveMax={dataset.scamActivity.waveMax}
          isIllustrative={dataset.isIllustrative}
        />
      </div>

      <div className="cs-card p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="cs-card-title">Threat Detection Trend</h3>
          <span className="cs-mono-meta rounded border border-[#1B2C2F] bg-[#0B1618] px-1.5 py-0.5 text-[9.5px] text-[#37E5DB]">
            {dataset.isIllustrative ? 'Illustrative Sample' : 'Live Session'}
          </span>
        </div>
        <ThreatDetectionTrendChart
          totalLabel={dataset.detectionTrend.totalLabel}
          unitLabel={dataset.detectionTrend.unitLabel}
          bars={dataset.detectionTrend.bars}
          isIllustrative={dataset.isIllustrative}
        />
      </div>

      <div className="cs-card p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="cs-card-title">Detection Sequence</h3>
          <span className="cs-mono-meta rounded border border-[#1B2C2F] bg-[#0B1618] px-1.5 py-0.5 text-[9.5px] text-[#37E5DB]">
            {dataset.isIllustrative ? 'Illustrative Sample' : 'Live Session'}
          </span>
        </div>
        <DetectionSequenceChart
          alertsValue={dataset.detectionSequence.alertsValue}
          alertsLabel={dataset.detectionSequence.alertsLabel}
          resolvedValue={dataset.detectionSequence.resolvedValue}
          resolvedLabel={dataset.detectionSequence.resolvedLabel}
          windowLabel={dataset.detectionSequence.windowLabel}
          points={dataset.detectionSequence.points}
          isIllustrative={dataset.isIllustrative}
        />
      </div>
    </div>
  );
}
