import { getSupabasePublicConfig, getSupabaseSecretKey } from '@/lib/supabase/env';

function assertServerContext(): void {
  if (typeof window !== 'undefined') {
    throw new Error('env.server.ts must never be imported in browser bundles.');
  }
}

export interface ServerAppEnvironment {
  appUrl: string;
  supabaseUrl: string | null;
  supabasePublishableKey: string | null;
  supabaseSecretKeyConfigured: boolean;
  isProduction: boolean;
}

export function getTrustedAppUrl(envSource: Record<string, string | undefined> = process.env): string {
  assertServerContext();
  const candidates = [
    envSource.NEXT_PUBLIC_APP_URL,
    envSource.APP_URL,
    envSource.NEXT_PUBLIC_SITE_URL,
    envSource.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${envSource.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    envSource.VERCEL_URL ? `https://${envSource.VERCEL_URL}` : undefined,
  ];

  for (const raw of candidates) {
    if (!raw) continue;
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      // Ignore malformed candidate URLs and fall back cleanly.
    }
  }

  return 'http://localhost:3000';
}

export function getServerEnvironmentSummary(
  envSource: Record<string, string | undefined> = process.env,
): ServerAppEnvironment {
  assertServerContext();
  const publicConfig = getSupabasePublicConfig(envSource);
  const secretKey = getSupabaseSecretKey(envSource);

  return {
    appUrl: getTrustedAppUrl(envSource),
    supabaseUrl: publicConfig?.url ?? null,
    supabasePublishableKey: publicConfig?.publishableKey ?? null,
    supabaseSecretKeyConfigured: secretKey !== null,
    isProduction: envSource.NODE_ENV === 'production',
  };
}
