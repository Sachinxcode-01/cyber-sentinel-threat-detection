import type { RedactedQueryParam } from '@/core/detection/types';

const SENSITIVE_QUERY_KEYS = new Set([
  'token',
  'auth',
  'auth_token',
  'access_token',
  'id_token',
  'refresh_token',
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

/**
 * Redacts sensitive query parameter values when displaying parsed URL details
 * or exporting reports.
 */
export function redactUrlQueryParams(searchParams: URLSearchParams): RedactedQueryParam[] {
  const result: RedactedQueryParam[] = [];
  let count = 0;

  for (const [key, value] of searchParams.entries()) {
    if (count >= 20) break;
    count += 1;
    const lowerKey = key.toLowerCase();
    const looksSecretValue =
      value.length >= 24 ||
      /^\d{4,16}$/.test(value) ||
      /^[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]+/.test(value);

    const shouldRedact =
      SENSITIVE_QUERY_KEYS.has(lowerKey) ||
      Array.from(SENSITIVE_QUERY_KEYS).some((k) => lowerKey.includes(k)) ||
      looksSecretValue;

    result.push({
      key: key.slice(0, 48),
      value: shouldRedact ? '[REDACTED]' : value.slice(0, 64),
      redacted: shouldRedact,
    });
  }

  return result;
}

/**
 * Redacts sensitive tokens, OTPs, card/ID numbers, and emails before
 * placing text into evidence summaries, exports, or diagnostics.
 */
export function redactSensitiveText(input: string): string {
  return input
    // OTP / PIN / CVV numeric values following sensitive labels
    .replace(
      /\b(otp|pin|cvv|mpin|passcode|password|pwd|secret)\b(\s*[:=\-is]{1,4}\s*)([A-Za-z0-9@#$%!_-]{3,24})/gi,
      '$1$2[REDACTED]',
    )
    // Long numeric identifiers (10-19 digits: Aadhaar, cards, bank accounts)
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}(?:[\s-]?\d{1,4})?\b/g, '[REDACTED_NUMBER]')
    // Bearer / JWT / API tokens
    .replace(/\b(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi, '$1[REDACTED_TOKEN]')
    // Email addresses (preserve domain for phishing analysis, mask local part)
    .replace(/\b([A-Za-z0-9._%+-]{1,64})@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g, (_m, local: string, domain: string) => {
      const visible = local.slice(0, 2);
      return `${visible}***@${domain}`;
    });
}
