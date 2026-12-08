import { getTrustedAppUrl } from '@/config/env.server';
import { isSameOriginRequest } from '@/core/security/request-guards';

export { isSameOriginRequest };

function isLoopbackHost(hostWithPort: string): boolean {
  const host = hostWithPort.replace(/:\d+$/, '').toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

/**
 * Resolves a trusted application origin for OAuth and email verification callbacks.
 * Never trusts arbitrary X-Forwarded-Host headers: only accepts hosts matching the
 * configured trusted app URL or explicit loopback development origins.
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

  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim().toLowerCase();
  const hostHeader = request.headers.get('host')?.split(',')[0]?.trim().toLowerCase();
  const candidateHost = forwardedHost || hostHeader || requestUrl.host.toLowerCase();

  // In non-production development/test runs, permit exact loopback hosts with their port.
  if (process.env.NODE_ENV !== 'production' && isLoopbackHost(candidateHost)) {
    const scheme = requestUrl.protocol === 'https:' ? 'https' : 'http';
    return `${scheme}://${candidateHost}`;
  }

  // Only allow the candidate host when it explicitly matches the configured trusted host.
  if (candidateHost === configuredUrl.host.toLowerCase()) {
    return configuredUrl.origin;
  }

  return configuredUrl.origin;
}

/**
 * Resolves a trusted callback origin from Server Action headers.
 */
export function getTrustedActionOrigin(requestHeaders: Headers): string {
  const configuredOrigin = getTrustedAppUrl();
  const originHeader = requestHeaders.get('origin');
  const hostHeader = (requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host'))
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();

  if (originHeader) {
    try {
      const parsedOrigin = new URL(originHeader);
      if (process.env.NODE_ENV !== 'production' && isLoopbackHost(parsedOrigin.host)) {
        return parsedOrigin.origin;
      }
      if (parsedOrigin.host.toLowerCase() === new URL(configuredOrigin).host.toLowerCase()) {
        return configuredOrigin;
      }
    } catch {
      // Fall back to configuredOrigin below.
    }
  }

  if (process.env.NODE_ENV !== 'production' && hostHeader && isLoopbackHost(hostHeader)) {
    const proto = requestHeaders.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
    return `${proto}://${hostHeader}`;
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
