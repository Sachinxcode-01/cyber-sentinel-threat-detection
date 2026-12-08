import type { Metadata } from 'next';
import { ScannerWorkspace } from '@/components/scanner/ScannerWorkspace';

export const metadata: Metadata = {
  title: 'Unified Threat Scanner',
  description:
    'Analyze suspicious SMS, emails, deceptive URLs, digital arrest scripts, and risky mobile app indicators locally in transient memory.',
};

export default function ScanPage() {
  return <ScannerWorkspace mode="unified" />;
}
