import type { User } from '@supabase/supabase-js';
import { isAllowedAvatarUrl } from '@/config/auth.config';
import { getAuthProviderLabels, hasEmailPasswordIdentity } from '@/core/auth/session-policy';
import { ensureUserProfileAndPreferences } from '@/features/auth/services/profile-init.server';
import { parseAvatarPreferencesFromMetadata } from '@/features/profile/lib/avatar';
import type { UserProfileViewData } from '@/features/profile/types/profile.types';
import { createClient } from '@/lib/supabase/server';

export function getInitials(nameOrEmail: string): string {
  const cleaned = nameOrEmail.trim();
  if (!cleaned) return 'CS';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export async function getAuthenticatedProfileData(user: User): Promise<UserProfileViewData> {
  const supabase = await createClient();
  const metadataName =
    typeof user.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name.trim()
      : typeof user.user_metadata?.name === 'string'
        ? user.user_metadata.name.trim()
        : '';

  const metadataAvatarRaw =
    typeof user.user_metadata?.avatar_url === 'string'
      ? user.user_metadata.avatar_url.trim()
      : typeof user.user_metadata?.picture === 'string'
        ? user.user_metadata.picture.trim()
        : null;

  const fallbackAvatar = isAllowedAvatarUrl(metadataAvatarRaw) ? metadataAvatarRaw : null;

  const providers = getAuthProviderLabels(user);
  const hasPasswordIdentity = hasEmailPasswordIdentity(user);
  const { avatarStyle, avatarGender } = parseAvatarPreferencesFromMetadata(
    user.user_metadata,
    providers,
  );

  const defaultData: UserProfileViewData = {
    id: user.id,
    email: user.email ?? null,
    emailVerified: Boolean(user.email_confirmed_at),
    fullName: metadataName || user.email?.split('@')[0] || 'CyberSentinel Member',
    avatarUrl: fallbackAvatar,
    avatarStyle,
    avatarGender,
    createdAt: user.created_at,
    providers,
    hasPasswordIdentity,
    preferences: {
      preferredLanguage: 'en',
      reducedMotion: false,
      notificationsEnabled: true,
      externalReputationConsent: false,
    },
    schemaReady: false,
  };

  if (!supabase) {
    return defaultData;
  }

  await ensureUserProfileAndPreferences(supabase, user);

  const [{ data: profileRow, error: profileErr }, { data: prefRow, error: prefErr }] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('id, full_name, avatar_url, created_at, updated_at')
        .eq('id', user.id)
        .maybeSingle(),
      supabase
        .from('user_preferences')
        .select(
          'user_id, preferred_language, reduced_motion, notifications_enabled, external_reputation_consent',
        )
        .eq('user_id', user.id)
        .maybeSingle(),
    ]);

  const schemaReady = !profileErr && !prefErr;

  const profileFullName =
    profileRow && typeof profileRow.full_name === 'string' && profileRow.full_name.trim()
      ? profileRow.full_name.trim()
      : defaultData.fullName;

  const profileAvatar =
    profileRow && typeof profileRow.avatar_url === 'string' && isAllowedAvatarUrl(profileRow.avatar_url)
      ? profileRow.avatar_url
      : defaultData.avatarUrl;

  return {
    ...defaultData,
    fullName: profileFullName,
    avatarUrl: profileAvatar,
    preferences: prefRow
      ? {
          preferredLanguage: prefRow.preferred_language === 'hi' ? 'hi' : 'en',
          reducedMotion: Boolean(prefRow.reduced_motion),
          notificationsEnabled: Boolean(prefRow.notifications_enabled),
          externalReputationConsent: Boolean(prefRow.external_reputation_consent),
        }
      : defaultData.preferences,
    schemaReady,
  };
}
