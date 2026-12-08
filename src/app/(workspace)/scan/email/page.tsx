import type { Metadata } from 'next';
import { EmailScanner } from '@/features/email-security/components/email-scanner';

export const metadata: Metadata = {
  title: 'Email Security Scanner',
  description:
    'Safely parse email headers, sender identity, reported SPF/DKIM/DMARC provenance, and attachment metadata locally.',
};

export default function EmailScanPage() {
  return <EmailScanner />;
}
