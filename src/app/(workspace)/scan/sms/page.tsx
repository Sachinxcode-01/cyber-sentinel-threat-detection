import type { Metadata } from 'next';
import { SmsScanner } from '@/features/sms-security/components/sms-scanner';

export const metadata: Metadata = {
  title: 'SMS Fraud Detector',
  description:
    'Detect smishing lures, fake KYC suspension alerts, electricity disconnection threats, FASTag scams, and deceptive links locally.',
};

export default function SmsScanPage() {
  return <SmsScanner />;
}
