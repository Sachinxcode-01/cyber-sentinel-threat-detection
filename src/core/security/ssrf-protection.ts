import { inspectIpAndInternalHost } from '@/core/url/ip-address-inspector';

/**
 * Fixed allowlist of official, server-configured threat intelligence API hosts.
 * Submitted user URLs are NEVER used as outbound request destinations.
 */
export const ALLOWED_INTELLIGENCE_HOSTS = new Set<string>([
  'safebrowsing.googleapis.com',
  'urlhaus-api.abuse.ch',
  'mb-api.abuse.ch',
  'www.virustotal.com',
  'checkurl.phishtank.com',
  'otx.alienvault.com',
  'api.chainabuse.com',
  'rdap.verisign.com',
  'rdap.publicinterestregistry.org',
  'rdap.registry.in',
  'rdap.nic.io',
  'rdap.org',
]);

export interface OutboundTargetValidation {
  allowed: boolean;
  reason?: string;
}

/**
 * Validates that an outbound intelligence provider HTTP request only targets
 * an HTTPS endpoint on the fixed server allowlist.
 */
export function validateProviderOutboundUrl(endpointUrl: string): OutboundTargetValidation {
  let parsed: URL;
  try {
    parsed = new URL(endpointUrl);
  } catch {
    return { allowed: false, reason: 'Invalid provider endpoint URL.' };
  }

  if (parsed.protocol !== 'https:') {
    return { allowed: false, reason: 'Provider requests must use HTTPS.' };
  }

  if (parsed.username || parsed.password) {
    return { allowed: false, reason: 'Provider endpoint must not embed credentials.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_INTELLIGENCE_HOSTS.has(host)) {
    return { allowed: false, reason: `Host "${host}" is not on the approved provider allowlist.` };
  }

  const ipCheck = inspectIpAndInternalHost(host);
  if (ipCheck.isIp || ipCheck.isInternalOrRestricted) {
    return { allowed: false, reason: 'Provider host cannot resolve to an IP or internal address.' };
  }

  return { allowed: true };
}

/**
 * Classifies whether a submitted target host/URL must be rejected from external
 * reputation lookups because it references localhost, loopback, RFC1918 private,
 * link-local, cloud metadata, or alternate IP encodings.
 */
export function isRestrictedLookupTarget(hostname: string): {
  restricted: boolean;
  reason: string | null;
} {
  const inspection = inspectIpAndInternalHost(hostname);
  if (inspection.isInternalOrRestricted) {
    return {
      restricted: true,
      reason:
        inspection.explanation ??
        'Destination targets a loopback, private, link-local, or internal network address.',
    };
  }
  return { restricted: false, reason: null };
}

