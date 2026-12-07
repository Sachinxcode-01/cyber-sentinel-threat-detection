import type { Metadata } from 'next';
import { OperationsCenterDashboard } from '@/components/dashboard/OperationsCenterDashboard';

export const metadata: Metadata = {
  title: 'Cyber Security Operations Center',
};

export default function DashboardPage() {
  return <OperationsCenterDashboard />;
}
