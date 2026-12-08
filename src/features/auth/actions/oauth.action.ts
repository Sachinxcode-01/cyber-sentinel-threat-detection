'use server';

import { headers } from 'next/headers';
import { AUTH_CONFIG } from '@/config/auth.config';
import { getSafeAuthErrorMessage, mapSupabaseAuthError } from '@/core/auth/auth-errors';
import { sanitizeRedirectPath } from '@/core/auth/redirect-policy';
import { validateServerActionOrigin } from '@/core/security/csrf';
import { getTrustedActionOrigin } from '@/core/security/origin-validation';
import type { AuthActionResult } from '@/features/auth/types/auth.types';
import { createClient } from '@/lib/supabase/server';

export type OAuthProvider = 'google' | 'github';

/** Starts a Supabase OAuth flow for the specified provider with a validated callback path. */
export async function startOAuthAction(
  provider: OAuthProvider,
  input?: { next?: string },
): Promise<AuthActionResult<{ url: string }>> {
  const reqHeaders = await headers();
  if (!validateServerActionOrigin(reqHeaders)) {
    return {
      ok: false,
      code: 'csrf_rejected',
      message: 'Cross-site request was rejected. Refresh the page and try again.',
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
    const safeNext = sanitizeRedirectPath(input?.next);
    const origin = getTrustedActionOrigin(reqHeaders);
    const callbackUrl = `${origin}${AUTH_CONFIG.routes.callback}?next=${encodeURIComponent(safeNext)}`;

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: callbackUrl,
        ...(provider === 'google' ? { queryParams: { prompt: 'select_account' } } : {}),
      },
    });

    if (error || !data?.url) {
      const mapped = mapSupabaseAuthError(error ?? 'oauth_failed');
      return {
        ok: false,
        code: mapped.code,
        message: mapped.message,
      };
    }

    return {
      ok: true,
      data: { url: data.url },
    };
  } catch {
    return {
      ok: false,
      code: 'provider_unavailable',
      message: getSafeAuthErrorMessage('provider_unavailable'),
    };
  }
}

export async function startGitHubOAuthAction(input?: {
  next?: string;
}): Promise<AuthActionResult<{ url: string }>> {
  return startOAuthAction('github', input);
}
