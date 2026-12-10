import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextResponse } from 'next/server';
import { GET as callbackGet } from '@/app/auth/callback/route';
import { GET as confirmGet } from '@/app/auth/confirm/route';
import HomePage from '@/app/page';
import { getTrustedCallbackOrigin } from '@/core/security/origin-validation';
import * as supabaseServer from '@/lib/supabase/server';

describe('OAuth callback and email confirmation routes', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('handles /auth/callback OAuth denial without reflecting raw error strings', async () => {
    const res = await callbackGet(
      new Request('http://localhost:3000/auth/callback?error=access_denied&error_description=User+denied'),
    );
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('http://localhost:3000/auth-error?code=oauth_cancelled');
    expect(res.headers.get('cache-control')).toContain('no-store');
  });

  it('handles missing authorization code in /auth/callback', async () => {
    const res = await callbackGet(new Request('http://localhost:3000/auth/callback'));
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('http://localhost:3000/auth-error?code=missing_auth_code');
  });

  it('exchanges PKCE code, initializes profile, prevents open redirect & host poisoning', async () => {
    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    const mockSupabase = {
      auth: {
        exchangeCodeForSession: vi.fn().mockResolvedValue({ error: null }),
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'oauth-user-1',
              email: 'google.user@example.com',
              user_metadata: { full_name: 'Google Analyst' },
            },
          },
          error: null,
        }),
      },
      from: vi.fn().mockReturnValue({ upsert: upsertMock }),
    };

    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue(mockSupabase as never);

    const res = await callbackGet(
      new Request('https://cybersentinel.in/auth/callback?code=pkce-code&next=//evil.example', {
        headers: {
          host: 'cybersentinel.in',
          'x-forwarded-host': 'attacker.example',
        },
      }),
    );

    expect(res.status).toBe(307);
    const location = res.headers.get('location') ?? '';
    expect(location).not.toContain('attacker.example');
    expect(location).not.toContain('evil.example');
    expect(location.endsWith('/dashboard')).toBe(true);
    expect(upsertMock).toHaveBeenCalled();
  });

  it('verifies email confirmation and password recovery tokens via /auth/confirm', async () => {
    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    const mockSupabase = {
      auth: {
        verifyOtp: vi.fn().mockResolvedValue({ error: null }),
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: 'user-otp-1', email: 'otp@example.com', user_metadata: {} } },
          error: null,
        }),
      },
      from: vi.fn().mockReturnValue({ upsert: upsertMock }),
    };
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue(mockSupabase as never);

    const recoveryRes = await confirmGet(
      new Request('http://localhost:3000/auth/confirm?token_hash=hash123&type=recovery'),
    );
    expect(recoveryRes.status).toBe(307);
    expect(recoveryRes.headers.get('location')).toBe('http://localhost:3000/reset-password');

    const invalidRes = await confirmGet(
      new Request('http://localhost:3000/auth/confirm?token_hash=hash123&type=invalid_type'),
    );
    expect(invalidRes.status).toBe(307);
    expect(invalidRes.headers.get('location')).toBe('http://localhost:3000/auth-error?code=expired_link');

    const signupEmailRes = await confirmGet(
      new Request('http://localhost:3000/auth/confirm?token_hash=hash123&type=email&next=/dashboard'),
    );
    expect(signupEmailRes.status).toBe(307);
    expect(signupEmailRes.headers.get('location')).toBe('http://localhost:3000/dashboard');

    const magicLinkRes = await confirmGet(
      new Request('http://localhost:3000/auth/confirm?token_hash=hash123&type=magiclink&next=/scan'),
    );
    expect(magicLinkRes.status).toBe(307);
    expect(magicLinkRes.headers.get('location')).toBe('http://localhost:3000/scan');

    const emailChangeUpdatedRes = await confirmGet(
      new Request('http://localhost:3000/auth/confirm?token_hash=hash123&type=email_change'),
    );
    expect(emailChangeUpdatedRes.status).toBe(307);
    expect(emailChangeUpdatedRes.headers.get('location')).toBe(
      'http://localhost:3000/settings/account?status=email_updated',
    );
  });

  it('routes partial secure email change confirmation to ?status=email_pending', async () => {
    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    const mockSupabase = {
      auth: {
        verifyOtp: vi.fn().mockResolvedValue({ error: null }),
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'user-otp-2',
              email: 'old@example.com',
              new_email: 'new@example.com',
              user_metadata: {},
            },
          },
          error: null,
        }),
      },
      from: vi.fn().mockReturnValue({ upsert: upsertMock }),
    };
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue(mockSupabase as never);

    const pendingRes = await confirmGet(
      new Request('http://localhost:3000/auth/confirm?token_hash=hash456&type=email_change'),
    );
    expect(pendingRes.status).toBe(307);
    expect(pendingRes.headers.get('location')).toBe(
      'http://localhost:3000/settings/account?status=email_pending',
    );
  });

  it('forwards OAuth callback query params hitting root / to /auth/callback instead of dropping code', async () => {
    await expect(
      HomePage({ searchParams: Promise.resolve({ code: 'pkce-fallback-code', next: '/dashboard' }) }),
    ).rejects.toMatchObject({
      digest: expect.stringContaining('NEXT_REDIRECT;replace;/auth/callback?code=pkce-fallback-code&next=%2Fdashboard'),
    });

    const landingElement = await HomePage({ searchParams: Promise.resolve({}) });
    expect(landingElement).toBeTruthy();
  });

  it('attaches pending Supabase SSR cookies directly to redirect responses and preserves active loopback origin', () => {
    const redirectRes = NextResponse.redirect('http://localhost:3105/dashboard');
    supabaseServer.applyPendingCookies(redirectRes, [
      { name: 'sb-project-auth-token', value: 'verified-session', options: { path: '/', httpOnly: true } },
    ]);
    expect(redirectRes.cookies.get('sb-project-auth-token')?.value).toBe('verified-session');

    const prevEnv = process.env.NODE_ENV;
    vi.stubEnv('NODE_ENV', 'production');
    try {
      const loopbackReq = new Request('http://localhost:3105/auth/callback?code=123', {
        headers: { host: 'localhost:3105' },
      });
      expect(getTrustedCallbackOrigin(loopbackReq)).toBe('http://localhost:3105');

      const poisonedLoopback = new Request('http://localhost:3105/auth/callback?code=123', {
        headers: { host: 'localhost:3105', 'x-forwarded-host': 'evil.example' },
      });
      expect(getTrustedCallbackOrigin(poisonedLoopback)).not.toContain('evil.example');
    } finally {
      vi.stubEnv('NODE_ENV', prevEnv ?? 'test');
    }
  });
});
