'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { getDashboardDataset } from '@/data/dashboard-data';
import { useWorkspaceStore } from '@/stores/workspace-store';
import type { DashboardDataset } from '@/types/dashboard';

const DashboardDataContext = createContext<DashboardDataset | null>(null);

export function DashboardDataProvider({ children }: { children: ReactNode }) {
  const dataMode = useWorkspaceStore((s) => s.dataMode);
  const region = useWorkspaceStore((s) => s.region);
  const category = useWorkspaceStore((s) => s.category);
  const timeRange = useWorkspaceStore((s) => s.timeRange);

  const dataset = useMemo(
    () => getDashboardDataset({ mode: dataMode, region, category, timeRange }),
    [dataMode, region, category, timeRange],
  );

  return (
    <DashboardDataContext.Provider value={dataset}>{children}</DashboardDataContext.Provider>
  );
}

export function useDashboardData(): DashboardDataset {
  const ctx = useContext(DashboardDataContext);
  if (!ctx) {
    throw new Error('useDashboardData must be used inside DashboardDataProvider');
  }
  return ctx;
}
