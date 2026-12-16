export type AuthErrorCode =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'oauth_cancelled'
  | 'oauth_failed'
  | 'provider_unavailable'
  | 'missing_auth_code'
  | 'expired_link'
  | 'invalid_recovery_session'
  | 'rate_limited'
  | 'weak_password'
  | 'same_password'
  | 'email_in_use'
  | 'reauth_required'
  | 'captcha_verification_failed'
  | 'supabase_not_configured'
  | 'network_error'
  | 'unknown_auth_error';

const AUTH_ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  invalid_credentials:
    'The email or password you entered could not be verified. Please check your details and try again.',
  email_not_confirmed:
    'Please verify your email address before signing in. You can request a new confirmation link below.',
  oauth_cancelled:
    'Sign-in was cancelled. You can try again or use your email.',
  oauth_failed:
    'OAuth authentication could not be completed. Please try signing in again.',
  provider_unavailable:
    'This sign-in provider is not enabled on this authentication server yet. Please use email sign-in or verify Supabase provider settings.',
  missing_auth_code:
    'The authentication callback did not include a valid verification code. Please start sign-in again.',
  expired_link:
    'This verification or recovery link has expired or has already been used. Please request a fresh link.',
  invalid_recovery_session:
    'Your password recovery session is invalid or has expired. Please request a new reset link.',
  rate_limited:
    'Too many authentication attempts. Please wait a moment before trying again.',
  weak_password:
    'Please choose a stronger password of at least 12 characters that is not easily guessed.',
  same_password:
    'Your new password must be different from your current password.',
  email_in_use:
    'If an account can be created with this email, check your inbox for confirmation instructions.',
  reauth_required:
    'For your security, please sign in again before permanently deleting your account.',
  captcha_verification_failed:
    'Human verification failed. Please complete the security check and try again.',
  supabase_not_configured:
    'Authentication service environment variables are not configured in this environment.',
  network_error:
    'Unable to reach the authentication service. Please check your network connection and try again.',
  unknown_auth_error:
    'Authentication could not be completed right now. Please try again.',
};

const KNOWN_CODES = new Set<string>(Object.keys(AUTH_ERROR_MESSAGES));

export function isAuthErrorCode(code: string | null | undefined): code is AuthErrorCode {
  return Boolean(code && KNOWN_CODES.has(code));
}

export function getSafeAuthErrorMessage(code: AuthErrorCode | string | null | undefined): string {
  if (isAuthErrorCode(code)) {
    return AUTH_ERROR_MESSAGES[code];
  }
  return AUTH_ERROR_MESSAGES.unknown_auth_error;
}

/**
 * Maps raw Supabase / OAuth error strings and codes to safe, non-enumerating AuthErrorCodes.
 * Never returns raw Supabase error text directly to UI query strings or responses.
 */
export function mapSupabaseAuthError(
  error: { code?: string; message?: string; status?: number } | string | null | undefined,
): { code: AuthErrorCode; message: string } {
  if (!error) {
    return { code: 'unknown_auth_error', message: AUTH_ERROR_MESSAGES.unknown_auth_error };
  }

  const rawCode = typeof error === 'string' ? error : (error.code ?? '').toLowerCase();
  const rawMessage = (typeof error === 'string' ? error : (error.message ?? '')).toLowerCase();
  const status = typeof error === 'string' ? undefined : error.status;

  if (rawCode === 'access_denied' || rawMessage.includes('access_denied') || rawMessage.includes('cancelled') || rawMessage.includes('canceled')) {
    return { code: 'oauth_cancelled', message: AUTH_ERROR_MESSAGES.oauth_cancelled };
  }
  if (rawCode === 'unsupported_provider' || rawMessage.includes('provider is not enabled') || rawMessage.includes('unsupported provider')) {
    return { code: 'provider_unavailable', message: AUTH_ERROR_MESSAGES.provider_unavailable };
  }
  if (status === 429 || rawCode === 'over_request_rate_limit' || rawCode === 'over_email_send_rate_limit' || rawMessage.includes('rate limit')) {
    return { code: 'rate_limited', message: AUTH_ERROR_MESSAGES.rate_limited };
  }
  if (rawCode === 'email_not_confirmed' || rawMessage.includes('email not confirmed')) {
    return { code: 'email_not_confirmed', message: AUTH_ERROR_MESSAGES.email_not_confirmed };
  }
  if (rawCode === 'invalid_credentials' || rawMessage.includes('invalid login credentials')) {
    return { code: 'invalid_credentials', message: AUTH_ERROR_MESSAGES.invalid_credentials };
  }
  if (rawCode === 'otp_expired' || rawMessage.includes('expired') || rawMessage.includes('token has expired') || rawMessage.includes('invalid token')) {
    return { code: 'expired_link', message: AUTH_ERROR_MESSAGES.expired_link };
  }
  if (rawCode === 'weak_password' || rawMessage.includes('weak password') || rawMessage.includes('password should be')) {
    return { code: 'weak_password', message: AUTH_ERROR_MESSAGES.weak_password };
  }
  if (rawCode === 'same_password' || rawMessage.includes('different from the old password')) {
    return { code: 'same_password', message: AUTH_ERROR_MESSAGES.same_password };
  }
  if (rawCode === 'user_already_exists' || rawMessage.includes('already registered')) {
    return { code: 'email_in_use', message: AUTH_ERROR_MESSAGES.email_in_use };
  }
  if (rawMessage.includes('fetch') || rawMessage.includes('network')) {
    return { code: 'network_error', message: AUTH_ERROR_MESSAGES.network_error };
  }

  return { code: 'unknown_auth_error', message: AUTH_ERROR_MESSAGES.unknown_auth_error };
}
