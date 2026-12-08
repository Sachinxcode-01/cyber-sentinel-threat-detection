import { redirect } from 'next/navigation';
import { AUTH_CONFIG } from '@/config/auth.config';
import { mapSupabaseAuthError } from '@/core/auth/auth-errors';

export default async function LegacyAuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; reason?: string }>;
}) {
  const { code, reason } = await searchParams;
  const mapped = mapSupabaseAuthError(code ?? reason);
  redirect(`${AUTH_CONFIG.routes.authError}?code=${encodeURIComponent(mapped.code)}`);
}
