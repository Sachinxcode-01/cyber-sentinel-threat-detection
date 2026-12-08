import type { Metadata } from 'next';
import { OperationsCenterDashboard } from '@/components/dashboard/OperationsCenterDashboard';

export const metadata: Metadata = {
  title: 'Cyber Security Operations Center',
  description:
    'Live cybersecurity operations dashboard with 3D threat visualization, unified scam scanner, risk radar, and session telemetry.',
};

export default function DashboardPage() {
  return <OperationsCenterDashboard />;
}
