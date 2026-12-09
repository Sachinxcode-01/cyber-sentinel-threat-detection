import type { Metadata } from 'next';
import { DigitalArrestScanner } from '@/features/digital-arrest/components/digital-arrest-scanner';

export const metadata: Metadata = {
  title: 'Digital Arrest Detection',
  description:
    'Analyze coercive digital arrest scripts, conversation transcripts, and guided situational risk impersonating police, CBI, ED, TRAI, customs, or regulators.',
};

export default function DigitalArrestScanPage() {
  return <DigitalArrestScanner />;
}
