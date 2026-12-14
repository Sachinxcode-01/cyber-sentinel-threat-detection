import type { Metadata } from 'next';
import { AwarenessCentreView } from '@/features/awareness/components/AwarenessCentreView';

export const metadata: Metadata = {
  title: 'Awareness Centre',
  description:
    'Structured cybersecurity awareness guides covering phishing, digital arrest scams, URL safety, APK permissions, financial scams, email security, family protection, and account hardening.',
};

export default function AwarenessPage() {
  return <AwarenessCentreView />;
}
