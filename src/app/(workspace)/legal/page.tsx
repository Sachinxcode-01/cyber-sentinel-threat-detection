import type { Metadata } from 'next';
import { LegalHubView } from '@/features/legal/components/LegalHubView';

export const metadata: Metadata = {
  title: 'Legal, Privacy & Compliance',
  description:
    'Privacy Policy, Terms & Conditions, GDPR Compliance, Cookie & Marketing Consent, Data Deletion, Security, Breach Procedures, and Open-Source Licences.',
};

export default function LegalPage() {
  return <LegalHubView />;
}
