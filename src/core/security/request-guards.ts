/**
 * Shared API request security guards: client key extraction,
 * same-origin validation, and invisible honeypot spam detection.
 */

export function getClientIpKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim().slice(0, 64);
  return 'local-client';
}

function normalizeHostHeader(value: string | null): string {
  if (!value) return '';
  return value.split(',')[0]?.trim().toLowerCase() ?? '';
}

function isLoopbackHost(hostWithPort: string): boolean {
  const host = hostWithPort.replace(/:\d+$/, '');
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

/**
 * Verifies that if a browser-supplied Origin header is present on a mutating request,
 * it matches the target Host (allowing localhost <-> 127.0.0.1 equivalence for local dev/E2E).
 */
export function isSameOriginRequest(request: Request): boolean {
  const originHeader = request.headers.get('origin');
  if (!originHeader) return true;

  let originHost: string;
  try {
    originHost = new URL(originHeader).host.toLowerCase();
  } catch {
    return false;
  }

  const targetHost = normalizeHostHeader(
    request.headers.get('x-forwarded-host') ?? request.headers.get('host'),
  );
  if (!targetHost) {
    try {
      const urlHost = new URL(request.url).host.toLowerCase();
      return originHost === urlHost || (isLoopbackHost(originHost) && isLoopbackHost(urlHost));
    } catch {
      return false;
    }
  }

  if (originHost === targetHost) return true;
  if (isLoopbackHost(originHost) && isLoopbackHost(targetHost)) return true;
  return false;
}

/**
 * Detects automated bot submissions that populate invisible honeypot fields.
 */
export function hasTriggeredHoneypot(payload: unknown): boolean {
  if (typeof payload !== 'object' || payload === null) return false;
  const candidate = (payload as Record<string, unknown>).website;
  return typeof candidate === 'string' && candidate.trim().length > 0;
}
