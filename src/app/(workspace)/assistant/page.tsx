import type { Metadata } from 'next';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';

export const metadata: Metadata = {
  title: 'AI Security Assistant',
};

export default function AssistantPage() {
  return (
    <WorkspacePlaceholder
      title="Cybersecurity Assistant"
      description="Explainable step-by-step guidance for suspicious messages, calls, and links."
      phaseTarget="Pending Phase 02–03"
    >
      <section className="cs-card p-5">
        <h2 className="cs-card-title mb-2">Assistant Unavailable in Phase 01</h2>
        <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">
          The interactive AI Security Assistant is outside Phase 01 scope. In the meantime, you can
          validate input format in the Unified Scanner or review safety guidance in the Awareness
          Centre and Emergency Help pages.
        </p>
      </section>
    </WorkspacePlaceholder>
  );
}
