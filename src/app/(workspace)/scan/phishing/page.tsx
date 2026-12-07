import type { Metadata } from 'next';
import { ScannerWorkspace } from '@/components/scanner/ScannerWorkspace';

export const metadata: Metadata = {
  title: 'Phishing Detection',
};

export default function PhishingScanPage() {
  return <ScannerWorkspace mode="phishing" />;
}
