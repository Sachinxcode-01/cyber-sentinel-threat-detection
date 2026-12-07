'use client';

import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';
import { useWorkspaceStore } from '@/stores/workspace-store';

export default function SettingsPage() {
  const { dataMode, setDataMode } = useWorkspaceStore();

  return (
    <WorkspacePlaceholder
      title="Workspace Settings"
      description="Configure Phase 01 display mode and verify privacy defaults."
      phaseTarget="Phase 01 Preferences"
    >
      <section className="cs-card max-w-2xl p-5">
        <h2 className="cs-card-title mb-2">Dashboard Data Mode</h2>
        <p className="mb-4 text-[12px] text-[#9A9E9F]">
          Switch between the clearly labeled illustrative demonstration dataset and the zeroed
          production empty state.
        </p>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setDataMode('sample')}
            className={`rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors ${
              dataMode === 'sample'
                ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
            }`}
          >
            Sample Data (Illustrative)
          </button>

          <button
            type="button"
            onClick={() => setDataMode('empty')}
            className={`rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors ${
              dataMode === 'empty'
                ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
            }`}
          >
            Production Empty State (Zeroed)
          </button>
        </div>
      </section>
    </WorkspacePlaceholder>
  );
}
