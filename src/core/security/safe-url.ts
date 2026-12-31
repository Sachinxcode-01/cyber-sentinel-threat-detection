import { inspectIpAndInternalHost } from '@/core/url/ip-address-inspector';

const DANGEROUS_SCHEMES = new Set([
  'javascript:',
  'data:',
  'vbscript:',
  'file:',
  'blob:',
  'intent:',
]);

/**
 * Validates that an external reference link uses only safe HTTPS/HTTP schemes.
 * Never opens, fetches, or probes user-submitted suspicious URLs.
 */
export function isSafeExternalHttpUrl(candidate: string): boolean {
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isDangerousUrlScheme(candidate: string): boolean {
  const trimmed = candidate.trim().toLowerCase();
  for (const scheme of DANGEROUS_SCHEMES) {
    if (trimmed.startsWith(scheme)) {
      return true;
    }
  }
  return false;
}

/**
 * Converts http:// and https:// (and already-defanged hxxp/hxxps) into
 * non-clickable defanged representations for display.
 */
export function defangUrl(rawUrl: string): string {
  return rawUrl
    .replace(/^https:\/\//i, 'hxxps://')
    .replace(/^http:\/\//i, 'hxxp://')
    .replace(/^(javascript|data|vbscript|file|intent):/i, '$1[colon]');
}

/**
 * Replaces http://, https://, and dangerous script schemes with inert non-clickable
 * representations without truncating the input text.
 */
export function defangText(input: string): string {
  return input
    .replace(/https?:\/\//gi, (match) =>
      match.toLowerCase().startsWith('https') ? 'hxxps://' : 'hxxp://',
    )
    .replace(/\b(javascript|data|vbscript):/gi, '$1[colon]');
}

/**
 * Produces a defanged preview string for potentially deceptive URLs so they are
 * never accidentally rendered as clickable hyperlinks.
 */
export function defangPreviewText(input: string, maxLength = 160): string {
  const clipped = input.length > maxLength ? `${input.slice(0, maxLength)}…` : input;
  return defangText(clipped);
}

export function isIpHostname(hostname: string): boolean {
  return inspectIpAndInternalHost(hostname).isIp;
}

/**
 * Identifies loopback, private RFC1918, link-local, or cloud-metadata hostnames
 * to support SSRF awareness and structural URL warnings.
 */
export function isPrivateOrInternalHost(hostname: string): boolean {
  return inspectIpAndInternalHost(hostname).isInternalOrRestricted;
}
