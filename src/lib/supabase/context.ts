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
 * Composes `@supabase/ssr` verified cookie sessions (or optional Bearer headers)
 * with `@supabase/server/core` JWKS verification and RLS-scoped client creation.
 * Never trusts unverified `getSession()` data on the server.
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

  const env: Partial<SupabaseEnv> = buildSupabaseServerEnv();

  // If explicit Bearer token is provided, verify cryptographically against SUPABASE_JWKS_URL.
  if (token) {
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

    const ssrClient = await createSsrServerClient();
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
      error: withStatus(
        error?.message ?? 'Invalid or expired authentication session.',
        error?.status ?? 401,
      ),
    };
  }

  // Cookie-based SSR authentication: verify JWT via getClaims(), then authoritative getUser() fallback.
  const ssrClient = await createSsrServerClient();
  if (!ssrClient) {
    return {
      data: null,
      error: withStatus('Authentication required. Please sign in to continue.', 401),
    };
  }

  const { data: claimsData, error: claimsError } = await ssrClient.auth.getClaims();
  const claims = claimsData?.claims as Record<string, unknown> | undefined;
  const sub = claims && typeof claims.sub === 'string' ? claims.sub : null;

  if (!claimsError && sub) {
    const supabaseAdmin = isSupabaseAdminConfigured() ? createAdminClient({ env }) : null;
    return {
      data: {
        supabase: ssrClient,
        supabaseAdmin,
        userClaims: {
          id: sub,
          email: typeof claims?.email === 'string' ? claims.email : undefined,
          role: typeof claims?.role === 'string' ? claims.role : undefined,
          appMetadata:
            typeof claims?.app_metadata === 'object' && claims.app_metadata !== null
              ? (claims.app_metadata as Record<string, unknown>)
              : undefined,
          userMetadata:
            typeof claims?.user_metadata === 'object' && claims.user_metadata !== null
              ? (claims.user_metadata as Record<string, unknown>)
              : undefined,
        },
        jwtClaims: claims as JWTClaims,
        authMode: 'user',
      },
      error: null,
    };
  }

  const {
    data: { user },
    error: userError,
  } = await ssrClient.auth.getUser();
  if (!userError && user) {
    const supabaseAdmin = isSupabaseAdminConfigured() ? createAdminClient({ env }) : null;
    return {
      data: {
        supabase: ssrClient,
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

  return {
    data: null,
    error: withStatus('Authentication required. Please sign in to access your account.', 401),
  };
}
