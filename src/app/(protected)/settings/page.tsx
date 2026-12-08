import { redirect } from 'next/navigation';
import { requireAuth } from '@/core/auth/require-auth';

export const dynamic = 'force-dynamic';

export default async function SettingsIndexPage() {
  await requireAuth('/settings/account');
  redirect('/settings/account');
}
