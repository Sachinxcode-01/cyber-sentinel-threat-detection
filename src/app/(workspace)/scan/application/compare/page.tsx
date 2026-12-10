import type { Metadata } from 'next';
import { ApplicationComparison } from '@/features/application-security/components/application-comparison';

export const metadata: Metadata = {
  title: 'APK Static Metadata Comparison',
  description:
    'Compare two locally inspected Android APK files side-by-side for package, SDK, permission, component, and certificate metadata differences.',
};

export default function ApplicationComparePage() {
  return <ApplicationComparison />;
}
