import type { Metadata } from 'next';
import { getTurnstileSiteKey } from '@/core/security/turnstile';
import { ForgotPasswordForm } from '@/features/auth/components/forgot-password-form';
import { isSupabasePublicConfigured } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Forgot Password',
  description: 'Request a password reset link for your CyberSentinel account.',
};

export default function ForgotPasswordPage() {
  return (
    <ForgotPasswordForm
      supabaseConfigured={isSupabasePublicConfigured()}
      turnstileSiteKey={getTurnstileSiteKey()}
    />
  );
}
