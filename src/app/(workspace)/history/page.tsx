import type { Metadata } from 'next';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';

export const metadata: Metadata = {
  title: 'Scan History',
};

export default function HistoryPage() {
  return (
    <WorkspacePlaceholder
      title="Scan History"
      description="Local and session-scoped review of previous risk assessments."
      phaseTarget="No Data Stored in Phase 01"
    >
      <section className="cs-card p-5">
        <h2 className="cs-card-title mb-2">Privacy-First Default</h2>
        <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">
          Per Phase 01 security requirements, CyberSentinel does not persist or log user-submitted
          messages, URLs, or application details. Opt-in encrypted history storage will be
          evaluated in a future phase.
        </p>
      </section>
    </WorkspacePlaceholder>
  );
}
