import type { Metadata } from 'next';
import { ScannerWorkspace } from '@/components/scanner/ScannerWorkspace';

export const metadata: Metadata = {
  title: 'Phishing Detection',
  description:
    'Detect credential-harvesting phishing messages, OTP lures, urgent bank warnings, and lookalike links with explainable evidence.',
};

export default function PhishingScanPage() {
  return <ScannerWorkspace mode="phishing" />;
}
