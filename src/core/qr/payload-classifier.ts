import type { QRPayloadType, UpiPayeeInfo } from '@/core/image/types';

export type { QRPayloadType, UpiPayeeInfo };

export interface ClassifiedPayload {
  type: QRPayloadType;
  /** Human-readable label for the payload category. */
  label: string;
  /** True when the payload encodes an action (payment, call, wifi join, etc.). */
  isActionOriented: boolean;
  /** Masked/safe display value — never an executable link. */
  displayValue: string;
  limitations: string[];
}

const MAX_PAYLOAD_CHARS = 4096;

export function assertPayloadWithinLimit(payload: string): { ok: boolean; message?: string } {
  if (payload.length > MAX_PAYLOAD_CHARS) {
    return {
      ok: false,
      message: `QR payload exceeds the ${MAX_PAYLOAD_CHARS}-character safety limit and will not be processed further.`,
    };
  }
  return { ok: true };
}

export function maskSensitiveValue(value: string, kind: 'wifi-password' | 'email' | 'phone' | 'upi' | 'generic'): string {
  if (kind === 'wifi-password') {
    return value ? '•••••••• (hidden)' : '(empty)';
  }
  if (kind === 'email') {
    const at = value.indexOf('@');
    if (at <= 1) return value ? '•••@' + value.slice(Math.max(at, 0) + 1) : value;
    return `${value[0]}•••${value.slice(at)}`;
  }
  if (kind === 'phone' || kind === 'upi') {
    return value.length <= 4 ? '•••' : `•••${value.slice(-4)}`;
  }
  return value;
}

/**
 * Classifies a decoded QR payload into a structured type (§20).
 * Every payload is treated as untrusted inert data (§21) — classification
 * never triggers navigation, payment, calls, or network joins.
 */
export function classifyPayload(raw: string): ClassifiedPayload {
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();

  if (isUpiPayload(lower)) {
    return {
      type: 'upi-payment',
      label: 'UPI Payment Instruction',
      isActionOriented: true,
      displayValue: 'Payment-related QR — details are shown as reported by the payload.',
      limitations: ['This QR code contains a payment-related instruction. CyberSentinel has not initiated a payment.'],
    };
  }

  if (lower.startsWith('wifi:')) {
    return {
      type: 'wifi',
      label: 'Wi-Fi Configuration',
      isActionOriented: true,
      displayValue: 'Wi-Fi network credentials (password hidden).',
      limitations: ['CyberSentinel does not join Wi-Fi networks or save credentials.'],
    };
  }

  if (lower.startsWith('begin:vcard') || lower.startsWith('mecard:')) {
    return {
      type: 'contact',
      label: 'Contact Information',
      isActionOriented: true,
      displayValue: 'Contact details (minimal view).',
      limitations: ['CyberSentinel does not import contacts automatically.'],
    };
  }

  if (lower.startsWith('mailto:')) {
    return {
      type: 'email',
      label: 'Email Address',
      isActionOriented: true,
      displayValue: 'Email instruction (not sent).',
      limitations: ['CyberSentinel does not send email automatically.'],
    };
  }

  if (lower.startsWith('tel:')) {
    return {
      type: 'telephone',
      label: 'Telephone Number',
      isActionOriented: true,
      displayValue: 'Telephone instruction (not dialed).',
      limitations: ['CyberSentinel does not place calls automatically.'],
    };
  }

  if (lower.startsWith('smsto:') || lower.startsWith('sms:')) {
    return {
      type: 'sms',
      label: 'SMS Message',
      isActionOriented: true,
      displayValue: 'SMS instruction (not sent).',
      limitations: ['CyberSentinel does not send SMS messages automatically.'],
    };
  }

  if (/^(https?|ftp):\/\//i.test(trimmed) || /^www\./i.test(trimmed)) {
    return {
      type: 'url',
      label: 'Website URL',
      isActionOriented: true,
      displayValue: 'Website link (inert — not opened).',
      limitations: ['CyberSentinel never opens decoded links automatically.'],
    };
  }

  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return {
      type: 'application-deep-link',
      label: 'Application Deep Link',
      isActionOriented: true,
      displayValue: 'App deep-link instruction (not launched).',
      limitations: ['CyberSentinel does not launch applications or custom schemes automatically.'],
    };
  }

  if (trimmed.length === 0) {
    return {
      type: 'unknown',
      label: 'Empty Payload',
      isActionOriented: false,
      displayValue: '(empty)',
      limitations: ['The decoded payload was empty.'],
    };
  }

  return {
    type: 'plain-text',
    label: 'Plain Text',
    isActionOriented: false,
    displayValue: trimmed.length > 500 ? trimmed.slice(0, 500) + '…' : trimmed,
    limitations: [],
  };
}

function isUpiPayload(lower: string): boolean {
  return (
    lower.startsWith('upi://pay') ||
    lower.startsWith('upi://mandate') ||
    lower.includes('@upi') ||
    lower.startsWith('upi://')
  );
}
