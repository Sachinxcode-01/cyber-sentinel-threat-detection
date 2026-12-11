import type { Metadata } from 'next';
import { requireAuth } from '@/core/auth/require-auth';
import { PersonalAnalyticsWorkspace } from '@/features/personal-analytics/components/PersonalAnalyticsWorkspace';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Personal Threat Intelligence',
  description:
    'Analytics derived from your saved assessments — risk distribution, activity trends and threat categories.',
};

export default async function PersonalAnalyticsPage() {
  await requireAuth('/personal-analytics');
  return <PersonalAnalyticsWorkspace />;
}
