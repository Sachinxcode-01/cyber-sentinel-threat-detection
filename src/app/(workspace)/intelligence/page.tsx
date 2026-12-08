import type { Metadata } from 'next';
import { IntelligenceDashboard } from '@/features/threat-intelligence/components/intelligence-dashboard';

export const metadata: Metadata = {
  title: 'Threat Intelligence',
  description:
    'Monitor configured threat intelligence providers, consented session lookups, and transparent heuristic coverage limitations.',
};

export default function IntelligencePage() {
  return <IntelligenceDashboard />;
}
