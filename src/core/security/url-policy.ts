import { isDangerousUrlScheme } from '@/core/security/safe-url';
import { detectSensitiveUrlComponents } from '@/core/security/sensitive-url-redaction';
import { isRestrictedLookupTarget } from '@/core/security/ssrf-protection';
import type { ParsedUrlComponents, ReputationEligibility } from '@/core/url/types';

export const DEFAULT_MAX_REPUTATION_URL_LENGTH = 4096;

/**
 * Evaluates whether a parsed URL is safe and eligible for optional external
 * reputation lookup (after explicit user consent).
 * Rejects/skips non-HTTP(S), malformed URLs, embedded credentials, internal/private hosts,
 * and URLs carrying sensitive query tokens/PII by default.
 */
export function evaluateUrlReputationPolicy(
  parsed: ParsedUrlComponents,
  maxUrlLength = DEFAULT_MAX_REPUTATION_URL_LENGTH,
): ReputationEligibility {
  const sensitive = detectSensitiveUrlComponents(parsed);
  const restricted = parsed.valid
    ? isRestrictedLookupTarget(parsed.asciiHostname)
    : { restricted: false, reason: null };

  if (parsed.originalInput.length > maxUrlLength) {
    return {
      eligible: false,
      reason: `URL exceeds maximum reputation lookup length (${maxUrlLength} characters).`,
      hasSensitiveComponents: sensitive.hasSensitive,
      sensitiveReasons: sensitive.reasons,
      isInternalOrRestricted: restricted.restricted,
      internalReason: restricted.reason,
    };
  }

  if (isDangerousUrlScheme(parsed.originalInput) || !parsed.valid) {
    return {
      eligible: false,
      reason: parsed.parseError ?? 'URL is malformed or uses a non-web scheme.',
      hasSensitiveComponents: sensitive.hasSensitive,
      sensitiveReasons: sensitive.reasons,
      isInternalOrRestricted: restricted.restricted,
      internalReason: restricted.reason,
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      eligible: false,
      reason: `External reputation lookups only support http: and https: URLs (got ${parsed.protocol}).`,
      hasSensitiveComponents: sensitive.hasSensitive,
      sensitiveReasons: sensitive.reasons,
      isInternalOrRestricted: restricted.restricted,
      internalReason: restricted.reason,
    };
  }

  if (parsed.hasEmbeddedCredentials) {
    return {
      eligible: false,
      reason:
        'URL contains embedded authentication credentials (@). External lookup is skipped to protect secrets and prevent authority confusion.',
      hasSensitiveComponents: true,
      sensitiveReasons: ['Embedded userinfo credentials in URL authority', ...sensitive.reasons],
      isInternalOrRestricted: restricted.restricted,
      internalReason: restricted.reason,
    };
  }

  if (restricted.restricted) {
    return {
      eligible: false,
      reason:
        restricted.reason ??
        'Internal, loopback, private IP, or cloud-metadata URLs cannot be transmitted to external threat providers.',
      hasSensitiveComponents: sensitive.hasSensitive,
      sensitiveReasons: sensitive.reasons,
      isInternalOrRestricted: true,
      internalReason: restricted.reason,
    };
  }

  if (sensitive.hasSensitive) {
    return {
      eligible: false,
      reason:
        'URL appears to carry sensitive parameters (e.g., access tokens, OTPs, session IDs, or personal identifiers). External lookup is skipped by default to avoid leaking private data; redacting parameters could alter URL meaning.',
      hasSensitiveComponents: true,
      sensitiveReasons: sensitive.reasons,
      isInternalOrRestricted: false,
      internalReason: null,
    };
  }

  return {
    eligible: true,
    reason: 'URL meets external lookup safety and privacy policy.',
    hasSensitiveComponents: false,
    sensitiveReasons: [],
    isInternalOrRestricted: false,
    internalReason: null,
  };
}
