import { describe, expect, it, vi } from 'vitest';
import {
  extractClientIpFromHeaders,
  getTurnstileSiteKey,
  isTurnstileEnabled,
  verifyTurnstileToken,
} from '@/core/security/turnstile';

describe('Cloudflare Turnstile verification helper', () => {
  it('treats Turnstile as disabled when neither site key nor secret is configured', async () => {
    const env = {};
    expect(isTurnstileEnabled(env)).toBe(false);
    expect(getTurnstileSiteKey(env)).toBeNull();

    const result = await verifyTurnstileToken({
      token: '',
      expectedAction: 'login',
      envSource: env,
    });
    expect(result).toEqual({ ok: true, skipped: true });
  });

  it('fails closed when enabled without secret or TURNSTILE_HOSTNAMES', async () => {
    expect(
      await verifyTurnstileToken({
        token: 'valid-looking-token',
        expectedAction: 'login',
        envSource: {
          NEXT_PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
        },
      }),
    ).toEqual({ ok: false, reason: 'misconfigured' });

    expect(
      await verifyTurnstileToken({
        token: 'valid-looking-token',
        expectedAction: 'login',
        envSource: {
          NEXT_PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
          TURNSTILE_SECRET: 'secret-value',
          TURNSTILE_HOSTNAMES: '',
        },
      }),
    ).toEqual({ ok: false, reason: 'misconfigured' });
  });

  it('rejects empty or oversized tokens before calling siteverify', async () => {
    const fetchMock = vi.fn();
    const env = {
      TURNSTILE_SECRET: 'secret-value',
      TURNSTILE_HOSTNAMES: 'localhost,127.0.0.1',
    };

    expect(
      await verifyTurnstileToken({
        token: '',
        expectedAction: 'login',
        envSource: env,
        fetchImpl: fetchMock as unknown as typeof fetch,
      }),
    ).toEqual({ ok: false, reason: 'missing_or_invalid_token' });

    expect(
      await verifyTurnstileToken({
        token: 'a'.repeat(2049),
        expectedAction: 'signup',
        envSource: env,
        fetchImpl: fetchMock as unknown as typeof fetch,
      }),
    ).toEqual({ ok: false, reason: 'missing_or_invalid_token' });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('validates success, expected action, and hostname via siteverify', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          action: 'signup',
          hostname: 'CyberSentinel.example',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const okRes = await verifyTurnstileToken({
      token: 'cf-token-123',
      expectedAction: 'signup',
      remoteIp: '203.0.113.10',
      envSource: {
        TURNSTILE_SECRET: 'secret-value',
        TURNSTILE_HOSTNAMES: 'cybersentinel.example',
      },
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(okRes).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    expect(init.method).toBe('POST');
    const body = init.body as URLSearchParams;
    expect(body.get('secret')).toBe('secret-value');
    expect(body.get('response')).toBe('cf-token-123');
    expect(body.get('remoteip')).toBe('203.0.113.10');
  });

  it('rejects action mismatches, hostname mismatches, non-2xx responses, and network errors', async () => {
    const env = {
      TURNSTILE_SECRET: 'secret-value',
      TURNSTILE_HOSTNAMES: 'cybersentinel.example',
    };

    const actionMismatch = await verifyTurnstileToken({
      token: 'tok',
      expectedAction: 'login',
      envSource: env,
      fetchImpl: vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ success: true, action: 'signup', hostname: 'cybersentinel.example' }),
          { status: 200 },
        ),
      ) as unknown as typeof fetch,
    });
    expect(actionMismatch).toEqual({ ok: false, reason: 'action_mismatch' });

    const hostMismatch = await verifyTurnstileToken({
      token: 'tok',
      expectedAction: 'login',
      envSource: env,
      fetchImpl: vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ success: true, action: 'login', hostname: 'evil.example' }),
          { status: 200 },
        ),
      ) as unknown as typeof fetch,
    });
    expect(hostMismatch).toEqual({ ok: false, reason: 'hostname_mismatch' });

    const upstreamFail = await verifyTurnstileToken({
      token: 'tok',
      expectedAction: 'login',
      envSource: env,
      fetchImpl: vi.fn().mockResolvedValue(
        new Response('error', { status: 502 }),
      ) as unknown as typeof fetch,
    });
    expect(upstreamFail).toEqual({ ok: false, reason: 'upstream_error' });

    const networkFail = await verifyTurnstileToken({
      token: 'tok',
      expectedAction: 'login',
      envSource: env,
      fetchImpl: vi.fn().mockRejectedValue(new Error('timeout')) as unknown as typeof fetch,
    });
    expect(networkFail).toEqual({ ok: false, reason: 'network_error' });
  });

  it('extracts client IP cleanly from headers', () => {
    expect(
      extractClientIpFromHeaders(new Headers({ 'x-forwarded-for': '198.51.100.1, 10.0.0.1' })),
    ).toBe('198.51.100.1');
    expect(extractClientIpFromHeaders(new Headers({ 'x-real-ip': '198.51.100.9' }))).toBe(
      '198.51.100.9',
    );
    expect(extractClientIpFromHeaders(new Headers())).toBeUndefined();
  });
});
