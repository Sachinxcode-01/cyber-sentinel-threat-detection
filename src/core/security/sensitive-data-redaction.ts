import { redactSensitiveText, redactUrlQueryParams } from '@/core/security/redaction';

export { redactSensitiveText, redactUrlQueryParams };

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
 * Masks sensitive numeric identifiers (OTPs, PINs, CVVs, card numbers, recovery codes)
 * in evidence snippets or export payloads.
 */
export function maskSensitiveEvidence(input: string): string {
  return redactSensitiveText(input)
    .replace(/\b(\d{4,8})\s*(?=(?:is\s+your\s+)?(?:otp|pin|cvv|mpin|code|verification\s+code))\b/gi, '[REDACTED_CODE] ')
    .replace(/\b(?:[A-Z0-9]{4}-){2,4}[A-Z0-9]{4}\b/g, '[REDACTED_RECOVERY_CODE]');
}
