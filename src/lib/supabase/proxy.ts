import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import {
  isProtectedRoute,
  shouldRedirectAuthenticatedFromAuthRoute,
} from '@/core/auth/route-policy';
import { buildLoginRedirectUrl, sanitizeRedirectPath } from '@/core/auth/redirect-policy';
import { SESSION_CACHE_HEADERS } from '@/core/auth/session-policy';
import { getSupabasePublicConfig } from './env';

function applyNoStoreHeaders(response: NextResponse): void {
  for (const [key, value] of Object.entries(SESSION_CACHE_HEADERS)) {
    response.headers.set(key, value);
  }
}

/**
 * Refreshes Supabase SSR auth cookies and enforces proxy-level route access redirects.
 * Keeps public CyberSentinel scanning routes accessible in Guest Mode while redirecting
 * unauthenticated access to protected routes to `/login?next=<validated-path>`.
 * Note: Proxy redirects are convenience/defense-in-depth only; protected Server Components,
 * Server Actions, and API routes always perform independent server-side verification.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const pathname = request.nextUrl.pathname;
  const protectedPath = isProtectedRoute(pathname);
  const guestAuthRedirectCandidate = shouldRedirectAuthenticatedFromAuthRoute(pathname);
  const isAuthRoute =
    guestAuthRedirectCandidate ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password') ||
    pathname.startsWith('/verify-email') ||
    pathname.startsWith('/auth');

  let supabaseResponse = NextResponse.next({ request });

  if (protectedPath || isAuthRoute) {
    applyNoStoreHeaders(supabaseResponse);
  }

  const config = getSupabasePublicConfig();
  if (!config) {
    if (protectedPath) {
      const returnPath = `${pathname}${request.nextUrl.search}`;
      const loginUrl = new URL(buildLoginRedirectUrl(returnPath), request.url);
      const res = NextResponse.redirect(loginUrl);
      applyNoStoreHeaders(res);
      return res;
    }
    return supabaseResponse;
  }

  const hasAuthCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith('sb-') && cookie.name.includes('auth-token'));

  if (!hasAuthCookie) {
    if (protectedPath) {
      const returnPath = `${pathname}${request.nextUrl.search}`;
      const loginUrl = new URL(buildLoginRedirectUrl(returnPath), request.url);
      const res = NextResponse.redirect(loginUrl);
      applyNoStoreHeaders(res);
      return res;
    }
    return supabaseResponse;
  }

  const supabase = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headersToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        applyNoStoreHeaders(supabaseResponse);
        if (headersToSet) {
          for (const [headerKey, headerValue] of Object.entries(headersToSet)) {
            if (typeof headerValue === 'string') {
              supabaseResponse.headers.set(headerKey, headerValue);
            }
          }
        }
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // Do not run unrelated logic between createServerClient and getClaims().
  let isAuthenticated = false;
  try {
    const { data, error } = await supabase.auth.getClaims();
    isAuthenticated = Boolean(!error && data?.claims && typeof data.claims.sub === 'string');
  } catch {
    isAuthenticated = false;
  }

  if (protectedPath && !isAuthenticated) {
    const returnPath = `${pathname}${request.nextUrl.search}`;
    const loginUrl = new URL(buildLoginRedirectUrl(returnPath), request.url);
    const redirectRes = NextResponse.redirect(loginUrl);
    applyNoStoreHeaders(redirectRes);
    return redirectRes;
  }

  if (guestAuthRedirectCandidate && isAuthenticated) {
    const safeNext = sanitizeRedirectPath(request.nextUrl.searchParams.get('next'), '/dashboard');
    const destUrl = new URL(safeNext, request.url);
    const redirectRes = NextResponse.redirect(destUrl);
    applyNoStoreHeaders(redirectRes);
    return redirectRes;
  }

  return supabaseResponse;
}
