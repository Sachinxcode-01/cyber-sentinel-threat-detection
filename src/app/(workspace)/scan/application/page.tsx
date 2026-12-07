import type { Metadata } from 'next';
import { ScannerWorkspace } from '@/components/scanner/ScannerWorkspace';

export const metadata: Metadata = {
  title: 'Application Risk Checker',
};

export default function ApplicationScanPage() {
  return <ScannerWorkspace mode="application" />;
}
