import type { Metadata } from 'next';
import { requireAuth } from '@/core/auth/require-auth';
import { PreferencesSettingsPanel } from '@/features/account-settings/components/preferences-settings-panel';
import { getAuthenticatedProfileData } from '@/features/profile/services/profile.server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Workspace Preferences',
  description: 'Configure language, reduced motion, dashboard data mode, and local backups.',
};

export default async function PreferencesSettingsPage() {
  const user = await requireAuth('/settings/preferences');
  const profile = await getAuthenticatedProfileData(user);
  return <PreferencesSettingsPanel profile={profile} />;
}
