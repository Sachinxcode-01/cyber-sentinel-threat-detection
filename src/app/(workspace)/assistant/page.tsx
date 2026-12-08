import type { Metadata } from 'next';
import { AssistantWorkspace } from '@/features/assistant/components/assistant-workspace';

export const metadata: Metadata = {
  title: 'AI Security Assistant',
  description:
    'Multi-provider AI Security Assistant with automatic secret redaction, explicit consent, and deterministic local fallback.',
};

export default function AssistantPage() {
  return <AssistantWorkspace />;
}
