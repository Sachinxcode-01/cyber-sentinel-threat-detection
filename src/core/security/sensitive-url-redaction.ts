import { redactSensitiveText, redactUrlQueryParams } from '@/core/security/redaction';
import type { ParsedUrlComponents } from '@/core/url/types';

export { redactSensitiveText, redactUrlQueryParams };

const SENSITIVE_PARAM_PATTERNS = [
  'token',
  'auth',
  'session',
  'sid',
  'reset',
  'otp',
  'pin',
  'cvv',
  'password',
  'pass',
  'pwd',
  'secret',
  'key',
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
];

export interface SensitiveUrlDetection {
  hasSensitive: boolean;
  reasons: string[];
}

export function detectSensitiveUrlComponents(parsed: ParsedUrlComponents): SensitiveUrlDetection {
  const reasons: string[] = [];

  if (parsed.hasEmbeddedCredentials) {
    reasons.push('Embedded username/password credentials in URL authority');
  }

  const flaggedKeys = parsed.redactedQueryParams
    .filter((p) => p.redacted)
    .map((p) => p.key);

  if (flaggedKeys.length > 0) {
    reasons.push(`Sensitive query parameters detected (${flaggedKeys.slice(0, 4).join(', ')})`);
  }

  // Also inspect path segments for high-entropy bearer/reset tokens or sensitive names
  const lowerPath = parsed.path.toLowerCase();
  if (
    /\/(reset-password|password-reset|magic-link|auth-callback)\/[a-z0-9_-]{16,}/i.test(lowerPath)
  ) {
    reasons.push('Sensitive token-like segment in URL path');
  }

  for (const key of parsed.queryParamNames) {
    const lower = key.toLowerCase();
    if (
      SENSITIVE_PARAM_PATTERNS.some((pat) => lower.includes(pat)) &&
      !flaggedKeys.includes(key)
    ) {
      reasons.push(`Potentially sensitive query parameter (${key})`);
      break;
    }
  }

  return {
    hasSensitive: reasons.length > 0,
    reasons,
  };
}

/**
 * Produces a non-sensitive log summary (scheme + domain suffix only, never full private URLs).
 */
export function summarizeUrlForSafeLogging(parsed: ParsedUrlComponents): string {
  if (!parsed.valid) return 'invalid-url';
  const domain = parsed.registrableDomain ?? (parsed.ipAddress.isIp ? '[ip-host]' : '[unknown-host]');
  return `${parsed.protocol}//${domain}`;
}
