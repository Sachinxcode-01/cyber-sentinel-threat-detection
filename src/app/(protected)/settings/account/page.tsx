import type { Metadata } from 'next';
import { requireAuth } from '@/core/auth/require-auth';
import { AccountSettingsPanel } from '@/features/account-settings/components/account-settings-panel';
import { getAuthenticatedProfileData } from '@/features/profile/services/profile.server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Account Settings',
  description: 'Manage your CyberSentinel display name, email address, connected providers, and account deletion.',
};

export default async function AccountSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await requireAuth('/settings/account');
  const [profile, params] = await Promise.all([
    getAuthenticatedProfileData(user),
    searchParams,
  ]);
  return (
    <AccountSettingsPanel
      profile={profile}
      emailUpdatedNotice={params.status === 'email_updated'}
      emailPendingNotice={params.status === 'email_pending'}
    />
  );
}
