import { redirect } from 'next/navigation';
import { buildLoginRedirectUrl } from '@/core/auth/redirect-policy';

export default async function LegacyAuthLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  redirect(buildLoginRedirectUrl(next ?? '/dashboard'));
}
