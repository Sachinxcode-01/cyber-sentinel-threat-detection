import type { Metadata } from 'next';
import { QrScanner } from '@/features/qr-security/components/qr-scanner';

export const metadata: Metadata = {
  title: 'QR Security Inspector',
  description:
    'Inspect QR code contents before opening websites, launching applications or initiating payment-related actions. Decoded payloads remain inert and are analyzed locally.',
};

export default function QrScanPage() {
  return <QrScanner />;
}
