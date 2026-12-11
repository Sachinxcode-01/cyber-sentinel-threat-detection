import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Saved Reports',
  description: 'Manage your bookmarked cybersecurity assessment reports.',
};

/**
 * Report Library — surfaces bookmarked assessments from the shared history store.
 * Uses the existing history page filtered to bookmarked records.
 */
export default function ReportsPage() {
  // Reports are bookmarked history records; redirect to history with bookmark filter.
  redirect('/history?isBookmarked=true');
}
