import type { Metadata } from 'next';
import { PhishingScanner } from '@/features/phishing/components/phishing-scanner';

export const metadata: Metadata = {
  title: 'Phishing Security Scanner',
  description:
    'Analyze suspicious emails, SMS, WhatsApp messages, OTP lures, brand impersonation, and social engineering tactics locally.',
};

export default function PhishingScanPage() {
  return <PhishingScanner />;
}
