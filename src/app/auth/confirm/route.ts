import type { EmailOtpType } from '@supabase/supabase-js';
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

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]);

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
  const tokenHash = requestUrl.searchParams.get('token_hash');
  const rawType = requestUrl.searchParams.get('type') as EmailOtpType | null;
  const nextRaw = requestUrl.searchParams.get('next');
  const redirectOrigin = getTrustedCallbackOrigin(request);

  if (!tokenHash || !rawType || !ALLOWED_OTP_TYPES.has(rawType)) {
    return redirectWithNoStore(
      `${redirectOrigin}${AUTH_CONFIG.routes.authError}?code=expired_link`,
    );
  }

  const cookieJar: PendingCookie[] = [];
  const supabase = await createClient({ cookieJar });
  if (!supabase) {
    return redirectWithNoStore(
      `${redirectOrigin}${AUTH_CONFIG.routes.authError}?code=supabase_not_configured`,
    );
  }

  const { error } = await supabase.auth.verifyOtp({
    type: rawType,
    token_hash: tokenHash,
  });

  if (error) {
    const mapped = mapSupabaseAuthError(error);
    return redirectWithNoStore(
      `${redirectOrigin}${AUTH_CONFIG.routes.authError}?code=${encodeURIComponent(mapped.code)}`,
      cookieJar,
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isEmailChangePending = false;

  if (user) {
    await ensureUserProfileAndPreferences(supabase, user);
    if (rawType === 'signup' || rawType === 'email' || rawType === 'invite') {
      await sendWelcomeEmailIfEligible(supabase, user, {
        isExplicitSignup: true,
        appUrl: redirectOrigin,
      });
    }
    if (rawType === 'email_change' && Boolean(user.new_email)) {
      isEmailChangePending = true;
    }
  }

  if (rawType === 'recovery') {
    return redirectWithNoStore(`${redirectOrigin}${AUTH_CONFIG.routes.resetPassword}`, cookieJar);
  }

  if (rawType === 'email_change') {
    const status = isEmailChangePending ? 'email_pending' : 'email_updated';
    return redirectWithNoStore(`${redirectOrigin}/settings/account?status=${status}`, cookieJar);
  }

  const nextPath = sanitizeRedirectPath(nextRaw);
  return redirectWithNoStore(`${redirectOrigin}${nextPath}`, cookieJar);
}
