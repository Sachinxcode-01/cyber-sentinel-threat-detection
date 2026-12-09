import { describe, expect, it } from 'vitest';
import { analyzeThreat } from '@/core/detection/engine';
import { getDashboardDataset } from '@/data/dashboard-data';

describe('dashboard-data provider', () => {
  it('marks sample dataset explicitly as illustrative and provides 6 radar axes', () => {
    const data = getDashboardDataset({
      mode: 'sample',
      region: 'Global',
      category: 'All Categories',
      timeRange: 'Last 24 Hours',
    });

    expect(data.mode).toBe('sample');
    expect(data.isIllustrative).toBe(true);
    expect(data.riskRadar.dimensions).toHaveLength(6);
    expect(data.globeArcs.length).toBeGreaterThan(0);
    expect(data.metrics).toHaveLength(4);
  });

  it('returns zeroed/unavailable values and no simulated globe arcs in empty or fresh live mode', () => {
    const data = getDashboardDataset({
      mode: 'live',
      region: 'Global',
      category: 'All Categories',
      timeRange: 'Last 24 Hours',
      sessionScans: [],
    });

    expect(data.mode).toBe('live');
    expect(data.isIllustrative).toBe(false);
    expect(data.globeArcs).toEqual([]);
    expect(data.riskRadar.overallScore).toBe('--');
    expect(data.metrics.find((m) => m.id === 'completed-scans')?.value).toBe('0');
  });

  it('computes genuine session metrics and radar scores from completed scans', () => {
    const scan1 = analyzeThreat(
      'CBI Cyber Cell Notice: Your Aadhaar is linked to illegal parcel. Stay on Skype video call and transfer security deposit immediately to avoid digital arrest.',
    );
    const scan2 = analyzeThreat('Never share your OTP with anyone.');
    expect(scan1.success && scan2.success).toBe(true);
    if (!scan1.success || !scan2.success) return;

    const data = getDashboardDataset({
      mode: 'live',
      region: 'Global',
      category: 'All Categories',
      timeRange: 'Last 24 Hours',
      sessionScans: [{ result: scan1.data }, { result: scan2.data }],
    });

    expect(data.isIllustrative).toBe(false);
    expect(data.sessionCount).toBe(2);
    expect(data.metrics.find((m) => m.id === 'completed-scans')?.value).toBe('2');
    expect(data.metrics.find((m) => m.id === 'critical-assessments')?.value).toBe('1');
    expect(data.recentIndicators.length).toBeGreaterThan(0);
  });

  it('filters live scans by timeRange and syncs selectedScanId across KPIs and radar', () => {
    const scanOld = analyzeThreat(
      'CBI Cyber Cell Notice: Stay on WhatsApp video call and transfer Rs. 25,000 via UPI immediately.',
    );
    const scanRecent = analyzeThreat('Never share your OTP with anyone.');
    expect(scanOld.success && scanRecent.success).toBe(true);
    if (!scanOld.success || !scanRecent.success) return;

    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const oldResult = { ...scanOld.data, analyzedAt: threeDaysAgo };
    const recentResult = { ...scanRecent.data, analyzedAt: new Date().toISOString() };

    const last24h = getDashboardDataset({
      mode: 'live',
      region: 'Global',
      category: 'All Categories',
      timeRange: 'Last 24 Hours',
      sessionScans: [{ result: recentResult }, { result: oldResult }],
    });
    expect(last24h.sessionCount).toBe(1);

    const last7dSelectedOld = getDashboardDataset({
      mode: 'live',
      region: 'Global',
      category: 'All Categories',
      timeRange: 'Last 7 Days',
      sessionScans: [{ result: recentResult }, { result: oldResult }],
      selectedScanId: oldResult.scanId,
    });
    expect(last7dSelectedOld.sessionCount).toBe(2);
    expect(last7dSelectedOld.riskRadar.overallScore).toBe(String(oldResult.riskScore));
    expect(last7dSelectedOld.metrics.find((m) => m.id === 'risk-score')?.value).toBe(
      `${oldResult.riskScore}/100`,
    );
    expect(last7dSelectedOld.detectionSequence.points.find((p) => p.activeNode)?.id).toBe(
      oldResult.scanId,
    );
  });

  it('scales sample volume by timeRange while keeping radar dimensions bounded 0-100', () => {
    const sample24h = getDashboardDataset({
      mode: 'sample',
      region: 'Global',
      category: 'All Categories',
      timeRange: 'Last 24 Hours',
    });
    const sample30d = getDashboardDataset({
      mode: 'sample',
      region: 'Global',
      category: 'All Categories',
      timeRange: 'Last 30 Days',
    });

    expect(sample30d.detectionTrend.totalLabel).not.toBe(sample24h.detectionTrend.totalLabel);
    for (const dim of sample30d.riskRadar.dimensions) {
      expect(dim.score).toBeGreaterThanOrEqual(0);
      expect(dim.score).toBeLessThanOrEqual(100);
    }
  });
});
