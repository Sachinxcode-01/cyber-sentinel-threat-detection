import type { SupabaseEnv } from '@supabase/server';

export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
}

const PLACEHOLDER_MARKERS = ['REPLACE_WITH_', 'YOUR_', '•'];

function isConfiguredValue(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return !PLACEHOLDER_MARKERS.some((marker) => trimmed.includes(marker));
}

export function getSupabasePublicConfig(
  envSource: Record<string, string | undefined> = process.env,
): SupabasePublicConfig | null {
  const url = envSource.NEXT_PUBLIC_SUPABASE_URL ?? envSource.SUPABASE_URL;
  const publishableKey =
    envSource.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? envSource.SUPABASE_PUBLISHABLE_KEY;

  if (!isConfiguredValue(url) || !isConfiguredValue(publishableKey)) {
    return null;
  }

  return {
    url: url.trim().replace(/\/+$/, ''),
    publishableKey: publishableKey.trim(),
  };
}

export function getSupabaseSecretKey(
  envSource: Record<string, string | undefined> = process.env,
): string | null {
  const secretKey = envSource.SUPABASE_SECRET_KEY;
  return isConfiguredValue(secretKey) ? secretKey.trim() : null;
}

export function getSupabaseJwksUrl(
  envSource: Record<string, string | undefined> = process.env,
): URL | null {
  const publicConfig = getSupabasePublicConfig(envSource);
  const explicit = envSource.SUPABASE_JWKS_URL;
  const raw = isConfiguredValue(explicit)
    ? explicit.trim()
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
