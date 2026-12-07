import type { Metadata } from 'next';
import { IntelligenceDashboard } from '@/features/threat-intelligence/components/intelligence-dashboard';

export const metadata: Metadata = {
  title: 'Threat Intelligence',
};

export default function IntelligencePage() {
  return <IntelligenceDashboard />;
}
