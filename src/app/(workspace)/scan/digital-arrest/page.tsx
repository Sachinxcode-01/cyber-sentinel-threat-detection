import type { Metadata } from 'next';
import { ScannerWorkspace } from '@/components/scanner/ScannerWorkspace';

export const metadata: Metadata = {
  title: 'Digital Arrest Detection',
  description:
    'Identify coercive digital arrest scam scripts impersonating police, CBI, ED, customs, or regulators with immediate containment guidance.',
};

export default function DigitalArrestScanPage() {
  return <ScannerWorkspace mode="digital-arrest" />;
}
