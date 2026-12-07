import { create } from 'zustand';
import type {
  DataMode,
  RegionFilter,
  ScanCategoryFilter,
  TimeRangeFilter,
} from '@/types/dashboard';

interface WorkspaceState {
  dataMode: DataMode;
  region: RegionFilter;
  category: ScanCategoryFilter;
  timeRange: TimeRangeFilter;
  searchQuery: string;
  setDataMode: (mode: DataMode) => void;
  toggleDataMode: () => void;
  setRegion: (region: RegionFilter) => void;
  setCategory: (category: ScanCategoryFilter) => void;
  setTimeRange: (timeRange: TimeRangeFilter) => void;
  setSearchQuery: (query: string) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  dataMode: 'live',
  region: 'Global',
  category: 'All Categories',
  timeRange: 'Last 24 Hours',
  searchQuery: '',
  setDataMode: (dataMode) => set({ dataMode }),
  toggleDataMode: () =>
    set((state) => ({ dataMode: state.dataMode === 'sample' ? 'live' : 'sample' })),
  setRegion: (region) => set({ region }),
  setCategory: (category) => set({ category }),
  setTimeRange: (timeRange) => set({ timeRange }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
}));
