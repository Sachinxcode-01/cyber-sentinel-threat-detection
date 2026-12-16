import { readOptionalEnvValue } from '@/config/env-utils';

export type TurnstileAction = 'login' | 'signup' | 'forgot-password' | 'resend-verification';

export type TurnstileVerifyResult =
  | { ok: true; skipped?: boolean }
  | {
      ok: false;
      reason:
        | 'misconfigured'
        | 'missing_or_invalid_token'
        | 'verification_failed'
        | 'action_mismatch'
        | 'hostname_mismatch'
        | 'upstream_error'
        | 'network_error';
    };

const TURNSTILE_SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TURNSTILE_MAX_TOKEN_LENGTH = 2048;

export function getTurnstileSiteKey(
  envSource: Record<string, string | undefined> = process.env,
): string | null {
  return (
    readOptionalEnvValue(envSource, 'NEXT_PUBLIC_TURNSTILE_SITE_KEY') ??
    readOptionalEnvValue(envSource, 'CLOUDFLARE_TURNSTILE_SITE_KEY')
  );
}

export function getTurnstileSecretKey(
  envSource: Record<string, string | undefined> = process.env,
): string | null {
  return (
    readOptionalEnvValue(envSource, 'TURNSTILE_SECRET') ??
    readOptionalEnvValue(envSource, 'CLOUDFLARE_TURNSTILE_SECRET_KEY')
  );
}

export function getTurnstileExpectedHostnames(
  envSource: Record<string, string | undefined> = process.env,
): Set<string> {
  return new Set(
    (envSource.TURNSTILE_HOSTNAMES ?? '')
      .split(',')
      .map((hostname) => hostname.trim().toLowerCase())
      .filter(Boolean),
  );
}

/**
 * Turnstile protection is active whenever either a site key or secret key is configured.
 * If only one side is configured, verification fails closed to prevent silent bypasses.
 */
export function isTurnstileEnabled(
  envSource: Record<string, string | undefined> = process.env,
): boolean {
  return getTurnstileSiteKey(envSource) !== null || getTurnstileSecretKey(envSource) !== null;
}

export function extractClientIpFromHeaders(requestHeaders: Headers): string | undefined {
  const forwarded = requestHeaders.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = requestHeaders.get('x-real-ip')?.trim();
  return realIp || undefined;
}

/**
 * Verifies a Cloudflare Turnstile response token server-side via Siteverify.
 * Requires success === true, exact expected action, and an approved frontend hostname.
 */
export async function verifyTurnstileToken(params: {
  token: string | undefined | null;
  expectedAction: TurnstileAction;
  remoteIp?: string;
  envSource?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<TurnstileVerifyResult> {
  const envSource = params.envSource ?? process.env;
  if (!isTurnstileEnabled(envSource)) {
    return { ok: true, skipped: true };
  }

  const secret = getTurnstileSecretKey(envSource);
  const expectedHostnames = getTurnstileExpectedHostnames(envSource);
  if (!secret || expectedHostnames.size === 0) {
    return { ok: false, reason: 'misconfigured' };
  }

  if (
    typeof params.token !== 'string' ||
    params.token.length === 0 ||
    params.token.length > TURNSTILE_MAX_TOKEN_LENGTH
  ) {
    return { ok: false, reason: 'missing_or_invalid_token' };
  }

  const fetchFn = params.fetchImpl ?? fetch;

  try {
    const response = await fetchFn(TURNSTILE_SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        secret,
        response: params.token,
        ...(params.remoteIp ? { remoteip: params.remoteIp } : {}),
      }),
    });

    if (!response.ok) {
      return { ok: false, reason: 'upstream_error' };
    }

    const result = (await response.json()) as {
      success?: unknown;
      action?: unknown;
      hostname?: unknown;
    };

    if (result.success !== true) {
      return { ok: false, reason: 'verification_failed' };
    }
    if (result.action !== params.expectedAction) {
      return { ok: false, reason: 'action_mismatch' };
    }
    if (
      typeof result.hostname !== 'string' ||
      !expectedHostnames.has(result.hostname.toLowerCase())
    ) {
      return { ok: false, reason: 'hostname_mismatch' };
    }

    return { ok: true };
  } catch {
    return { ok: false, reason: 'network_error' };
  }
}
