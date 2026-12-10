import type { Metadata } from 'next';
import { ImageScanner } from '@/features/image-security/components/image-scanner';

export const metadata: Metadata = {
  title: 'Visual Threat Scanner',
  description:
    'Extract and analyse suspicious messages, screenshots, images and QR codes through privacy-first visual security inspection. Browser-local OCR — images are never uploaded.',
};

export default function ImageScanPage() {
  return <ImageScanner />;
}
