import type { Metadata } from 'next';
import { ScannerWorkspace } from '@/components/scanner/ScannerWorkspace';

export const metadata: Metadata = {
  title: 'URL Scanner',
};

export default function UrlScanPage() {
  return <ScannerWorkspace mode="url" />;
}
