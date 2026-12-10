/**
 * Supported OCR / QR reference data for Phase 08.
 * Kept JSON-shaped so it can be audited and versioned like other datasets.
 */

export interface SupportedLanguageEntry {
  code: string;
  label: string;
  nativeLabel: string;
  script: string;
  ocrSupport: 'full' | 'partial';
  detectionSupport: 'full' | 'partial' | 'unsupported';
  traineddataFile: string;
  traineddataBytes: number;
  note: string;
}

export const SUPPORTED_LANGUAGES: readonly SupportedLanguageEntry[] = [
  {
    code: 'eng',
    label: 'English',
    nativeLabel: 'English',
    script: 'Latin',
    ocrSupport: 'full',
    detectionSupport: 'full',
    traineddataFile: 'eng.traineddata.gz',
    traineddataBytes: 10_923_060,
    note: 'Standard tessdata model (tessdata.projectnaptha.com 4.0.0), LSTM core.',
  },
  {
    code: 'hin',
    label: 'Hindi (Devanagari)',
    nativeLabel: 'हिन्दी',
    script: 'Devanagari',
    ocrSupport: 'full',
    detectionSupport: 'partial',
    traineddataFile: 'hin.traineddata.gz',
    traineddataBytes: 1_401_691,
    note: 'OCR reads Devanagari; limited Hindi/Hinglish coercion patterns in the detection engine. Full Hindi semantics in Phase 12.',
  },
  {
    code: 'kan',
    label: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    script: 'Kannada',
    ocrSupport: 'full',
    detectionSupport: 'unsupported',
    traineddataFile: 'kan.traineddata.gz',
    traineddataBytes: 1_925_502,
    note: 'OCR reads Kannada script, but threat semantics are not yet analyzed (Phase 12). Review extracted text manually.',
  },
] as const;

export interface QrPayloadCategoryEntry {
  type: string;
  label: string;
  actionOriented: boolean;
  handling: string;
}

export const QR_PAYLOAD_CATEGORIES: readonly QrPayloadCategoryEntry[] = [
  { type: 'url', label: 'Website URL', actionOriented: true, handling: 'Structural analysis via Phase 03 analyzer; never auto-opened.' },
  { type: 'upi-payment', label: 'UPI Payment Instruction', actionOriented: true, handling: 'Inert field extraction with unverified-payee framing; never initiates payment.' },
  { type: 'plain-text', label: 'Plain Text', actionOriented: false, handling: 'Shown as inert text; length-bounded.' },
  { type: 'wifi', label: 'Wi-Fi Configuration', actionOriented: true, handling: 'SSID shown, password masked; never joins or saves networks.' },
  { type: 'contact', label: 'Contact Information', actionOriented: true, handling: 'Minimal masked view; never auto-imports contacts.' },
  { type: 'email', label: 'Email Address', actionOriented: true, handling: 'Masked; never sends mail.' },
  { type: 'telephone', label: 'Telephone Number', actionOriented: true, handling: 'Masked; never dials.' },
  { type: 'sms', label: 'SMS Message', actionOriented: true, handling: 'Masked target; never sends SMS.' },
  { type: 'application-deep-link', label: 'Application Deep Link', actionOriented: true, handling: 'Flagged; never launched.' },
  { type: 'unknown', label: 'Unknown Payload', actionOriented: false, handling: 'Shown as inert text with explicit limitations.' },
] as const;

export interface VisualRecommendationEntry {
  id: string;
  trigger: string;
  title: string;
  description: string;
}

export const VISUAL_RECOMMENDATIONS: readonly VisualRecommendationEntry[] = [
  {
    id: 'vs-low-quality',
    trigger: 'Image quality is low for reliable recognition',
    title: 'Improve image quality',
    description:
      'Re-capture a clearer screenshot, crop unnecessary areas, or correct the extracted text manually before relying on the assessment.',
  },
  {
    id: 'vs-qr-payment',
    trigger: 'QR payload requests payment',
    title: 'Verify payee and amount independently',
    description:
      'You never need to scan a payment QR or enter a UPI PIN to receive an ordinary refund. Confirm the payee through a previously known channel before authorizing anything.',
  },
  {
    id: 'vs-qr-url',
    trigger: 'QR payload contains a website link',
    title: 'Inspect the domain before visiting',
    description:
      'Compare the highlighted registrable domain with the official domain you already know. Never enter credentials on pages reached through unverified QR codes.',
  },
  {
    id: 'vs-language',
    trigger: 'OCR read succeeds but detection language is unsupported',
    title: 'Review text in the original language',
    description:
      'Kannada (and partly Hindi) screenshots can be read by OCR, but semantic scam detection is incomplete. Read the extracted text yourself and verify claims independently.',
  },
] as const;
