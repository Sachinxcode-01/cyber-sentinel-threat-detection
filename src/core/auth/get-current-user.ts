import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

export interface VerifiedClaimsIdentity {
  userId: string;
  email: string | null;
  claims: Record<string, unknown>;
}

/**
 * Fast JWT claim verification using Supabase SSR `getClaims()`.
 * Verifies signature against project JWKS/Auth without trusting raw session cookies.
 */
export async function getVerifiedAuthClaims(): Promise<VerifiedClaimsIdentity | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims) return null;

    const claims = data.claims as Record<string, unknown>;
    const sub = typeof claims.sub === 'string' ? claims.sub : null;
    if (!sub) return null;

    const email = typeof claims.email === 'string' ? claims.email : null;
    return {
      userId: sub,
      email,
      claims,
    };
  } catch {
    return null;
  }
}

/**
 * Authoritative server-side user check via Supabase Auth `getUser()`.
 * Always validates the user against Supabase Auth rather than reading unverified session storage.
 */
export async function getCurrentUser(): Promise<User | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return null;
    return user;
  } catch {
    return null;
  }
}
