import { NextResponse } from 'next/server';
import { AUTH_CONFIG } from '@/config/auth.config';
import { mapSupabaseAuthError } from '@/core/auth/auth-errors';
import { sanitizeRedirectPath } from '@/core/auth/redirect-policy';
import { SESSION_CACHE_HEADERS } from '@/core/auth/session-policy';
import { getTrustedCallbackOrigin } from '@/core/security/origin-validation';
import { ensureUserProfileAndPreferences } from '@/features/auth/services/profile-init.server';
import { sendWelcomeEmailIfEligible } from '@/features/auth/services/welcome-email.server';
import {
  applyPendingCookies,
  createClient,
  type PendingCookie,
} from '@/lib/supabase/server';

export { sanitizeRedirectPath };

function redirectWithNoStore(
  url: string,
  pendingCookies: readonly PendingCookie[] = [],
): NextResponse {
  const response = NextResponse.redirect(url, {
    headers: { ...SESSION_CACHE_HEADERS },
  });
  return applyPendingCookies(response, pendingCookies);
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const oauthErrorCode = requestUrl.searchParams.get('error');
  const oauthErrorDesc = requestUrl.searchParams.get('error_description');
  const nextRaw = requestUrl.searchParams.get('next');
  const nextPath =
    nextRaw === AUTH_CONFIG.routes.resetPassword
      ? AUTH_CONFIG.routes.resetPassword
      : sanitizeRedirectPath(nextRaw);

  const redirectOrigin = getTrustedCallbackOrigin(request);

  if (oauthErrorCode || oauthErrorDesc) {
    const mapped = mapSupabaseAuthError(oauthErrorCode ?? oauthErrorDesc);
    return redirectWithNoStore(
      `${redirectOrigin}${AUTH_CONFIG.routes.authError}?code=${encodeURIComponent(mapped.code)}`,
    );
  }

  if (!code) {
    return redirectWithNoStore(
      `${redirectOrigin}${AUTH_CONFIG.routes.authError}?code=missing_auth_code`,
    );
  }

  const cookieJar: PendingCookie[] = [];
  const supabase = await createClient({ cookieJar });
  if (!supabase) {
    return redirectWithNoStore(
      `${redirectOrigin}${AUTH_CONFIG.routes.authError}?code=supabase_not_configured`,
    );
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    const mapped = mapSupabaseAuthError(error);
    return redirectWithNoStore(
      `${redirectOrigin}${AUTH_CONFIG.routes.authError}?code=${encodeURIComponent(mapped.code)}`,
      cookieJar,
    );
  }

  // Verify user identity server-side after code exchange and ensure profile exists.
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return redirectWithNoStore(
      `${redirectOrigin}${AUTH_CONFIG.routes.authError}?code=oauth_failed`,
      cookieJar,
    );
  }

  await ensureUserProfileAndPreferences(supabase, user);
  await sendWelcomeEmailIfEligible(supabase, user, {
    appUrl: redirectOrigin,
  });

  return redirectWithNoStore(`${redirectOrigin}${nextPath}`, cookieJar);
}
