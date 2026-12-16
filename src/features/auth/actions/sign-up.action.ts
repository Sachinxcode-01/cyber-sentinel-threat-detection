'use server';

import { headers } from 'next/headers';
import { AUTH_CONFIG } from '@/config/auth.config';
import { getSafeAuthErrorMessage, mapSupabaseAuthError } from '@/core/auth/auth-errors';
import { sanitizeRedirectPath } from '@/core/auth/redirect-policy';
import { validateServerActionOrigin } from '@/core/security/csrf';
import {
  getRateLimitClientKey,
  getTrustedActionOrigin,
} from '@/core/security/origin-validation';
import { authSignUpRateLimiter } from '@/core/security/rate-limit';
import {
  extractClientIpFromHeaders,
  verifyTurnstileToken,
} from '@/core/security/turnstile';
import { registerSchema } from '@/features/auth/schemas/register.schema';
import { ensureUserProfileAndPreferences } from '@/features/auth/services/profile-init.server';
import { sendWelcomeEmailIfEligible } from '@/features/auth/services/welcome-email.server';
import type { AuthActionResult } from '@/features/auth/types/auth.types';
import { createClient } from '@/lib/supabase/server';

export async function signUpAction(input: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
  next?: string;
  turnstileToken?: string;
}): Promise<
  AuthActionResult<{
    requiresEmailVerification: boolean;
    redirectTo: string;
  }>
> {
  const reqHeaders = await headers();
  if (!validateServerActionOrigin(reqHeaders)) {
    return {
      ok: false,
      code: 'csrf_rejected',
      message: 'Cross-site request was rejected. Refresh the page and try again.',
    };
  }

  const rate = authSignUpRateLimiter.check(getRateLimitClientKey(reqHeaders));
  if (!rate.allowed) {
    return {
      ok: false,
      code: 'rate_limited',
      message: getSafeAuthErrorMessage('rate_limited'),
    };
  }

  const parsed = registerSchema.safeParse(input);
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
    expectedAction: 'signup',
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
    const safeNext = sanitizeRedirectPath(parsed.data.next);
    const origin = getTrustedActionOrigin(reqHeaders);
    const emailRedirectTo = `${origin}${AUTH_CONFIG.routes.callback}?next=${encodeURIComponent(safeNext)}`;

    // Never pass client-supplied roles or privilege metadata into signUp options.data.
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo,
        data: {
          full_name: parsed.data.fullName,
        },
      },
    });

    if (error) {
      const mapped = mapSupabaseAuthError(error);
      // Guard against account enumeration on duplicate signups: return verification instructions.
      if (mapped.code === 'email_in_use') {
        return {
          ok: true,
          data: {
            requiresEmailVerification: true,
            redirectTo: `${AUTH_CONFIG.routes.verifyEmail}?email=${encodeURIComponent(parsed.data.email)}`,
          },
        };
      }
      return {
        ok: false,
        code: mapped.code,
        message: mapped.message,
      };
    }

    // Only treat as authenticated if Supabase returned a session and getUser() verifies it.
    if (data.session) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        await ensureUserProfileAndPreferences(supabase, user);
        await sendWelcomeEmailIfEligible(supabase, user, {
          isExplicitSignup: true,
          appUrl: origin,
        });
        return {
          ok: true,
          data: {
            requiresEmailVerification: false,
            redirectTo: safeNext,
          },
        };
      }
    }

    return {
      ok: true,
      data: {
        requiresEmailVerification: true,
        redirectTo: `${AUTH_CONFIG.routes.verifyEmail}?email=${encodeURIComponent(parsed.data.email)}`,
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
