import type { Metadata } from 'next';
import { UrlScanner } from '@/features/url-analysis/components/url-scanner';

export const metadata: Metadata = {
  title: 'URL Security Scanner',
};

export default function UrlScanPage() {
  return <UrlScanner />;
}
