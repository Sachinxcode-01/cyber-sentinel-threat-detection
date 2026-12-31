import type { RedactedQueryParam } from '@/core/detection/types';

export const SENSITIVE_QUERY_KEYS = new Set([
  'token',
  'auth',
  'auth_token',
  'access_token',
  'id_token',
  'refresh_token',
  'reset_token',
  'session',
  'sessionid',
  'sid',
  'otp',
  'pin',
  'cvv',
  'password',
  'pass',
  'pwd',
  'secret',
  'key',
  'api_key',
  'apikey',
  'code',
  'ssn',
  'aadhaar',
  'pan',
  'account',
  'acct',
  'upi',
  'card',
  'email',
  'phone',
  'mobile',
]);

const SENSITIVE_KEY_LIST = Array.from(SENSITIVE_QUERY_KEYS);

const UPI_HANDLES_RE =
  /\b[A-Za-z0-9._-]{2,64}@(?:okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|axl|paytm|upi|apl|pingpay|waaxis|wahdfcbank|waicici|wasbi|fbl|jupiteraxis|icici|sbi|hdfcbank|kotak|indus|federal|rbl|yesbank|pnb|boi|cnrb|barodampay|airtel|jio|postbank|fam|slice|naviaxis|superyes|pthdfc|ptsbi|ptaxis|ptyes)\b/gi;

export function isSensitiveQueryKey(key: string): boolean {
  const lowerKey = key.toLowerCase();
  return (
    SENSITIVE_QUERY_KEYS.has(lowerKey) ||
    SENSITIVE_KEY_LIST.some((k) => lowerKey.includes(k))
  );
}

export function looksSecretQueryValue(value: string): boolean {
  return (
    value.length >= 24 ||
    /^\d{4,16}$/.test(value) ||
    /^[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]+/.test(value)
  );
}

/**
 * Redacts sensitive query parameter values when displaying parsed URL details
 * or exporting reports.
 */
export function redactUrlQueryParams(searchParams: URLSearchParams): RedactedQueryParam[] {
  const result: RedactedQueryParam[] = [];
  let count = 0;

  for (const [key, value] of searchParams.entries()) {
    if (count >= 30) break;
    count += 1;
    const shouldRedact = isSensitiveQueryKey(key) || looksSecretQueryValue(value);

    result.push({
      key: key.slice(0, 48),
      value: shouldRedact ? '[REDACTED]' : value.slice(0, 64),
      redacted: shouldRedact,
    });
  }

  return result;
}

/**
 * Masks email addresses in logs, previews, and exports while preserving domain
 * visibility for phishing inspection.
 */
export function maskEmailAddress(address: string): string {
  const trimmed = address.trim();
  const atIdx = trimmed.lastIndexOf('@');
  if (atIdx <= 0) return trimmed;
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  if (!domain) return trimmed;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

/**
 * Redacts sensitive tokens, OTPs, UPI IDs, phone/card/account numbers, and emails
 * before placing text into evidence summaries, exports, or diagnostics.
 */
export function redactSensitiveText(input: string): string {
  return input
    // OTP / PIN / CVV / password values following sensitive labels
    .replace(
      /\b(otp|pin|cvv|mpin|passcode|password|pwd|secret)\b(\s*(?:[:=\-]+|\bis\b\s*[:=\-]*)\s*)([A-Za-z0-9@#$%!_-]{3,24})/gi,
      '$1$2[REDACTED]',
    )
    // UPI Virtual Payment Addresses (e.g. name@ybl, 9876543210@okaxis)
    .replace(UPI_HANDLES_RE, '[REDACTED_UPI]')
    // 10-digit Indian mobile numbers (with optional +91 or space/hyphen)
    .replace(/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g, '[REDACTED_PHONE]')
    // Long numeric identifiers (9-19 digits: Aadhaar, cards, bank accounts)
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}(?:[\s-]?\d{1,4})?\b/g, '[REDACTED_NUMBER]')
    .replace(/\b\d{9,18}\b/g, '[REDACTED_NUMBER]')
    // Bearer / JWT / API tokens
    .replace(/\b(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi, '$1[REDACTED_TOKEN]')
    // Email addresses (preserve domain for phishing analysis, mask local part)
    .replace(/\b([A-Za-z0-9._%+-]{1,64})@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g, (_m, local: string, domain: string) => {
      const visible = local.slice(0, 2);
      return `${visible}***@${domain}`;
    });
}

/**
 * Masks sensitive numeric identifiers (OTPs, PINs, CVVs, card numbers, recovery codes)
 * in evidence snippets or export payloads.
 */
export function maskSensitiveEvidence(input: string): string {
  return redactSensitiveText(input)
    .replace(/\b(\d{4,8})\s*(?=(?:is\s+your\s+)?(?:otp|pin|cvv|mpin|code|verification\s+code))\b/gi, '[REDACTED_CODE] ')
    .replace(/\b(?:[A-Z0-9]{4}-){2,4}[A-Z0-9]{4}\b/g, '[REDACTED_RECOVERY_CODE]');
}
