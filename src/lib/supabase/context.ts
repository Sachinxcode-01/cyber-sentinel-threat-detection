import type { AuthMode, JWTClaims, SupabaseEnv, UserClaims } from '@supabase/server';
import {
  createAdminClient,
  createContextClient,
  extractCredentials,
  verifyCredentials,
} from '@supabase/server/core';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient as createSsrServerClient } from './server';
import { buildSupabaseServerEnv, getSupabasePublicConfig, isSupabaseAdminConfigured } from './env';

export interface NextSupabaseContext {
  supabase: SupabaseClient;
  supabaseAdmin: SupabaseClient | null;
  userClaims: UserClaims | null;
  jwtClaims: JWTClaims | null;
  authMode: AuthMode;
}

export type NextSupabaseContextResult =
  | { data: NextSupabaseContext; error: null }
  | { data: null; error: Error & { status?: number } };

function withStatus(message: string, status: number): Error & { status: number } {
  const err = new Error(message) as Error & { status: number };
  err.status = status;
  return err;
}

/**
 * Composes `@supabase/ssr` cookie sessions (and optional Bearer headers)
 * with `@supabase/server/core` JWKS verification and RLS-scoped client creation.
 */
export async function createSupabaseRequestContext(
  request?: Request,
): Promise<NextSupabaseContextResult> {
  const publicConfig = getSupabasePublicConfig();
  if (!publicConfig) {
    return {
      data: null,
      error: withStatus('Supabase environment variables are not configured.', 503),
    };
  }

  let token: string | null = null;
  let apikey: string | null = null;

  if (request) {
    const extracted = extractCredentials(request);
    token = extracted.token;
    apikey = extracted.apikey;
  }

  // Prefer explicit Authorization header if provided; otherwise read @supabase/ssr session cookie.
  const ssrClient = await createSsrServerClient();
  if (!token && ssrClient) {
    const {
      data: { session },
    } = await ssrClient.auth.getSession();
    token = session?.access_token ?? null;
  }

  if (!token) {
    return {
      data: null,
      error: withStatus('Authentication required. Please sign in to access saved history.', 401),
    };
  }

  const env: Partial<SupabaseEnv> = buildSupabaseServerEnv();

  // Verify JWT cryptographically against SUPABASE_JWKS_URL using @supabase/server/core.
  const { data: auth, error } = await verifyCredentials(
    { token, apikey },
    { auth: 'user', env },
  );

  if (!error && auth) {
    const supabase = createContextClient({
      auth: { token: auth.token ?? undefined },
      env,
    });
    const supabaseAdmin = isSupabaseAdminConfigured() ? createAdminClient({ env }) : null;

    return {
      data: {
        supabase,
        supabaseAdmin,
        userClaims: auth.userClaims,
        jwtClaims: auth.jwtClaims,
        authMode: auth.authMode,
      },
      error: null,
    };
  }

  // Fallback to Supabase Auth getUser() verification if JWKS endpoint is temporarily unreachable.
  if (ssrClient) {
    const {
      data: { user },
      error: userError,
    } = await ssrClient.auth.getUser(token);
    if (!userError && user) {
      const supabase = createContextClient({
        auth: { token },
        env,
      });
      const supabaseAdmin = isSupabaseAdminConfigured() ? createAdminClient({ env }) : null;

      return {
        data: {
          supabase,
          supabaseAdmin,
          userClaims: {
            id: user.id,
            email: user.email,
            role: user.role,
            appMetadata: user.app_metadata,
            userMetadata: user.user_metadata,
          },
          jwtClaims: null,
          authMode: 'user',
        },
        error: null,
      };
    }
  }

  return {
    data: null,
    error: withStatus(error?.message ?? 'Invalid or expired authentication session.', error?.status ?? 401),
  };
}
