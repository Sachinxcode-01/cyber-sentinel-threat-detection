import { getTrustedAppUrl } from '@/config/env.server';
import { isSameOriginRequest } from '@/core/security/request-guards';

export { isSameOriginRequest };

function isLoopbackHost(hostWithPort: string): boolean {
  const host = hostWithPort.replace(/:\d+$/, '').toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

function getTrustedOrigins(): Map<string, string> {
  const origins = new Map<string, string>();
  const candidates = [
    getTrustedAppUrl(),
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ];

  for (const raw of candidates) {
    if (!raw) continue;
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        origins.set(parsed.host.toLowerCase(), parsed.origin);
      }
    } catch {
      // Ignore malformed env values.
    }
  }

  return origins;
}

/**
 * Resolves a trusted application origin for OAuth and email verification callbacks.
 * Never trusts arbitrary X-Forwarded-Host headers: only accepts hosts matching the
 * configured trusted app URLs or explicit loopback origins when safe.
 */
export function getTrustedCallbackOrigin(request: Request): string {
  const configuredOrigin = getTrustedAppUrl();
  let configuredUrl: URL;
  try {
    configuredUrl = new URL(configuredOrigin);
  } catch {
    configuredUrl = new URL('http://localhost:3000');
  }

  let requestUrl: URL;
  try {
    requestUrl = new URL(request.url);
  } catch {
    return configuredUrl.origin;
  }

  const trustedOrigins = getTrustedOrigins();
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim().toLowerCase();
  const hostHeader = request.headers.get('host')?.split(',')[0]?.trim().toLowerCase();
  const safeHost = hostHeader || requestUrl.host.toLowerCase();
  const trustedCandidate =
    forwardedHost && trustedOrigins.has(forwardedHost)
      ? forwardedHost
      : !forwardedHost
        ? safeHost
        : trustedOrigins.has(safeHost)
          ? safeHost
          : configuredUrl.host.toLowerCase();

  const matchedTrusted = trustedOrigins.get(trustedCandidate);
  if (matchedTrusted) {
    return matchedTrusted;
  }

  // Permit exact loopback hosts with their active port during local dev/start runs.
  if (
    (process.env.NODE_ENV !== 'production' || isLoopbackHost(configuredUrl.host)) &&
    isLoopbackHost(safeHost) &&
    (!forwardedHost || isLoopbackHost(forwardedHost))
  ) {
    const scheme = requestUrl.protocol === 'https:' ? 'https' : 'http';
    const activeLoopback = forwardedHost && isLoopbackHost(forwardedHost) ? forwardedHost : safeHost;
    return `${scheme}://${activeLoopback}`;
  }

  return configuredUrl.origin;
}

/**
 * Resolves a trusted callback origin from Server Action headers.
 */
export function getTrustedActionOrigin(requestHeaders: Headers): string {
  const configuredOrigin = getTrustedAppUrl();
  let configuredUrl: URL;
  try {
    configuredUrl = new URL(configuredOrigin);
  } catch {
    configuredUrl = new URL('http://localhost:3000');
  }

  const trustedOrigins = getTrustedOrigins();
  const originHeader = requestHeaders.get('origin');
  const hostHeader = (requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host'))
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();

  if (originHeader) {
    try {
      const parsedOrigin = new URL(originHeader);
      const matched = trustedOrigins.get(parsedOrigin.host.toLowerCase());
      if (matched) {
        return matched;
      }
      if (
        (process.env.NODE_ENV !== 'production' || isLoopbackHost(configuredUrl.host)) &&
        isLoopbackHost(parsedOrigin.host)
      ) {
        return parsedOrigin.origin;
      }
    } catch {
      // Fall back below.
    }
  }

  if (hostHeader) {
    const matched = trustedOrigins.get(hostHeader);
    if (matched) {
      return matched;
    }
    if (
      (process.env.NODE_ENV !== 'production' || isLoopbackHost(configuredUrl.host)) &&
      isLoopbackHost(hostHeader)
    ) {
      const proto = requestHeaders.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
      return `${proto}://${hostHeader}`;
    }
  }

  return configuredOrigin;
}

export function getRateLimitClientKey(requestHeaders: Headers): string {
  const forwarded = requestHeaders.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = requestHeaders.get('x-real-ip');
  if (realIp) return realIp.trim().slice(0, 64);
  return 'local-client';
}
