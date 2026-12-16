'use server';

import { headers } from 'next/headers';
import { getSafeAuthErrorMessage, mapSupabaseAuthError } from '@/core/auth/auth-errors';
import { sanitizeRedirectPath } from '@/core/auth/redirect-policy';
import { validateServerActionOrigin } from '@/core/security/csrf';
import { getRateLimitClientKey } from '@/core/security/origin-validation';
import { authSignInRateLimiter } from '@/core/security/rate-limit';
import {
  extractClientIpFromHeaders,
  verifyTurnstileToken,
} from '@/core/security/turnstile';
import { loginSchema } from '@/features/auth/schemas/login.schema';
import { ensureUserProfileAndPreferences } from '@/features/auth/services/profile-init.server';
import type { AuthActionResult } from '@/features/auth/types/auth.types';
import { createClient } from '@/lib/supabase/server';

export async function signInAction(input: {
  email: string;
  password: string;
  next?: string;
  turnstileToken?: string;
}): Promise<AuthActionResult<{ redirectTo: string }>> {
  const reqHeaders = await headers();
  if (!validateServerActionOrigin(reqHeaders)) {
    return {
      ok: false,
      code: 'csrf_rejected',
      message: 'Cross-site request was rejected. Refresh the page and try again.',
    };
  }

  const rate = authSignInRateLimiter.check(getRateLimitClientKey(reqHeaders));
  if (!rate.allowed) {
    return {
      ok: false,
      code: 'rate_limited',
      message: getSafeAuthErrorMessage('rate_limited'),
    };
  }

  const parsed = loginSchema.safeParse(input);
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

  const turnstileCheck = await verifyTurnstileToken({
    token: input.turnstileToken,
    expectedAction: 'login',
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
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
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

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    const verifiedUser = !userError && user ? user : data.user;
    if (!verifiedUser) {
      return {
        ok: false,
        code: 'invalid_credentials',
        message: getSafeAuthErrorMessage('invalid_credentials'),
      };
    }

    await ensureUserProfileAndPreferences(supabase, verifiedUser);

    return {
      ok: true,
      data: {
        redirectTo: sanitizeRedirectPath(parsed.data.next),
      },
    };
  } catch {
    return {
      ok: false,
      code: 'network_error',
      message: getSafeAuthErrorMessage('network_error'),
    };
  }
}
