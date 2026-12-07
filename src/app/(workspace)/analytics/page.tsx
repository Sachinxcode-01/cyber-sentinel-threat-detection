import type { Metadata } from 'next';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';

export const metadata: Metadata = {
  title: 'Analytics',
};

export default function AnalyticsPage() {
  return (
    <WorkspacePlaceholder
      title="Threat Analytics"
      description="Detailed breakdown of scam detection trends and category distributions."
      phaseTarget="Phase 02 Live Telemetry"
    >
      <section className="cs-card p-5">
        <h2 className="cs-card-title mb-2">Analytics Status</h2>
        <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">
          The Operations Center displays clearly labeled illustrative demonstration charts during
          Phase 01. Live aggregated scan analytics will populate once the Phase 02 detection
          pipeline is active.
        </p>
      </section>
    </WorkspacePlaceholder>
  );
}
