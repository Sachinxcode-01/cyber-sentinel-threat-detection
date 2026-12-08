import type { Metadata } from 'next';
import { requireAuth } from '@/core/auth/require-auth';
import { PrivacySettingsPanel } from '@/features/account-settings/components/privacy-settings-panel';
import { getAuthenticatedProfileData } from '@/features/profile/services/profile.server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Privacy Settings',
  description: 'Control CyberSentinel external reputation lookups, cookie consent, and local scan clearing.',
};

export default async function PrivacySettingsPage() {
  const user = await requireAuth('/settings/privacy');
  const profile = await getAuthenticatedProfileData(user);
  return <PrivacySettingsPanel profile={profile} />;
}
