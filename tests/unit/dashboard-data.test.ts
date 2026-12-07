import { describe, expect, it } from 'vitest';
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

  it('returns zeroed/unavailable values and no simulated globe arcs in empty production mode', () => {
    const data = getDashboardDataset({
      mode: 'empty',
      region: 'Global',
      category: 'All Categories',
      timeRange: 'Last 24 Hours',
    });

    expect(data.mode).toBe('empty');
    expect(data.isIllustrative).toBe(false);
    expect(data.globeArcs).toEqual([]);
    expect(data.riskRadar.overallScore).toBe('--');
    expect(data.metrics.find((m) => m.id === 'completed-scans')?.value).toBe('0');
  });
});
