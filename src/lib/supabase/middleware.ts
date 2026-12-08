import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabasePublicConfig } from './env';

/**
 * Refreshes Supabase SSR auth cookies on incoming requests.
 * Keeps CyberSentinel workspace routes accessible in Public Guest Mode without forcing login.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let supabaseResponse = NextResponse.next({ request });

  const config = getSupabasePublicConfig();
  if (!config) {
    return supabaseResponse;
  }

  // Only invoke Supabase token refresh when Supabase auth cookies exist on the request,
  // avoiding unnecessary network calls for anonymous Public Guest Mode visitors.
  const hasAuthCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith('sb-') && cookie.name.includes('auth-token'));

  if (!hasAuthCookie) {
    return supabaseResponse;
  }

  const supabase = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // Do not run code between createServerClient and supabase.auth.getClaims().
  try {
    await supabase.auth.getClaims();
  } catch {
    // Keep public routes resilient if Supabase auth endpoint is temporarily unreachable.
  }

  return supabaseResponse;
}
