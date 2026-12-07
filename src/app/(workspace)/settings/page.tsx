'use client';

import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';

export default function SettingsPage() {
  const { dataMode, setDataMode } = useWorkspaceStore();
  const scans = useSessionScanStore((s) => s.scans);
  const resetSession = useSessionScanStore((s) => s.resetSession);

  return (
    <WorkspacePlaceholder
      title="Workspace Settings"
      description="Configure dashboard operating mode and manage transient session memory."
      phaseTarget="Phase 02 Privacy Controls"
    >
      <div className="space-y-3">
        <section className="cs-card max-w-2xl p-5">
          <h2 className="cs-card-title mb-2">Dashboard Data Mode</h2>
          <p className="mb-4 text-[12px] text-[#9A9E9F]">
            Live Session mode starts at zero and updates strictly from completed scans in this
            browser tab. Sample Data mode displays clearly labeled illustrative demonstration figures.
          </p>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setDataMode('live')}
              className={`rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors ${
                dataMode !== 'sample'
                  ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                  : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
              }`}
            >
              Live Session (In-Memory)
            </button>

            <button
              type="button"
              onClick={() => setDataMode('sample')}
              className={`rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors ${
                dataMode === 'sample'
                  ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                  : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
              }`}
            >
              Sample Data (Demo Mode)
            </button>
          </div>
        </section>

        <section className="cs-card max-w-2xl p-5">
          <h2 className="cs-card-title mb-2">Transient Memory &amp; Reset</h2>
          <p className="mb-4 text-[12px] text-[#9A9E9F]">
            Active in-memory scans: <span className="cs-mono-meta text-[#FBFBFB]">{scans.length}</span>.
            Nothing is persisted across browser reloads.
          </p>
          <button
            type="button"
            disabled={scans.length === 0}
            onClick={resetSession}
            className="rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3.5 py-2 text-[12px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#3B191D] disabled:opacity-45"
          >
            Clear All Session Scans
          </button>
        </section>
      </div>
    </WorkspacePlaceholder>
  );
}
