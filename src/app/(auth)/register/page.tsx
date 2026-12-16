import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/core/auth/get-current-user';
import { sanitizeRedirectPath } from '@/core/auth/redirect-policy';
import { getTurnstileSiteKey } from '@/core/security/turnstile';
import { AuthLoading } from '@/features/auth/components/auth-loading';
import { RegisterForm } from '@/features/auth/components/register-form';
import { getEnabledOAuthProviders, isSupabasePublicConfigured } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Create Account',
  description:
    'Create a CyberSentinel account with email or Google OAuth to sync sanitized scan summaries and manage security settings.',
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) {
    const { next } = await searchParams;
    redirect(sanitizeRedirectPath(next));
  }

  const oauthProviders = await getEnabledOAuthProviders();
  const turnstileSiteKey = getTurnstileSiteKey();

  return (
    <Suspense fallback={<AuthLoading />}>
      <RegisterForm
        supabaseConfigured={isSupabasePublicConfigured()}
        oauthProviders={oauthProviders}
        turnstileSiteKey={turnstileSiteKey}
      />
    </Suspense>
  );
}
