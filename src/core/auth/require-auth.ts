import type { User } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/core/auth/get-current-user';
import { buildLoginRedirectUrl } from '@/core/auth/redirect-policy';

/**
 * Server-side authorization guard for protected layouts, Server Components, and Server Actions.
 * Redirects unauthenticated visitors to `/login?next=<validatedReturnPath>`.
 */
export async function requireAuth(returnToPath: string = '/dashboard'): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(buildLoginRedirectUrl(returnToPath));
  }
  return user;
}
