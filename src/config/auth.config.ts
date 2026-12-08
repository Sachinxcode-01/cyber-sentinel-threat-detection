export const AUTH_CONFIG = {
  /** Minimum password length aligned with NIST SP 800-63B passphrase guidance. */
  minPasswordLength: 12,
  /** Maximum password length accepted by auth forms to bound hashing/validation cost. */
  maxPasswordLength: 128,
  /** Cooldown in seconds between verification or password recovery email resends. */
  emailResendCooldownSeconds: 60,
  /** Maximum age (seconds) of last authentication before sensitive destructive actions require reauth. */
  recentAuthMaxAgeSeconds: 15 * 60,
  /** Explicit account deletion confirmation phrase. */
  deleteConfirmationPhrase: 'DELETE MY ACCOUNT',
  /** Approved external avatar hosts (e.g., Google and GitHub OAuth profile images). */
  allowedAvatarHosts: [
    'lh3.googleusercontent.com',
    'lh4.googleusercontent.com',
    'lh5.googleusercontent.com',
    'lh6.googleusercontent.com',
    'avatars.githubusercontent.com',
  ] as readonly string[],
  /** Callback and confirmation paths registered with Supabase Auth. */
  routes: {
    login: '/login',
    register: '/register',
    forgotPassword: '/forgot-password',
    resetPassword: '/reset-password',
    verifyEmail: '/verify-email',
    authError: '/auth-error',
    callback: '/auth/callback',
    confirm: '/auth/confirm',
    defaultAuthenticatedDestination: '/dashboard',
  },
} as const;

export function isAllowedAvatarUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      AUTH_CONFIG.allowedAvatarHosts.includes(host) ||
      host.endsWith('.googleusercontent.com')
    );
  } catch {
    return false;
  }
}
