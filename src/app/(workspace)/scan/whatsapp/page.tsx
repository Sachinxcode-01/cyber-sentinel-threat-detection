import type { Metadata } from 'next';
import { WhatsappScanner } from '@/features/messaging-security/components/whatsapp-scanner';

export const metadata: Metadata = {
  title: 'WhatsApp & Messaging Security',
  description:
    'Analyze suspicious WhatsApp and chat messages for job/task scams, investment groups, emergency impersonation, and remote-access demands.',
};

export default function WhatsappScanPage() {
  return <WhatsappScanner />;
}
