import type { Metadata } from 'next';
import { HistoryView } from '@/components/history/HistoryView';

export const metadata: Metadata = {
  title: 'Session Scan History',
  description:
    'Inspect completed threat assessments held in volatile in-memory browser storage during your active CyberSentinel session.',
};

export default function HistoryPage() {
  return <HistoryView />;
}
