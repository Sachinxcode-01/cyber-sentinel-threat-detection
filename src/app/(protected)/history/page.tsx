import type { Metadata } from 'next';
import { HistoryView } from '@/components/history/HistoryView';
import { requireAuth } from '@/core/auth/require-auth';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Synced Scan History',
  description:
    'Inspect sanitized threat assessment summaries synced privately to your CyberSentinel account.',
};

export default async function ProtectedHistoryPage() {
  await requireAuth('/history');
  return <HistoryView />;
}
