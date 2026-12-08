import { getTrustedAppUrl } from '@/config/env.server';
import { isSameOriginRequest } from '@/core/security/request-guards';

function isLoopbackOrigin(origin: string): boolean {
  try {
    const host = new URL(origin).hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  } catch {
    return false;
  }
}

/**
 * Validates CSRF/origin integrity for state-changing API routes.
 */
export function validateApiCsrf(request: Request): { ok: true } | { ok: false; reason: string } {
  const secFetchSite = request.headers.get('sec-fetch-site')?.toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return { ok: false, reason: 'Cross-site request rejected.' };
  }

  if (!isSameOriginRequest(request)) {
    return { ok: false, reason: 'Origin header does not match target host.' };
  }

  const origin = request.headers.get('origin');
  if (origin) {
    const trusted = getTrustedAppUrl();
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const trustedHost = new URL(trusted).host.toLowerCase();
      if (originHost !== trustedHost && !isLoopbackOrigin(origin)) {
        const reqHost = request.headers.get('host')?.toLowerCase();
        if (!reqHost || originHost !== reqHost) {
          return { ok: false, reason: 'Untrusted request origin.' };
        }
      }
    } catch {
      return { ok: false, reason: 'Malformed Origin header.' };
    }
  }

  return { ok: true };
}

/**
 * Validates Origin/Host headers inside Next.js Server Actions using `headers()`.
 */
export function validateServerActionOrigin(requestHeaders: Headers): boolean {
  const secFetchSite = requestHeaders.get('sec-fetch-site')?.toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return false;
  }

  const origin = requestHeaders.get('origin');
  if (!origin) return true;

  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }

  const host = (requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host'))
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();
  if (host && originHost === host) return true;

  if (isLoopbackOrigin(origin) && (!host || isLoopbackOrigin(`http://${host}`))) {
    return true;
  }

  try {
    const trustedHost = new URL(getTrustedAppUrl()).host.toLowerCase();
    return originHost === trustedHost;
  } catch {
    return false;
  }
}
