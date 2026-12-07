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
 * Produces a defanged preview string for potentially deceptive URLs so they are
 * never accidentally rendered as clickable hyperlinks.
 */
export function defangPreviewText(input: string, maxLength = 160): string {
  const clipped = input.length > maxLength ? `${input.slice(0, maxLength)}…` : input;
  return clipped
    .replace(/https?:\/\//gi, (match) =>
      match.toLowerCase().startsWith('https') ? 'hxxps://' : 'hxxp://',
    )
    .replace(/\b(javascript|data|vbscript):/gi, '$1[colon]');
}

const IPV4_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

export function isIpHostname(hostname: string): boolean {
  const cleaned = hostname.replace(/^\[|\]$/g, '');
  if (IPV4_RE.test(cleaned)) {
    const parts = cleaned.split('.').map(Number);
    return parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255);
  }
  return cleaned.includes(':');
}

/**
 * Identifies loopback, private RFC1918, link-local, or cloud-metadata hostnames
 * to support SSRF awareness and structural URL warnings.
 */
export function isPrivateOrInternalHost(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower === '::1' ||
    lower === '0:0:0:0:0:0:0:1'
  ) {
    return true;
  }

  const ipv4Match = IPV4_RE.exec(lower);
  if (!ipv4Match) return false;

  const a = Number(ipv4Match[1]);
  const b = Number(ipv4Match[2]);
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}
