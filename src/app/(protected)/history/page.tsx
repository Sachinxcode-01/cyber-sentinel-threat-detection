import type { Metadata } from 'next';
import { requireAuth } from '@/core/auth/require-auth';
import { HistoryWorkspace } from '@/features/scan-history/components/HistoryWorkspace';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Assessment History',
  description:
    'Review, organize and manage your previous cybersecurity assessments with search, filters, bookmarks and export.',
};

export default async function HistoryPage() {
  await requireAuth('/history');
  return <HistoryWorkspace />;
}
