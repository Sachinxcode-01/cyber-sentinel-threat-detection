import type { Metadata } from 'next';
import { ScannerWorkspace } from '@/components/scanner/ScannerWorkspace';

export const metadata: Metadata = {
  title: 'Digital Arrest Detection',
};

export default function DigitalArrestScanPage() {
  return <ScannerWorkspace mode="digital-arrest" />;
}
