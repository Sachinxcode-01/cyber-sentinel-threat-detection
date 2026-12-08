import { AUTH_CONFIG } from '@/config/auth.config';
import { AUTH_LOOP_DISALLOWED_TARGETS } from '@/config/routes.config';

const CONTROL_OR_WHITESPACE_REGEX = /[\u0000-\u001F\u007F]/;

function stripQueryAndHash(pathname: string): string {
  const qIndex = pathname.indexOf('?');
  const hIndex = pathname.indexOf('#');
  const cut =
    qIndex === -1 ? hIndex : hIndex === -1 ? qIndex : Math.min(qIndex, hIndex);
  return cut === -1 ? pathname : pathname.slice(0, cut);
}

/**
 * Validates and normalizes internal redirect targets to prevent open redirects,
 * protocol-relative redirects, backslash tricks, and authentication redirect loops.
 */
export function sanitizeRedirectPath(
  rawNext: string | null | undefined,
  fallback: string = AUTH_CONFIG.routes.defaultAuthenticatedDestination,
): string {
  if (!rawNext || typeof rawNext !== 'string') {
    return fallback;
  }

  const trimmed = rawNext.trim();
  if (!trimmed || trimmed.length > 512) {
    return fallback;
  }

  if (CONTROL_OR_WHITESPACE_REGEX.test(trimmed)) {
    return fallback;
  }

  // Must be a strict single-slash relative path; reject //, /\, schemes, or encoded slashes.
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    trimmed.includes('\\')
  ) {
    return fallback;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed, 'http://cybersentinel.local');
  } catch {
    return fallback;
  }

  if (parsed.origin !== 'http://cybersentinel.local') {
    return fallback;
  }

  const normalizedPathname = stripQueryAndHash(parsed.pathname);
  if (
    AUTH_LOOP_DISALLOWED_TARGETS.some(
      (disallowed) =>
        normalizedPathname === disallowed || normalizedPathname.startsWith(`${disallowed}/`),
    )
  ) {
    return fallback;
  }

  return `${parsed.pathname}${parsed.search}`;
}

export function buildLoginRedirectUrl(
  returnPath: string,
  options?: { reason?: string; status?: string },
): string {
  const safeNext = sanitizeRedirectPath(returnPath, '/dashboard');
  const params = new URLSearchParams();
  if (safeNext !== '/dashboard') {
    params.set('next', safeNext);
  }
  if (options?.reason) {
    params.set('reason', options.reason);
  }
  if (options?.status) {
    params.set('status', options.status);
  }
  const qs = params.toString();
  return qs ? `${AUTH_CONFIG.routes.login}?${qs}` : AUTH_CONFIG.routes.login;
}
