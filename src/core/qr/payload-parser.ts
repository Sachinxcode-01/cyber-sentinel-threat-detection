import type { QRPayloadType } from '@/core/image/types';

/**
 * Parsers for structured QR payload formats: Wi-Fi, vCard/MECARD contact,
 * email, telephone, SMS (§23). All return privacy-masked display data;
 * passwords and private identifiers are masked by default and never persisted.
 */

export interface WifiPayloadInfo {
  ssid?: string;
  /** Masked password marker — raw password is never exposed by default. */
  passwordMasked: string;
  securityType: string;
  hidden: boolean;
  limitations: string[];
}

export interface ContactPayloadInfo {
  name?: string;
  organization?: string;
  /** Masked contact identifiers. */
  maskedIdentifiers: string[];
  limitations: string[];
}

export interface SimpleActionPayloadInfo {
  kind: 'email' | 'telephone' | 'sms';
  /** Privacy-masked display value. */
  maskedValue: string;
  extra?: string;
  limitations: string[];
}

function unescapeWifi(value: string): string {
  return value.replace(/\\([;:.,\\"])/g, '$1');
}

export function parseWifiPayload(raw: string): WifiPayloadInfo | null {
  if (!raw.toLowerCase().startsWith('wifi:')) return null;
  const fields = new Map<string, string>();
  const body = raw.slice(5);
  // Split on unescaped semicolons.
  const parts: string[] = [];
  let current = '';
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]!;
    if (ch === '\\' && i + 1 < body.length) {
      current += ch + body[++i];
    } else if (ch === ';') {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  for (const part of parts) {
    const colon = part.indexOf(':');
    if (colon === -1) continue;
    fields.set(part.slice(0, colon).toUpperCase(), unescapeWifi(part.slice(colon + 1)));
  }
  const password = fields.get('P') ?? '';
  return {
    ssid: fields.get('S'),
    passwordMasked: password ? '•••••••• (hidden)' : '(no password)',
    securityType: fields.get('T') ?? 'nopass',
    hidden: (fields.get('H') ?? '').toLowerCase() === 'true',
    limitations: [
      'CyberSentinel does not join Wi-Fi networks, save credentials, or send them to external providers.',
    ],
  };
}

export function parseContactPayload(raw: string): ContactPayloadInfo | null {
  const lower = raw.toLowerCase();
  if (!lower.startsWith('begin:vcard') && !lower.startsWith('mecard:')) return null;
  const limitations = ['CyberSentinel does not import contacts automatically or persist contact information by default.'];
  const maskedIdentifiers: string[] = [];
  let name: string | undefined;
  let organization: string | undefined;

  const lines = raw.split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^([A-Za-z-]+)(?:;|:)(.*)$/);
    if (!match) continue;
    const key = match[1]!.toUpperCase();
    const value = match[2]!.trim();
    if (key === 'FN' || key === 'N') name = value.replace(/;/g, ' ').trim() || name;
    else if (key === 'ORG') organization = value.split(';')[0]?.trim() || organization;
    else if (key === 'TEL') maskedIdentifiers.push(`Phone •••${value.replace(/\D/g, '').slice(-4)}`);
    else if (key === 'EMAIL') {
      const at = value.indexOf('@');
      maskedIdentifiers.push(at > 0 ? `${value[0]}•••${value.slice(at)}` : 'Email (hidden)');
    }
  }
  // MECARD single-line: MECARD:N:Name;TEL:...;EMAIL:...;
  if (lower.startsWith('mecard:')) {
    for (const segment of raw.slice(7).split(';')) {
      const colon = segment.indexOf(':');
      if (colon === -1) continue;
      const key = segment.slice(0, colon).toUpperCase();
      const value = segment.slice(colon + 1).trim();
      if (key === 'N') name = value || name;
      else if (key === 'TEL') maskedIdentifiers.push(`Phone •••${value.replace(/\D/g, '').slice(-4)}`);
      else if (key === 'EMAIL') {
        const at = value.indexOf('@');
        maskedIdentifiers.push(at > 0 ? `${value[0]}•••${value.slice(at)}` : 'Email (hidden)');
      }
    }
  }

  return { name, organization, maskedIdentifiers, limitations };
}

export function parseSimpleActionPayload(
  raw: string,
  type: QRPayloadType,
): SimpleActionPayloadInfo | null {
  const lower = raw.toLowerCase();
  if (type === 'email' && lower.startsWith('mailto:')) {
    const address = raw.slice(7).split('?')[0] ?? '';
    const at = address.indexOf('@');
    return {
      kind: 'email',
      maskedValue: at > 0 ? `${address[0]}•••${address.slice(at)}` : 'Email address (hidden)',
      limitations: ['CyberSentinel does not send email automatically.'],
    };
  }
  if (type === 'telephone' && lower.startsWith('tel:')) {
    const number = raw.slice(4).split('?')[0] ?? '';
    return {
      kind: 'telephone',
      maskedValue: `•••${number.replace(/\D/g, '').slice(-4)}`,
      limitations: ['CyberSentinel does not place calls automatically.'],
    };
  }
  if (type === 'sms' && (lower.startsWith('sms:') || lower.startsWith('smsto:'))) {
    const rest = raw.slice(raw.indexOf(':') + 1);
    const target = rest.split(/[:?]/)[0] ?? '';
    const message = rest.slice(target.length).replace(/^[:?]/, '');
    return {
      kind: 'sms',
      maskedValue: `•••${target.replace(/\D/g, '').slice(-4)}`,
      extra: message ? `Message preview (first 80 chars): ${message.slice(0, 80)}` : undefined,
      limitations: ['CyberSentinel does not send SMS messages automatically.'],
    };
  }
  return null;
}
