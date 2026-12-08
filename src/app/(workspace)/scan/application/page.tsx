import type { Metadata } from 'next';
import { ScannerWorkspace } from '@/components/scanner/ScannerWorkspace';

export const metadata: Metadata = {
  title: 'Application Risk Checker',
  description:
    'Evaluate sideloaded APK links, dangerous Android permission combinations, and remote-access scam indicators without executing binaries.',
};

export default function ApplicationScanPage() {
  return <ScannerWorkspace mode="application" />;
}
