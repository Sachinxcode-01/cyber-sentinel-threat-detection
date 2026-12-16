import { beforeEach, describe, expect, it, vi } from 'vitest';

const headersMock = vi.fn();
const revalidatePathMock = vi.fn();

vi.mock('next/headers', () => ({
  headers: () => headersMock(),
}));

vi.mock('next/cache', () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

import { startGoogleOAuthAction } from '@/features/auth/actions/google-auth.action';
import { startGitHubOAuthAction } from '@/features/auth/actions/oauth.action';
import {
  completePasswordResetAction,
  requestPasswordResetAction,
  resendVerificationAction,
} from '@/features/auth/actions/password-recovery.action';
import {
  changePasswordAction,
  setAccountPasswordAction,
  verifyExistingAccountPasswordAction,
} from '@/features/account-settings/actions/settings.actions';
import { signInAction } from '@/features/auth/actions/sign-in.action';
import { signOutAction } from '@/features/auth/actions/sign-out.action';
import { signUpAction } from '@/features/auth/actions/sign-up.action';
import * as getCurrentUserModule from '@/core/auth/get-current-user';
import * as passwordUpdateService from '@/features/auth/services/password-update.server';
import * as supabaseServer from '@/lib/supabase/server';

function makeMockHeaders(ip = '198.51.100.1') {
  return new Headers({
    host: 'localhost:3000',
    origin: 'http://localhost:3000',
    'x-forwarded-for': ip,
  });
}

describe('Authentication Server Actions integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    headersMock.mockResolvedValue(makeMockHeaders());
  });

  it('signs in valid user, verifies identity via getUser(), and returns safe redirect path', async () => {
    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    const mockSupabase = {
      auth: {
        signInWithPassword: vi.fn().mockResolvedValue({
          data: { user: { id: 'user-1', email: 'analyst@example.com' } },
          error: null,
        }),
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'user-1',
              email: 'analyst@example.com',
              user_metadata: { full_name: 'Aarav Mehta' },
            },
          },
          error: null,
        }),
      },
      from: vi.fn().mockReturnValue({ upsert: upsertMock }),
    };

    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue(mockSupabase as never);

    const res = await signInAction({
      email: 'analyst@example.com',
      password: 'correct horse battery staple',
      next: '/profile',
    });

    expect(res).toEqual({ ok: true, data: { redirectTo: '/profile' } });
    expect(mockSupabase.auth.getUser).toHaveBeenCalledTimes(1);
    expect(upsertMock).toHaveBeenCalled();
  });

  it('returns safe non-enumerating error on invalid credentials', async () => {
    headersMock.mockResolvedValue(makeMockHeaders('198.51.100.2'));
    const mockSupabase = {
      auth: {
        signInWithPassword: vi.fn().mockResolvedValue({
          data: { user: null },
          error: { code: 'invalid_credentials', message: 'Invalid login credentials' },
        }),
      },
    };
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue(mockSupabase as never);

    const res = await signInAction({
      email: 'analyst@example.com',
      password: 'wrong-password-123',
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe('invalid_credentials');
      expect(res.message).not.toContain('Invalid login credentials');
    }
  });

  it('redirects email registration to verification page when confirmation is enabled', async () => {
    headersMock.mockResolvedValue(makeMockHeaders('198.51.100.3'));
    const mockSupabase = {
      auth: {
        signUp: vi.fn().mockResolvedValue({
          data: { session: null, user: { id: 'user-2' } },
          error: null,
        }),
      },
    };
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue(mockSupabase as never);

    const res = await signUpAction({
      fullName: 'Meera Nair',
      email: 'meera@example.com',
      password: 'strong passphrase 2027',
      confirmPassword: 'strong passphrase 2027',
      acceptedTerms: true,
      next: '/history',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.requiresEmailVerification).toBe(true);
      expect(res.data.redirectTo).toContain('/verify-email?email=meera%40example.com');
    }
  });

  it('prevents account enumeration on duplicate email signup', async () => {
    headersMock.mockResolvedValue(makeMockHeaders('198.51.100.4'));
    const mockSupabase = {
      auth: {
        signUp: vi.fn().mockResolvedValue({
          data: { session: null, user: null },
          error: { code: 'user_already_exists', message: 'User already registered' },
        }),
      },
    };
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue(mockSupabase as never);

    const res = await signUpAction({
      fullName: 'Existing User',
      email: 'existing@example.com',
      password: 'strong passphrase 2027',
      confirmPassword: 'strong passphrase 2027',
      acceptedTerms: true,
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.requiresEmailVerification).toBe(true);
    }
  });

  it('generates real Google OAuth URL via Supabase signInWithOAuth and handles unavailable provider', async () => {
    const mockSupabase = {
      auth: {
        signInWithOAuth: vi.fn().mockResolvedValue({
          data: { url: 'https://vvqrxjktuqwlhofayzqz.supabase.co/auth/v1/authorize?provider=google' },
          error: null,
        }),
      },
    };
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue(mockSupabase as never);

    const okRes = await startGoogleOAuthAction({ next: '/settings/account' });
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.data.url).toContain('provider=google');
    }
    expect(mockSupabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: {
        redirectTo: 'http://localhost:3000/auth/callback?next=%2Fsettings%2Faccount',
        queryParams: { prompt: 'select_account' },
      },
    });

    mockSupabase.auth.signInWithOAuth.mockResolvedValueOnce({
      data: { url: null },
      error: { code: 'unsupported_provider', message: 'Unsupported provider: google' },
    });
    const errRes = await startGoogleOAuthAction({ next: '/dashboard' });
    expect(errRes.ok).toBe(false);
    if (!errRes.ok) {
      expect(errRes.code).toBe('provider_unavailable');
    }
  });

  it('generates real GitHub OAuth URL via Supabase signInWithOAuth and handles unavailable provider', async () => {
    const mockSupabase = {
      auth: {
        signInWithOAuth: vi.fn().mockResolvedValue({
          data: { url: 'https://vvqrxjktuqwlhofayzqz.supabase.co/auth/v1/authorize?provider=github' },
          error: null,
        }),
      },
    };
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue(mockSupabase as never);

    const okRes = await startGitHubOAuthAction({ next: '/profile' });
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.data.url).toContain('provider=github');
    }
    expect(mockSupabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'github',
      options: {
        redirectTo: 'http://localhost:3000/auth/callback?next=%2Fprofile',
      },
    });

    mockSupabase.auth.signInWithOAuth.mockResolvedValueOnce({
      data: { url: null },
      error: { code: 'unsupported_provider', message: 'Unsupported provider: github' },
    });
    const errRes = await startGitHubOAuthAction({ next: '/dashboard' });
    expect(errRes.ok).toBe(false);
    if (!errRes.ok) {
      expect(errRes.code).toBe('provider_unavailable');
    }
  });

  it('returns generic enumeration-resistant message on password recovery request', async () => {
    headersMock.mockResolvedValue(makeMockHeaders('198.51.100.5'));
    const mockSupabase = {
      auth: {
        resetPasswordForEmail: vi.fn().mockResolvedValue({
          error: { message: 'User not found' },
        }),
      },
    };
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue(mockSupabase as never);

    const res = await requestPasswordResetAction({ email: 'unknown@example.com' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.message).toContain('If an account exists for this email address');
    }
  });

  it('rejects password reset without verified recovery session and signs out globally on completion', async () => {
    const mockSupabaseNoUser = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      },
    };
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue(mockSupabaseNoUser as never);

    const noSessionRes = await completePasswordResetAction({
      password: 'new strong passphrase 2027',
      confirmPassword: 'new strong passphrase 2027',
    });
    expect(noSessionRes.ok).toBe(false);
    if (!noSessionRes.ok) {
      expect(noSessionRes.code).toBe('invalid_recovery_session');
    }

    const mockSupabaseValid = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: 'user-1', email: 'analyst@example.com' } },
          error: null,
        }),
        updateUser: vi.fn().mockResolvedValue({ error: null }),
        signOut: vi.fn().mockResolvedValue({ error: null }),
      },
    };
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue(mockSupabaseValid as never);

    const okReset = await completePasswordResetAction({
      password: 'new strong passphrase 2027',
      confirmPassword: 'new strong passphrase 2027',
    });
    expect(okReset).toEqual({
      ok: true,
      data: { redirectTo: '/login?status=password_reset' },
    });
    expect(mockSupabaseValid.auth.signOut).toHaveBeenCalledWith({ scope: 'global' });
  });

  it('rejects cross-site sign-out and allows same-origin sign-out', async () => {
    headersMock.mockResolvedValueOnce(
      new Headers({
        host: 'localhost:3000',
        origin: 'https://evil.example',
        'sec-fetch-site': 'cross-site',
      }),
    );
    const rejected = await signOutAction('local');
    expect(rejected.ok).toBe(false);

    headersMock.mockResolvedValueOnce(makeMockHeaders('198.51.100.6'));
    const mockSupabase = {
      auth: { signOut: vi.fn().mockResolvedValue({ error: null }) },
    };
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue(mockSupabase as never);
    const ok = await signOutAction('global');
    expect(ok).toEqual({ ok: true });
    expect(mockSupabase.auth.signOut).toHaveBeenCalledWith({ scope: 'global' });
  });

  it('allows OAuth-only user without email password to set an account password and blocks users who already have one', async () => {
    headersMock.mockResolvedValue(makeMockHeaders('198.51.100.7'));

    vi.spyOn(getCurrentUserModule, 'getCurrentUser').mockResolvedValueOnce({
      id: 'oauth-github-1',
      email: 'dev@example.com',
      app_metadata: { provider: 'github', providers: ['github'] },
      identities: [{ provider: 'github' }],
    } as never);

    const updateUserMock = vi.fn().mockResolvedValue({ error: null });
    const signOutMock = vi.fn().mockResolvedValue({ error: null });
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValueOnce({
      auth: {
        updateUser: updateUserMock,
        signOut: signOutMock,
      },
    } as never);

    const okRes = await setAccountPasswordAction({
      password: 'strong github passphrase 2027',
      confirmPassword: 'strong github passphrase 2027',
    });

    expect(okRes.ok).toBe(true);
    expect(updateUserMock).toHaveBeenCalledWith({ password: 'strong github passphrase 2027' });
    expect(updateUserMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ has_password: true }),
      }),
    );
    expect(signOutMock).toHaveBeenCalledWith({ scope: 'others' });
    expect(revalidatePathMock).toHaveBeenCalledWith('/profile');
    expect(revalidatePathMock).toHaveBeenCalledWith('/dashboard');

    vi.spyOn(getCurrentUserModule, 'getCurrentUser').mockResolvedValueOnce({
      id: 'email-user-1',
      email: 'analyst@example.com',
      app_metadata: { provider: 'email', providers: ['email'] },
      identities: [{ provider: 'email' }],
    } as never);
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValueOnce({
      auth: { updateUser: vi.fn() },
    } as never);

    const alreadyHasPw = await setAccountPasswordAction({
      password: 'strong github passphrase 2027',
      confirmPassword: 'strong github passphrase 2027',
    });

    expect(alreadyHasPw.ok).toBe(false);
    if (!alreadyHasPw.ok) {
      expect(alreadyHasPw.code).toBe('validation_error');
    }
  });

  it('allows Google OAuth users with configured password to change password and sends confirmation email', async () => {
    headersMock.mockResolvedValue(makeMockHeaders('198.51.100.14'));

    vi.spyOn(getCurrentUserModule, 'getCurrentUser').mockResolvedValueOnce({
      id: 'oauth-google-pw',
      email: 'google.user@example.com',
      app_metadata: { provider: 'google', providers: ['google'], has_password: true },
      identities: [{ provider: 'google' }],
    } as never);

    const signInWithPasswordMock = vi.fn().mockResolvedValue({ error: null });
    const updateUserMock = vi.fn().mockResolvedValue({ error: null });
    const signOutMock = vi.fn().mockResolvedValue({ error: null });
    const notifySpy = vi
      .spyOn(passwordUpdateService, 'sendPasswordUpdatedNotification')
      .mockResolvedValueOnce(true);

    vi.spyOn(supabaseServer, 'createClient').mockResolvedValueOnce({
      auth: {
        signInWithPassword: signInWithPasswordMock,
        updateUser: updateUserMock,
        signOut: signOutMock,
      },
    } as never);

    const res = await changePasswordAction({
      currentPassword: 'old google passphrase 2027',
      newPassword: 'new google passphrase 2027',
      confirmPassword: 'new google passphrase 2027',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.message).toContain('confirmation email has been sent');
    }
    expect(signInWithPasswordMock).toHaveBeenCalledWith({
      email: 'google.user@example.com',
      password: 'old google passphrase 2027',
    });
    expect(updateUserMock).toHaveBeenCalledWith({ password: 'new google passphrase 2027' });
    expect(signOutMock).toHaveBeenCalledWith({ scope: 'others' });
    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        isInitialSetup: false,
      }),
    );
  });

  it('verifies an existing password for OAuth users and rejects an incorrect password', async () => {
    headersMock.mockResolvedValue(makeMockHeaders('198.51.100.15'));

    vi.spyOn(getCurrentUserModule, 'getCurrentUser').mockResolvedValueOnce({
      id: 'oauth-google-existing',
      email: 'google.existing@example.com',
      app_metadata: { provider: 'google', providers: ['google'] },
      identities: [{ provider: 'google' }],
    } as never);

    const signInMock = vi
      .fn()
      .mockResolvedValueOnce({ error: { code: 'invalid_credentials', message: 'Invalid login credentials' } });
    const updateUserMock = vi.fn().mockResolvedValue({ error: null });

    vi.spyOn(supabaseServer, 'createClient').mockResolvedValueOnce({
      auth: {
        signInWithPassword: signInMock,
        updateUser: updateUserMock,
      },
    } as never);

    const badRes = await verifyExistingAccountPasswordAction({
      currentPassword: 'wrong existing passphrase',
    });
    expect(badRes.ok).toBe(false);
    if (!badRes.ok) {
      expect(badRes.code).toBe('invalid_credentials');
      expect(badRes.fieldErrors?.currentPassword).toBe('Password is incorrect.');
    }
    expect(updateUserMock).not.toHaveBeenCalled();

    headersMock.mockResolvedValue(makeMockHeaders('198.51.100.16'));
    vi.spyOn(getCurrentUserModule, 'getCurrentUser').mockResolvedValueOnce({
      id: 'oauth-google-existing',
      email: 'google.existing@example.com',
      app_metadata: { provider: 'google', providers: ['google'] },
      identities: [{ provider: 'google' }],
    } as never);

    const okSignInMock = vi.fn().mockResolvedValueOnce({ error: null });
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValueOnce({
      auth: {
        signInWithPassword: okSignInMock,
        updateUser: updateUserMock,
      },
    } as never);

    const okRes = await verifyExistingAccountPasswordAction({
      currentPassword: 'valid existing passphrase 2027',
    });
    expect(okRes.ok).toBe(true);
    expect(okSignInMock).toHaveBeenCalledWith({
      email: 'google.existing@example.com',
      password: 'valid existing passphrase 2027',
    });
    expect(updateUserMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ has_password: true }),
      }),
    );
    expect(revalidatePathMock).toHaveBeenCalledWith('/dashboard');
  });

  it('enforces Cloudflare Turnstile siteverify on signInAction and signUpAction when configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
    vi.stubEnv('TURNSTILE_SECRET', '1x0000000000000000000000000000000AA');
    vi.stubEnv('TURNSTILE_HOSTNAMES', 'localhost');

    try {
      const signInWithPasswordMock = vi.fn();
      const signUpMock = vi.fn();
      vi.spyOn(supabaseServer, 'createClient').mockResolvedValue({
        auth: {
          signInWithPassword: signInWithPasswordMock,
          signUp: signUpMock,
        },
      } as never);

      headersMock.mockResolvedValue(makeMockHeaders('198.51.100.8'));
      const missingTokenSignIn = await signInAction({
        email: 'analyst@example.com',
        password: 'correct horse battery staple',
      });
      expect(missingTokenSignIn.ok).toBe(false);
      if (!missingTokenSignIn.ok) {
        expect(missingTokenSignIn.code).toBe('captcha_verification_failed');
      }
      expect(signInWithPasswordMock).not.toHaveBeenCalled();

      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: false, 'error-codes': ['invalid-input-response'] }),
          { status: 200 },
        ),
      );
      headersMock.mockResolvedValue(makeMockHeaders('198.51.100.9'));
      const rejectedSignUp = await signUpAction({
        fullName: 'Meera Nair',
        email: 'meera@example.com',
        password: 'strong passphrase 2027',
        confirmPassword: 'strong passphrase 2027',
        acceptedTerms: true,
        turnstileToken: 'bad-token',
      });
      expect(rejectedSignUp.ok).toBe(false);
      if (!rejectedSignUp.ok) {
        expect(rejectedSignUp.code).toBe('captcha_verification_failed');
      }
      expect(signUpMock).not.toHaveBeenCalled();

      fetchSpy.mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, action: 'signup', hostname: 'localhost' }),
          { status: 200 },
        ),
      );
      signUpMock.mockResolvedValueOnce({
        data: { session: null, user: { id: 'user-3' } },
        error: null,
      });
      headersMock.mockResolvedValue(makeMockHeaders('198.51.100.10'));
      const validSignUp = await signUpAction({
        fullName: 'Meera Nair',
        email: 'meera@example.com',
        password: 'strong passphrase 2027',
        confirmPassword: 'strong passphrase 2027',
        acceptedTerms: true,
        turnstileToken: 'valid-token',
      });
      expect(validSignUp.ok).toBe(true);
      expect(signUpMock).toHaveBeenCalledTimes(1);

      fetchSpy.mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, action: 'forgot-password', hostname: 'localhost' }),
          { status: 200 },
        ),
      );
      const resetPasswordForEmailMock = vi.fn().mockResolvedValue({ error: null });
      vi.spyOn(supabaseServer, 'createClient').mockResolvedValueOnce({
        auth: { resetPasswordForEmail: resetPasswordForEmailMock },
      } as never);
      headersMock.mockResolvedValue(makeMockHeaders('198.51.100.11'));
      const validReset = await requestPasswordResetAction({
        email: 'analyst@example.com',
        turnstileToken: 'valid-reset-token',
      });
      expect(validReset.ok).toBe(true);
      expect(resetPasswordForEmailMock).toHaveBeenCalledTimes(1);

      headersMock.mockResolvedValue(makeMockHeaders('198.51.100.12'));
      const resendMock = vi.fn();
      vi.spyOn(supabaseServer, 'createClient').mockResolvedValueOnce({
        auth: { resend: resendMock },
      } as never);
      const missingResendToken = await resendVerificationAction({
        email: 'analyst@example.com',
      });
      expect(missingResendToken.ok).toBe(false);
      if (!missingResendToken.ok) {
        expect(missingResendToken.code).toBe('captcha_verification_failed');
      }
      expect(resendMock).not.toHaveBeenCalled();

      fetchSpy.mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, action: 'resend-verification', hostname: 'localhost' }),
          { status: 200 },
        ),
      );
      resendMock.mockResolvedValueOnce({ error: null });
      vi.spyOn(supabaseServer, 'createClient').mockResolvedValueOnce({
        auth: { resend: resendMock },
      } as never);
      headersMock.mockResolvedValue(makeMockHeaders('198.51.100.13'));
      const validResend = await resendVerificationAction({
        email: 'analyst@example.com',
        turnstileToken: 'valid-resend-token',
      });
      expect(validResend.ok).toBe(true);
      expect(resendMock).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
