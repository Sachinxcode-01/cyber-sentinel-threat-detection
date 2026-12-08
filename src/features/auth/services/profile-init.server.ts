import type { SupabaseClient, User } from '@supabase/supabase-js';
import { isAllowedAvatarUrl } from '@/config/auth.config';

function extractDisplayName(user: User): string {
  const fullName = user.user_metadata?.full_name;
  if (typeof fullName === 'string' && fullName.trim()) {
    return fullName.trim().slice(0, 120);
  }
  const name = user.user_metadata?.name;
  if (typeof name === 'string' && name.trim()) {
    return name.trim().slice(0, 120);
  }
  return '';
}

function extractSafeAvatarUrl(user: User): string | null {
  const candidates = [user.user_metadata?.avatar_url, user.user_metadata?.picture];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && isAllowedAvatarUrl(candidate.trim())) {
      return candidate.trim().slice(0, 1024);
    }
  }
  return null;
}

/**
 * Idempotently ensures a `public.profiles` and `public.user_preferences` row exist
 * for the verified authenticated user (covering both email and Google OAuth flows,
 * including concurrent callbacks).
 * Fails safely if database migrations have not yet been applied in the environment.
 */
export async function ensureUserProfileAndPreferences(
  supabase: SupabaseClient,
  user: User,
): Promise<void> {
  try {
    const fullName = extractDisplayName(user);
    const avatarUrl = extractSafeAvatarUrl(user);

    const { error: profileErr } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          full_name: fullName,
          avatar_url: avatarUrl,
        },
        { onConflict: 'id', ignoreDuplicates: true },
      );

    if (profileErr && profileErr.code !== '42P01' && profileErr.code !== 'PGRST205') {
      return;
    }

    const { error: prefErr } = await supabase
      .from('user_preferences')
      .upsert(
        {
          user_id: user.id,
        },
        { onConflict: 'user_id', ignoreDuplicates: true },
      );

    if (prefErr && prefErr.code !== '42P01' && prefErr.code !== 'PGRST205') {
      return;
    }
  } catch {
    // Non-blocking fallback when schema migrations are pending or transient network error occurs.
  }
}
