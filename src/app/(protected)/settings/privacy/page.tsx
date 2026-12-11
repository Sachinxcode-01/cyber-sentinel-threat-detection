import type { Metadata } from 'next';
import { requireAuth } from '@/core/auth/require-auth';
import { PrivacySettingsPanel } from '@/features/account-settings/components/privacy-settings-panel';
import { getAuthenticatedProfileData } from '@/features/profile/services/profile.server';
import { PrivacyCentreWorkspace } from '@/features/privacy-centre/components/PrivacyCentreWorkspace';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Privacy Centre',
  description:
    'Manage cloud history sync, data retention, personal data controls and account privacy for CyberSentinel.',
};

export default async function PrivacySettingsPage() {
  const user = await requireAuth('/settings/privacy');
  const profile = await getAuthenticatedProfileData(user);
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 md:px-6">
      <div className="mb-6">
        <h1 className="cs-title-page">Privacy Centre</h1>
        <p className="cs-subtitle-page mt-1">
          Control what data CyberSentinel stores, how long it is kept, and how to export or delete it.
        </p>
      </div>
      {/* Phase 09 Privacy Centre workspace */}
      <PrivacyCentreWorkspace />
      {/* Existing privacy controls (external reputation, cookies, local session) */}
      <div className="mt-6">
        <PrivacySettingsPanel profile={profile} />
      </div>
    </div>
  );
}
