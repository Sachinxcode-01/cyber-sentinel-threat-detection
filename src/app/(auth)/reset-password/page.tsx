import type { Metadata } from 'next';
import { getCurrentUser } from '@/core/auth/get-current-user';
import { ResetPasswordForm } from '@/features/auth/components/reset-password-form';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Reset Password',
  description: 'Set a new password for your CyberSentinel account.',
};

export default async function ResetPasswordPage() {
  const user = await getCurrentUser();
  return <ResetPasswordForm hasValidSession={Boolean(user)} />;
}
