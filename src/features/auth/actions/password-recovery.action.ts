'use server';

import { headers } from 'next/headers';
import { AUTH_CONFIG } from '@/config/auth.config';
import { getSafeAuthErrorMessage, mapSupabaseAuthError } from '@/core/auth/auth-errors';
import { getCurrentUser } from '@/core/auth/get-current-user';
import { RECOVERY_SESSION_POLICY } from '@/core/auth/session-policy';
import { validateServerActionOrigin } from '@/core/security/csrf';
import {
  getRateLimitClientKey,
  getTrustedActionOrigin,
} from '@/core/security/origin-validation';
import {
  authRecoveryRateLimiter,
  authVerificationResendRateLimiter,
} from '@/core/security/rate-limit';
import {
  extractClientIpFromHeaders,
  verifyTurnstileToken,
} from '@/core/security/turnstile';
import {
  forgotPasswordSchema,
  resendVerificationSchema,
  resetPasswordSchema,
} from '@/features/auth/schemas/password.schema';
import {
  markPasswordConfiguredOnUser,
  sendPasswordUpdatedNotification,
} from '@/features/auth/services/password-update.server';
import type { AuthActionResult } from '@/features/auth/types/auth.types';
import { createClient } from '@/lib/supabase/server';

const GENERIC_RECOVERY_MESSAGE =
  'If an account exists for this email address, password reset instructions will be sent.';

const GENERIC_RESEND_MESSAGE =
  'If an unverified account exists for this email address, a confirmation link has been sent.';

export async function requestPasswordResetAction(input: {
  email: string;
  turnstileToken?: string;
}): Promise<AuthActionResult<{ message: string }>> {
  const reqHeaders = await headers();
  if (!validateServerActionOrigin(reqHeaders)) {
    return {
      ok: false,
      code: 'csrf_rejected',
      message: 'Cross-site request was rejected. Refresh the page and try again.',
    };
  }

  const rate = authRecoveryRateLimiter.check(getRateLimitClientKey(reqHeaders));
  if (!rate.allowed) {
    return {
      ok: false,
      code: 'rate_limited',
      message: getSafeAuthErrorMessage('rate_limited'),
    };
  }

  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'validation_error',
      message: parsed.error.issues[0]?.message ?? 'Enter a valid email address.',
      fieldErrors: { email: parsed.error.issues[0]?.message ?? 'Enter a valid email address.' },
    };
  }

  const turnstileCheck = await verifyTurnstileToken({
    token: input.turnstileToken,
    expectedAction: 'forgot-password',
    remoteIp: extractClientIpFromHeaders(reqHeaders),
  });
  if (!turnstileCheck.ok) {
    return {
      ok: false,
      code: 'captcha_verification_failed',
      message: getSafeAuthErrorMessage('captcha_verification_failed'),
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false,
      code: 'supabase_not_configured',
      message: getSafeAuthErrorMessage('supabase_not_configured'),
    };
  }

  try {
    const origin = getTrustedActionOrigin(reqHeaders);
    const recoveryCallbackUrl = `${origin}${AUTH_CONFIG.routes.callback}?next=${encodeURIComponent(AUTH_CONFIG.routes.resetPassword)}`;

    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: recoveryCallbackUrl,
    });

    if (error) {
      const mapped = mapSupabaseAuthError(error);
      if (mapped.code === 'rate_limited') {
        return {
          ok: false,
          code: 'rate_limited',
          message: mapped.message,
        };
      }
    }

    // Account-enumeration-resistant response regardless of whether the address is registered.
    return {
      ok: true,
      data: { message: GENERIC_RECOVERY_MESSAGE },
    };
  } catch {
    return {
      ok: true,
      data: { message: GENERIC_RECOVERY_MESSAGE },
    };
  }
}

export async function resendVerificationAction(input: {
  email: string;
  turnstileToken?: string;
}): Promise<AuthActionResult<{ message: string }>> {
  const reqHeaders = await headers();
  if (!validateServerActionOrigin(reqHeaders)) {
    return {
      ok: false,
      code: 'csrf_rejected',
      message: 'Cross-site request was rejected. Refresh the page and try again.',
    };
  }

  const rate = authVerificationResendRateLimiter.check(getRateLimitClientKey(reqHeaders));
  if (!rate.allowed) {
    return {
      ok: false,
      code: 'rate_limited',
      message: getSafeAuthErrorMessage('rate_limited'),
    };
  }

  const parsed = resendVerificationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'validation_error',
      message: parsed.error.issues[0]?.message ?? 'Enter a valid email address.',
    };
  }

  const turnstileCheck = await verifyTurnstileToken({
    token: input.turnstileToken,
    expectedAction: 'resend-verification',
    remoteIp: extractClientIpFromHeaders(reqHeaders),
  });
  if (!turnstileCheck.ok) {
    return {
      ok: false,
      code: 'captcha_verification_failed',
      message: getSafeAuthErrorMessage('captcha_verification_failed'),
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false,
      code: 'supabase_not_configured',
      message: getSafeAuthErrorMessage('supabase_not_configured'),
    };
  }

  try {
    const origin = getTrustedActionOrigin(reqHeaders);
    const emailRedirectTo = `${origin}${AUTH_CONFIG.routes.callback}?next=/dashboard`;

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: parsed.data.email,
      options: { emailRedirectTo },
    });

    if (error) {
      const mapped = mapSupabaseAuthError(error);
      if (mapped.code === 'rate_limited') {
        return {
          ok: false,
          code: 'rate_limited',
          message: mapped.message,
        };
      }
    }

    return {
      ok: true,
      data: { message: GENERIC_RESEND_MESSAGE },
    };
  } catch {
    return {
      ok: true,
      data: { message: GENERIC_RESEND_MESSAGE },
    };
  }
}

export async function completePasswordResetAction(input: {
  password: string;
  confirmPassword: string;
}): Promise<AuthActionResult<{ redirectTo: string }>> {
  const reqHeaders = await headers();
  if (!validateServerActionOrigin(reqHeaders)) {
    return {
      ok: false,
      code: 'csrf_rejected',
      message: 'Cross-site request was rejected. Refresh the page and try again.',
    };
  }

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      ok: false,
      code: 'validation_error',
      message: parsed.error.issues[0]?.message ?? 'Please review the highlighted fields.',
      fieldErrors,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false,
      code: 'supabase_not_configured',
      message: getSafeAuthErrorMessage('supabase_not_configured'),
    };
  }

  // Require an authenticated recovery session verified by Supabase Auth.
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      code: 'invalid_recovery_session',
      message: getSafeAuthErrorMessage('invalid_recovery_session'),
    };
  }

  try {
    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (error) {
      const mapped = mapSupabaseAuthError(error);
      return {
        ok: false,
        code: mapped.code,
        message: mapped.message,
      };
    }

    const updatedAtIso = new Date().toISOString();
    await markPasswordConfiguredOnUser(supabase, user, updatedAtIso);
    await sendPasswordUpdatedNotification({
      user,
      appUrl: getTrustedActionOrigin(reqHeaders),
      updatedAtIso,
      isInitialSetup: false,
    });

    if (RECOVERY_SESSION_POLICY.signOutAfterPasswordReset) {
      await supabase.auth.signOut({ scope: 'global' });
    }

    return {
      ok: true,
      data: { redirectTo: RECOVERY_SESSION_POLICY.postResetRedirect },
    };
  } catch {
    return {
      ok: false,
      code: 'network_error',
      message: getSafeAuthErrorMessage('network_error'),
    };
  }
}
