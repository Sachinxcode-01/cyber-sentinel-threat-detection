import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/proxy';

function isLocalHost(hostHeader: string | null): boolean {
  if (!hostHeader) return true;
  const host = hostHeader.split(',')[0]?.trim().toLowerCase().replace(/:\d+$/, '') ?? '';
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const isProd = process.env.NODE_ENV === 'production';
  const rawHost = request.headers.get('host');
  const forwardedHost = request.headers.get('x-forwarded-host');
  const hostHeader = forwardedHost ?? rawHost;
  // In production, never let a spoofed X-Forwarded-Host=localhost bypass HTTPS when Host is public.
  const localHost =
    isLocalHost(hostHeader) && (!isProd || !rawHost || isLocalHost(rawHost));

  if (isProd && !localHost) {
    const proto = request.headers.get('x-forwarded-proto') ?? request.nextUrl.protocol.replace(':', '');
    if (proto === 'http') {
      const httpsUrl = request.nextUrl.clone();
      httpsUrl.protocol = 'https:';
      return NextResponse.redirect(httpsUrl, 308);
    }
  }

  const response = await updateSession(request);

  if (isProd && !localHost) {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=63072000; includeSubDomains; preload',
    );
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest)$).*)',
  ],
};
