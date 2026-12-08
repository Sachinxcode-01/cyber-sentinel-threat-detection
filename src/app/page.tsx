import { redirect } from 'next/navigation';

const OAUTH_FORWARD_PARAMS = ['code', 'error', 'error_description', 'next'] as const;

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const hasOAuthParams =
    typeof params.code === 'string' ||
    typeof params.error === 'string' ||
    typeof params.error_description === 'string';

  if (hasOAuthParams) {
    const forward = new URLSearchParams();
    for (const key of OAUTH_FORWARD_PARAMS) {
      const value = params[key];
      if (typeof value === 'string' && value.length > 0) {
        forward.set(key, value);
      }
    }
    redirect(`/auth/callback?${forward.toString()}`);
  }

  redirect('/dashboard');
}
