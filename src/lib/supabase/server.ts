import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { getSupabasePublicConfig } from './env';

export interface PendingCookie {
  name: string;
  value: string;
  options?: CookieOptions;
}

/**
 * Copies buffered SSR cookie mutations onto an explicit NextResponse (such as a redirect)
 * so Route Handlers never drop Set-Cookie headers across Next.js / edge runtimes.
 */
export function applyPendingCookies(
  response: NextResponse,
  pendingCookies: readonly PendingCookie[],
): NextResponse {
  for (const { name, value, options } of pendingCookies) {
    response.cookies.set(name, value, options);
  }
  return response;
}

/**
 * Creates a request-scoped Supabase SSR client reading/writing Next.js cookies.
 * Never store this client in a global variable.
 */
export async function createClient(options?: {
  cookieJar?: PendingCookie[];
}): Promise<SupabaseClient | null> {
  const config = getSupabasePublicConfig();
  if (!config) return null;

  const cookieStore = await cookies();

  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        if (options?.cookieJar) {
          options.cookieJar.push(
            ...cookiesToSet.map(({ name, value, options: cookieOptions }) => ({
              name,
              value,
              options: cookieOptions,
            })),
          );
        }
        try {
          cookiesToSet.forEach(({ name, value, options: cookieOptions }) => {
            cookieStore.set(name, value, cookieOptions);
          });
        } catch {
          // Called from a Server Component where response cookies are read-only;
          // src/proxy.ts refreshes session cookies on incoming requests.
        }
      },
    },
  });
}
