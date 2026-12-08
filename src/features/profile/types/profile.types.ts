import type { SupportedLanguage } from '@/types/database.types';

export interface UserProfileViewData {
  id: string;
  email: string | null;
  emailVerified: boolean;
  fullName: string;
  avatarUrl: string | null;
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
