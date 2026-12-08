import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export function sanitizeRedirectPath(rawNext: string | null): string {
  if (!rawNext) return '/dashboard';
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return '/dashboard';
  }
  return trimmed;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const oauthError = requestUrl.searchParams.get('error_description') ?? requestUrl.searchParams.get('error');
  const nextPath = sanitizeRedirectPath(requestUrl.searchParams.get('next'));

  const forwardedHost = request.headers.get('x-forwarded-host');
  const isLocalEnv = process.env.NODE_ENV === 'development';
  const redirectOrigin =
    !isLocalEnv && forwardedHost ? `https://${forwardedHost}` : requestUrl.origin;

  if (oauthError) {
    return NextResponse.redirect(
      `${redirectOrigin}/auth/error?reason=${encodeURIComponent(oauthError)}`,
    );
  }

  if (!code) {
    return NextResponse.redirect(`${redirectOrigin}/auth/error?reason=missing_auth_code`);
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.redirect(`${redirectOrigin}/auth/error?reason=supabase_not_configured`);
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(
      `${redirectOrigin}/auth/error?reason=${encodeURIComponent(error.message)}`,
    );
  }

  return NextResponse.redirect(`${redirectOrigin}${nextPath}`);
}
