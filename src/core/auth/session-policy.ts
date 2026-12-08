import { AUTH_CONFIG } from '@/config/auth.config';

export const SESSION_CACHE_HEADERS = {
  'Cache-Control': 'private, no-store, no-cache, must-revalidate',
  Pragma: 'no-cache',
} as const;

/**
 * Policy documented for password recovery completion:
 * After updating a forgotten password, end the recovery session so the user
 * establishes a fresh standard session via explicit login.
 */
export const RECOVERY_SESSION_POLICY = {
  signOutAfterPasswordReset: true,
  postResetRedirect: '/login?status=password_reset',
} as const;

export function isRecentAuthentication(
  lastSignInAt: string | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!lastSignInAt) return false;
  const signedInMs = Date.parse(lastSignInAt);
  if (Number.isNaN(signedInMs)) return false;
  return nowMs - signedInMs <= AUTH_CONFIG.recentAuthMaxAgeSeconds * 1000;
}

export function getAuthProviderLabels(user: {
  app_metadata?: Record<string, unknown>;
  identities?: Array<{ provider?: string }>;
}): string[] {
  const providers = new Set<string>();
  if (Array.isArray(user.identities)) {
    for (const identity of user.identities) {
      if (typeof identity.provider === 'string' && identity.provider.trim()) {
        providers.add(identity.provider.toLowerCase());
      }
    }
  }
  if (Array.isArray(user.app_metadata?.providers)) {
    for (const p of user.app_metadata.providers) {
      if (typeof p === 'string' && p.trim()) {
        providers.add(p.toLowerCase());
      }
    }
  }
  if (typeof user.app_metadata?.provider === 'string' && user.app_metadata.provider.trim()) {
    providers.add(user.app_metadata.provider.toLowerCase());
  }
  return Array.from(providers);
}

export function hasEmailPasswordIdentity(user: {
  app_metadata?: Record<string, unknown>;
  identities?: Array<{ provider?: string }>;
}): boolean {
  return getAuthProviderLabels(user).includes('email');
}
