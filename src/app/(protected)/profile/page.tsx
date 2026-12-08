import type { Metadata } from 'next';
import { requireAuth } from '@/core/auth/require-auth';
import { ProfileView } from '@/features/profile/components/profile-view';
import { getAuthenticatedProfileData } from '@/features/profile/services/profile.server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Profile',
  description: 'Manage your CyberSentinel profile, identity providers, and account settings.',
};

export default async function ProfilePage() {
  const user = await requireAuth('/profile');
  const profile = await getAuthenticatedProfileData(user);
  return <ProfileView profile={profile} />;
}
