'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { getDashboardDataset } from '@/data/dashboard-data';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import type { DashboardDataset } from '@/types/dashboard';

const DashboardDataContext = createContext<DashboardDataset | null>(null);

export function DashboardDataProvider({ children }: { children: ReactNode }) {
  const existing = useContext(DashboardDataContext);
  const dataMode = useWorkspaceStore((s) => s.dataMode);
  const region = useWorkspaceStore((s) => s.region);
  const category = useWorkspaceStore((s) => s.category);
  const timeRange = useWorkspaceStore((s) => s.timeRange);
  const sessionScans = useSessionScanStore((s) => s.scans);
  const latestScanId = useSessionScanStore((s) => s.latestScanId);

  const dataset = useMemo(
    () =>
      existing ??
      getDashboardDataset({
        mode: dataMode,
        region,
        category,
        timeRange,
        sessionScans,
        selectedScanId: latestScanId,
      }),
    [existing, dataMode, region, category, timeRange, sessionScans, latestScanId],
  );

  if (existing) {
    return <>{children}</>;
  }

  return <DashboardDataContext.Provider value={dataset}>{children}</DashboardDataContext.Provider>;
}

export function useDashboardData(): DashboardDataset {
  const ctx = useContext(DashboardDataContext);
  if (!ctx) {
    throw new Error('useDashboardData must be used inside DashboardDataProvider');
  }
  return ctx;
}
