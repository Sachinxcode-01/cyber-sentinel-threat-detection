import type { Metadata } from 'next';
import { requireAuth } from '@/core/auth/require-auth';
import { SecuritySettingsPanel } from '@/features/account-settings/components/security-settings-panel';
import { getAuthenticatedProfileData } from '@/features/profile/services/profile.server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Security Settings',
  description: 'Manage your CyberSentinel password, session termination, and MFA status.',
};

export default async function SecuritySettingsPage() {
  const user = await requireAuth('/settings/security');
  const profile = await getAuthenticatedProfileData(user);
  return <SecuritySettingsPanel profile={profile} />;
}
