import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getTurnstileSiteKey } from '@/core/security/turnstile';
import { AuthLoading } from '@/features/auth/components/auth-loading';
import { VerificationPanel } from '@/features/auth/components/verification-panel';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Verify Email',
  description: 'Verify your email address to activate your CyberSentinel account.',
};

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <VerificationPanel turnstileSiteKey={getTurnstileSiteKey()} />
    </Suspense>
  );
}
