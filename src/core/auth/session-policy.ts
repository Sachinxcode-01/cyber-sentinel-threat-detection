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
  user_metadata?: Record<string, unknown>;
  identities?: Array<{ provider?: string }>;
}): boolean {
  // Supabase `updateUser({ password })` for OAuth users sets encrypted_password without creating an `email` identity row.
  return (
    getAuthProviderLabels(user).includes('email') ||
    user.app_metadata?.has_password === true ||
    user.user_metadata?.has_password === true
  );
}

export function formatAuthProviderName(provider: string): string {
  const normalized = provider.trim().toLowerCase();
  if (normalized === 'google') return 'Google OAuth';
  if (normalized === 'github') return 'GitHub OAuth';
  if (normalized === 'email') return 'Email & Password';
  if (!normalized) return 'Sign-in provider';
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

export function formatExternalProviderList(providers: readonly string[]): string {
  const external = providers
    .map((p) => p.trim().toLowerCase())
    .filter((p) => p.length > 0 && p !== 'email')
    .map(formatAuthProviderName);

  if (external.length === 0) return 'your sign-in provider';
  if (external.length === 1) return external[0]!;
  if (external.length === 2) return `${external[0]} and ${external[1]}`;
  return `${external.slice(0, -1).join(', ')}, and ${external[external.length - 1]}`;
}
