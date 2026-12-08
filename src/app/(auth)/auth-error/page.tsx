import type { Metadata } from 'next';
import { AuthErrorPanel } from '@/features/auth/components/auth-error-panel';

export const metadata: Metadata = {
  title: 'Authentication Error',
  description: 'Authentication error details and recovery options.',
};

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  return <AuthErrorPanel code={code} />;
}
