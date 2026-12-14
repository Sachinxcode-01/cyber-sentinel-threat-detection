import type { SupabaseEnv } from '@supabase/server';
import { isConfiguredEnvValue, normalizeEnvValue } from '@/config/env-utils';

export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
}

export function getSupabasePublicConfig(
  envSource: Record<string, string | undefined> = process.env,
): SupabasePublicConfig | null {
  const url = envSource.NEXT_PUBLIC_SUPABASE_URL ?? envSource.SUPABASE_URL;
  const publishableKey =
    envSource.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    envSource.SUPABASE_PUBLISHABLE_KEY ??
    envSource.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    envSource.SUPABASE_ANON_KEY;

  if (!isConfiguredEnvValue(url) || !isConfiguredEnvValue(publishableKey)) {
    return null;
  }

  return {
    url: normalizeEnvValue(url).replace(/\/+$/, ''),
    publishableKey: normalizeEnvValue(publishableKey),
  };
}

export function getSupabaseSecretKey(
  envSource: Record<string, string | undefined> = process.env,
): string | null {
  const secretKey = envSource.SUPABASE_SECRET_KEY ?? envSource.SUPABASE_SERVICE_ROLE_KEY;
  return isConfiguredEnvValue(secretKey) ? normalizeEnvValue(secretKey) : null;
}

export function getSupabaseJwksUrl(
  envSource: Record<string, string | undefined> = process.env,
): URL | null {
  const publicConfig = getSupabasePublicConfig(envSource);
  const explicit = envSource.SUPABASE_JWKS_URL;
  const raw = isConfiguredEnvValue(explicit)
    ? normalizeEnvValue(explicit)
    : publicConfig
      ? `${publicConfig.url}/auth/v1/.well-known/jwks.json`
      : null;

  if (!raw) return null;
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

export function isSupabasePublicConfigured(
  envSource: Record<string, string | undefined> = process.env,
): boolean {
  return getSupabasePublicConfig(envSource) !== null;
}

export interface EnabledOAuthProviders {
  google: boolean;
  github: boolean;
}

/**
 * Inspects Supabase `/auth/v1/settings` on the server (with short timeout + env overrides)
 * so disabled OAuth providers are never exposed as active login buttons.
 */
export async function getEnabledOAuthProviders(
  envSource: Record<string, string | undefined> = process.env,
): Promise<EnabledOAuthProviders> {
  const publicConfig = getSupabasePublicConfig(envSource);
  if (!publicConfig) {
    return { google: false, github: false };
  }

  const googleOverride = envSource.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED;
  const githubOverride = envSource.NEXT_PUBLIC_AUTH_GITHUB_ENABLED;
  let google = googleOverride !== 'false';
  let github = githubOverride !== 'false';

  try {
    const res = await fetch(`${publicConfig.url}/auth/v1/settings`, {
      headers: { apikey: publicConfig.publishableKey },
      signal: AbortSignal.timeout(1200),
      cache: 'no-store',
    });
    if (res.ok) {
      const json = (await res.json()) as { external?: { google?: boolean; github?: boolean } };
      if (json.external) {
        if (typeof json.external.google === 'boolean' && googleOverride === undefined) {
          google = json.external.google;
        }
        if (typeof json.external.github === 'boolean' && githubOverride === undefined) {
          github = json.external.github;
        }
      }
    }
  } catch {
    // Keep env defaults if Supabase settings probe times out offline.
  }

  return { google, github };
}

export function isSupabaseAdminConfigured(
  envSource: Record<string, string | undefined> = process.env,
): boolean {
  return getSupabasePublicConfig(envSource) !== null && getSupabaseSecretKey(envSource) !== null;
}

export function buildSupabaseServerEnv(
  envSource: Record<string, string | undefined> = process.env,
): Partial<SupabaseEnv> {
  const publicConfig = getSupabasePublicConfig(envSource);
  const secretKey = getSupabaseSecretKey(envSource);
  const jwksUrl = getSupabaseJwksUrl(envSource);

  return {
    url: publicConfig?.url,
    publishableKeys: publicConfig ? { default: publicConfig.publishableKey } : {},
    secretKeys: secretKey ? { default: secretKey } : {},
    jwks: jwksUrl,
  };
}
