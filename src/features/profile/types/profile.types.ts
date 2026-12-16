import type { StyleId } from 'inkfolk';
import type { AvatarGenderPreference } from '@/features/profile/lib/avatar';
import type { SupportedLanguage } from '@/types/database.types';

export interface UserProfileViewData {
  id: string;
  email: string | null;
  emailVerified: boolean;
  fullName: string;
  avatarUrl: string | null;
  avatarStyle: StyleId;
  avatarGender: AvatarGenderPreference;
  createdAt: string;
  providers: string[];
  hasPasswordIdentity: boolean;
  preferences: {
    preferredLanguage: SupportedLanguage;
    reducedMotion: boolean;
    notificationsEnabled: boolean;
    externalReputationConsent: boolean;
  };
  schemaReady: boolean;
}
