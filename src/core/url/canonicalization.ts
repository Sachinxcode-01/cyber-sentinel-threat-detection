import { inspectIpAndInternalHost } from '@/core/url/ip-address-inspector';

/**
 * URL Canonicalization & Host-Suffix / Path-Prefix expression generation
 * per Google Safe Browsing API v5 specification.
 * Pure TypeScript — operates deterministically without network access.
 */

function stripTabCrLf(input: string): string {
  return input.replace(/[\t\r\n]/g, '');
}

function recursivePercentUnescape(input: string): string {
  let current = input;
  for (let i = 0; i < 8; i++) {
    let next = '';
    let changed = false;
    for (let idx = 0; idx < current.length; idx++) {
      if (current[idx] === '%' && idx + 2 < current.length) {
        const hex = current.slice(idx + 1, idx + 3);
        if (/^[0-9a-fA-F]{2}$/.test(hex)) {
          next += String.fromCharCode(Number.parseInt(hex, 16));
          idx += 2;
          changed = true;
          continue;
        }
      }
      next += current[idx];
    }
    current = next;
    if (!changed) break;
  }
  return current;
}

function normalizePath(pathname: string): string {
  if (!pathname) return '/';
  const collapsed = pathname.replace(/\/{2,}/g, '/');
  const segments = collapsed.split('/');
  const resolved: string[] = [];
  for (const seg of segments) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') {
      resolved.pop();
    } else {
      resolved.push(seg);
    }
  }
  let out = `/${resolved.join('/')}`;
  if (collapsed.endsWith('/') && !out.endsWith('/')) {
    out += '/';
  }
  return out || '/';
}

function percentEncodeMinimal(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code <= 0x20 || code >= 0x7f || input[i] === '#' || input[i] === '%') {
      out += `%${code.toString(16).toUpperCase().padStart(2, '0')}`;
    } else {
      out += input[i];
    }
  }
  return out;
}

export interface CanonicalizedUrl {
  canonicalUrl: string;
  canonicalHost: string;
  canonicalPath: string;
  query: string;
}

export function canonicalizeUrlForLookup(rawUrl: string): CanonicalizedUrl | null {
  try {
    let cleaned = stripTabCrLf(rawUrl.trim());
    cleaned = cleaned.replace(/^hxxps:\/\//i, 'https://').replace(/^hxxp:\/\//i, 'http://');
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(cleaned)) {
      cleaned = `http://${cleaned}`;
    }

    const hashIdx = cleaned.indexOf('#');
    if (hashIdx !== -1) {
      cleaned = cleaned.slice(0, hashIdx);
    }

    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }

    // Hostname normalization: unescape, collapse dots, lowercase, canonicalize IP if applicable
    let host = recursivePercentUnescape(parsed.hostname)
      .replace(/^\.+|\.+$/g, '')
      .replace(/\.{2,}/g, '.')
      .toLowerCase();

    const ipCheck = inspectIpAndInternalHost(host);
    if (ipCheck.isIp && ipCheck.canonicalIp) {
      host = ipCheck.version === 6 ? `[${ipCheck.canonicalIp}]` : ipCheck.canonicalIp;
    }

    const unescapedPath = recursivePercentUnescape(parsed.pathname || '/');
    const canonicalPath = percentEncodeMinimal(normalizePath(unescapedPath));
    const query = parsed.search ? parsed.search.slice(1) : '';
    const canonicalUrl = `${parsed.protocol}//${host}${canonicalPath}${query ? `?${query}` : ''}`;

    return {
      canonicalUrl,
      canonicalHost: host,
      canonicalPath,
      query,
    };
  } catch {
    return null;
  }
}

/**
 * Generates up to 30 Safe Browsing v5 host-suffix / path-prefix expressions
 * (up to 5 host suffixes x up to 6 path prefixes).
 */
export function buildHostSuffixPathPrefixExpressions(rawUrl: string): string[] {
  const canon = canonicalizeUrlForLookup(rawUrl);
  if (!canon) return [];

  const { canonicalHost, canonicalPath, query } = canon;
  const hostVariants: string[] = [canonicalHost];
  const isIp = inspectIpAndInternalHost(canonicalHost).isIp;

  if (!isIp) {
    const labels = canonicalHost.split('.').filter(Boolean);
    if (labels.length >= 2) {
      // Exact host plus up to 4 suffix variations ending with registrable-level 2+ labels
      const maxSuffixes = Math.min(4, labels.length - 1);
      for (let skip = labels.length - 5; skip < labels.length - 1; skip++) {
        if (skip <= 0) continue;
        const candidate = labels.slice(skip).join('.');
        if (!hostVariants.includes(candidate)) {
          hostVariants.push(candidate);
        }
        if (hostVariants.length >= maxSuffixes + 1) break;
      }
      const lastTwo = labels.slice(-2).join('.');
      if (!hostVariants.includes(lastTwo) && hostVariants.length < 5) {
        hostVariants.push(lastTwo);
      }
    }
  }

  const pathVariants: string[] = [];
  if (query) {
    pathVariants.push(`${canonicalPath}?${query}`);
  }
  pathVariants.push(canonicalPath);

  const slashParts = canonicalPath.split('/').filter(Boolean);
  for (let i = Math.min(slashParts.length - 1, 3); i >= 1; i--) {
    const prefix = `/${slashParts.slice(0, i).join('/')}/`;
    if (!pathVariants.includes(prefix)) {
      pathVariants.push(prefix);
    }
  }
  if (!pathVariants.includes('/')) {
    pathVariants.push('/');
  }

  const boundedHosts = hostVariants.slice(0, 5);
  const boundedPaths = pathVariants.slice(0, 6);
  const expressions: string[] = [];
  const seen = new Set<string>();

  for (const h of boundedHosts) {
    for (const p of boundedPaths) {
      const expr = `${h}${p}`;
      if (!seen.has(expr)) {
        seen.add(expr);
        expressions.push(expr);
      }
    }
  }

  return expressions.slice(0, 30);
}
