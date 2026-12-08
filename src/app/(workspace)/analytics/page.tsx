import type { Metadata } from 'next';
import { AnalyticsView } from '@/components/analytics/AnalyticsView';

export const metadata: Metadata = {
  title: 'Threat Analytics',
  description:
    'Review live session threat scan counts, severity breakdowns, and indicator category distributions in CyberSentinel.',
};

export default function AnalyticsPage() {
  return <AnalyticsView />;
}
