import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/core/auth/get-current-user';
import { sanitizeRedirectPath } from '@/core/auth/redirect-policy';
import { getTurnstileSiteKey } from '@/core/security/turnstile';
import { AuthLoading } from '@/features/auth/components/auth-loading';
import { LoginForm } from '@/features/auth/components/login-form';
import { getEnabledOAuthProviders, isSupabasePublicConfigured } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign In',
  description:
    'Sign in with Google, GitHub, or email to manage your CyberSentinel cybersecurity assessments and preferences.',
};

export default async function LoginPage({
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
      <LoginForm
        supabaseConfigured={isSupabasePublicConfigured()}
        oauthProviders={oauthProviders}
        turnstileSiteKey={turnstileSiteKey}
      />
    </Suspense>
  );
}
