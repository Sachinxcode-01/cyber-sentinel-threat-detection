import { NextResponse } from 'next/server';
import { getSafeAuthErrorMessage } from '@/core/auth/auth-errors';
import { hasEmailPasswordIdentity, isRecentAuthentication, SESSION_CACHE_HEADERS } from '@/core/auth/session-policy';
import { validateApiCsrf } from '@/core/security/csrf';
import { accountDeleteRateLimiter } from '@/core/security/rate-limit';
import { getClientIpKey } from '@/core/security/request-guards';
import { accountDeleteSchema } from '@/features/account-settings/schemas/settings.schema';
import { createAdminClient } from '@/lib/supabase/admin.server';
import { createClient } from '@/lib/supabase/server';

const MAX_BODY_BYTES = 4 * 1024;

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  extraHeaders?: Record<string, string>,
) {
  return NextResponse.json(body, {
    status,
    headers: {
      ...SESSION_CACHE_HEADERS,
      ...extraHeaders,
    },
  });
}

export async function POST(request: Request) {
  const csrf = validateApiCsrf(request);
  if (!csrf.ok) {
    return jsonResponse(
      { success: false, error: { code: 'FORBIDDEN_ORIGIN', message: csrf.reason } },
      403,
    );
  }

  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return jsonResponse(
      {
        success: false,
        error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json.' },
      },
      415,
    );
  }

  const rate = accountDeleteRateLimiter.check(getClientIpKey(request));
  if (!rate.allowed) {
    return jsonResponse(
      {
        success: false,
        error: { code: 'RATE_LIMIT_EXCEEDED', message: getSafeAuthErrorMessage('rate_limited') },
      },
      429,
      { 'Retry-After': String(rate.retryAfterSeconds) },
    );
  }

  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return jsonResponse(
      {
        success: false,
        error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds maximum size.' },
      },
      413,
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return jsonResponse(
      { success: false, error: { code: 'MALFORMED_JSON', message: 'Request body must be valid JSON.' } },
      400,
    );
  }

  const validated = accountDeleteSchema.safeParse(parsedJson);
  if (!validated.success) {
    return jsonResponse(
      {
        success: false,
        error: {
          code: 'CONFIRMATION_REQUIRED',
          message:
            validated.error.issues[0]?.message ?? 'Explicit deletion confirmation is required.',
        },
      },
      400,
    );
  }

  // Always derive target account from verified server-side session; never trust client-supplied user IDs.
  const supabase = await createClient();
  if (!supabase) {
    return jsonResponse(
      {
        success: false,
        error: {
          code: 'SUPABASE_UNCONFIGURED',
          message: getSafeAuthErrorMessage('supabase_not_configured'),
        },
      },
      503,
    );
  }

  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();

  if (userErr || !user) {
    return jsonResponse(
      {
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication is required to delete an account.' },
      },
      401,
    );
  }

  // Enforce per-account rate limit in addition to IP rate limit before password verification.
  const userRate = accountDeleteRateLimiter.check(`user:${user.id}`);
  if (!userRate.allowed) {
    return jsonResponse(
      {
        success: false,
        error: { code: 'RATE_LIMIT_EXCEEDED', message: getSafeAuthErrorMessage('rate_limited') },
      },
      429,
      { 'Retry-After': String(userRate.retryAfterSeconds) },
    );
  }

  // Enforce recent authentication / password reauthentication before permanent deletion.
  if (hasEmailPasswordIdentity(user) && user.email) {
    const submittedPassword = validated.data.password ?? '';
    if (!submittedPassword) {
      return jsonResponse(
        {
          success: false,
          error: {
            code: 'REAUTH_REQUIRED',
            message: 'Enter your current password to confirm account deletion.',
          },
        },
        403,
      );
    }

    const { error: passwordErr } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: submittedPassword,
    });
    if (passwordErr) {
      return jsonResponse(
        {
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Password verification failed. Account deletion was cancelled.',
          },
        },
        403,
      );
    }
  } else if (!isRecentAuthentication(user.last_sign_in_at)) {
    return jsonResponse(
      {
        success: false,
        error: {
          code: 'REAUTH_REQUIRED',
          message: getSafeAuthErrorMessage('reauth_required'),
        },
      },
      403,
    );
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return jsonResponse(
      {
        success: false,
        error: {
          code: 'ADMIN_UNCONFIGURED',
          message:
            'Server-side account deletion requires SUPABASE_SECRET_KEY to be configured on the server.',
        },
      },
      503,
    );
  }

  try {
    const { error: deleteErr } = await adminClient.auth.admin.deleteUser(user.id);
    if (deleteErr) {
      return jsonResponse(
        {
          success: false,
          error: {
            code: 'ACCOUNT_DELETE_FAILED',
            message: 'Unable to delete your account right now. Please try again later.',
          },
        },
        500,
      );
    }

    await supabase.auth.signOut({ scope: 'global' }).catch(() => {});

    return jsonResponse({ success: true }, 200);
  } catch {
    return jsonResponse(
      {
        success: false,
        error: {
          code: 'ACCOUNT_DELETE_FAILED',
          message: 'An unexpected error occurred while deleting your account.',
        },
      },
      500,
    );
  }
}
