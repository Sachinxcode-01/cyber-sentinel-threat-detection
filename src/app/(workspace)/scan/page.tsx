import type { Metadata } from 'next';
import { ScannerWorkspace } from '@/components/scanner/ScannerWorkspace';

export const metadata: Metadata = {
  title: 'Unified Threat Scanner',
};

export default function ScanPage() {
  return <ScannerWorkspace mode="unified" />;
}
