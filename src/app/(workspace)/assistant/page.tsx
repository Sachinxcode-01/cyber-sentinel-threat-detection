import type { Metadata } from 'next';
import Link from 'next/link';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';

export const metadata: Metadata = {
  title: 'AI Security Assistant',
  description:
    'Step-by-step security guidance and deterministic threat scanner companion for evaluating suspicious calls, messages, and URLs.',
};

export default function AssistantPage() {
  return (
    <WorkspacePlaceholder
      title="Cybersecurity Assistant"
      description="Conversational step-by-step guidance for suspicious messages, calls, and links."
      phaseTarget="Scheduled for Phase 03"
    >
      <section className="cs-card p-5">
        <h2 className="cs-card-title mb-2">Interactive Conversational Assistant (Phase 03)</h2>
        <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">
          Conversational AI guidance is intentionally outside Phase 02 scope so core threat
          detection remains 100% deterministic, offline-capable, and free of external AI API
          dependencies. Use the{' '}
          <Link href="/scan" className="text-[#19C0BA] hover:underline">
            Unified Threat Scanner
          </Link>{' '}
          for explainable heuristic scoring, evidence highlighting, and prioritized safety actions.
        </p>
      </section>
    </WorkspacePlaceholder>
  );
}
