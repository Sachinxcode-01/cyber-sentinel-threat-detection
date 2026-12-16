'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { AUTH_CONFIG } from '@/config/auth.config';
import { getSafeAuthErrorMessage, mapSupabaseAuthError } from '@/core/auth/auth-errors';
import { getCurrentUser } from '@/core/auth/get-current-user';
import { hasEmailPasswordIdentity } from '@/core/auth/session-policy';
import { validateServerActionOrigin } from '@/core/security/csrf';
import {
  getRateLimitClientKey,
  getTrustedActionOrigin,
} from '@/core/security/origin-validation';
import {
  accountMutationRateLimiter,
  authRecoveryRateLimiter,
} from '@/core/security/rate-limit';
import {
  emailChangeSchema,
  userPreferencesSchema,
  type UserPreferencesInput,
} from '@/features/account-settings/schemas/settings.schema';
import {
  changePasswordSchema,
  setPasswordSchema,
  verifyExistingPasswordSchema,
} from '@/features/auth/schemas/password.schema';
import {
  markPasswordConfiguredOnUser,
  sendPasswordUpdatedNotification,
} from '@/features/auth/services/password-update.server';
import type { AuthActionResult } from '@/features/auth/types/auth.types';
import { createClient } from '@/lib/supabase/server';

export async function requestEmailChangeAction(input: {
  newEmail: string;
}): Promise<AuthActionResult<{ message: string }>> {
  const reqHeaders = await headers();
  if (!validateServerActionOrigin(reqHeaders)) {
    return {
      ok: false,
      code: 'csrf_rejected',
      message: 'Cross-site request was rejected.',
    };
  }

  const rate = accountMutationRateLimiter.check(getRateLimitClientKey(reqHeaders));
  if (!rate.allowed) {
    return {
      ok: false,
      code: 'rate_limited',
      message: getSafeAuthErrorMessage('rate_limited'),
    };
  }

  const parsed = emailChangeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'validation_error',
      message: parsed.error.issues[0]?.message ?? 'Enter a valid email address.',
      fieldErrors: {
        newEmail: parsed.error.issues[0]?.message ?? 'Enter a valid email address.',
      },
    };
  }

  const user = await getCurrentUser();
  const supabase = await createClient();
  if (!user || !supabase) {
    return {
      ok: false,
      code: 'unknown_auth_error',
      message: 'Your session has expired. Please sign in again.',
    };
  }

  if (user.email?.toLowerCase() === parsed.data.newEmail.toLowerCase()) {
    return {
      ok: false,
      code: 'validation_error',
      message: 'Enter a different email address from your current email.',
      fieldErrors: {
        newEmail: 'Enter a different email address from your current email.',
      },
    };
  }

  try {
    const origin = getTrustedActionOrigin(reqHeaders);
    const emailRedirectTo = `${origin}${AUTH_CONFIG.routes.callback}?next=/settings/account`;
    const { error } = await supabase.auth.updateUser(
      { email: parsed.data.newEmail },
      { emailRedirectTo },
    );

    if (error) {
      const mapped = mapSupabaseAuthError(error);
      return {
        ok: false,
        code: mapped.code,
        message: mapped.message,
      };
    }

    return {
      ok: true,
      data: {
        message:
          'Verification links have been sent to confirm your email change. Your current email stays active until confirmed.',
      },
    };
  } catch {
    return {
      ok: false,
      code: 'network_error',
      message: getSafeAuthErrorMessage('network_error'),
    };
  }
}

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<AuthActionResult<{ message: string }>> {
  const reqHeaders = await headers();
  if (!validateServerActionOrigin(reqHeaders)) {
    return {
      ok: false,
      code: 'csrf_rejected',
      message: 'Cross-site request was rejected.',
    };
  }

  const rate = accountMutationRateLimiter.check(getRateLimitClientKey(reqHeaders));
  if (!rate.allowed) {
    return {
      ok: false,
      code: 'rate_limited',
      message: getSafeAuthErrorMessage('rate_limited'),
    };
  }

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      ok: false,
      code: 'validation_error',
      message: parsed.error.issues[0]?.message ?? 'Please check your password fields.',
      fieldErrors,
    };
  }

  const user = await getCurrentUser();
  const supabase = await createClient();
  if (!user || !supabase || !user.email) {
    return {
      ok: false,
      code: 'unknown_auth_error',
      message: 'Your session has expired. Please sign in again.',
    };
  }

  if (!hasEmailPasswordIdentity(user)) {
    return {
      ok: false,
      code: 'validation_error',
      message:
        'This account authenticates via an external sign-in provider and does not have a local password yet. Set a password first without entering a current password.',
    };
  }

  try {
    // Re-verify the current password before allowing password replacement.
    const { error: verifyErr } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: parsed.data.currentPassword,
    });

    if (verifyErr) {
      return {
        ok: false,
        code: 'invalid_credentials',
        message: 'Current password could not be verified.',
        fieldErrors: { currentPassword: 'Current password is incorrect.' },
      };
    }

    const { error: updateErr } = await supabase.auth.updateUser({
      password: parsed.data.newPassword,
    });

    if (updateErr) {
      const mapped = mapSupabaseAuthError(updateErr);
      return {
        ok: false,
        code: mapped.code,
        message: mapped.message,
      };
    }

    const updatedAtIso = new Date().toISOString();
    await markPasswordConfiguredOnUser(supabase, user, updatedAtIso);

    // Revoke other active sessions after password replacement while keeping the current session active.
    await supabase.auth.signOut({ scope: 'others' }).catch(() => {});

    const origin = getTrustedActionOrigin(reqHeaders);
    const emailSent = await sendPasswordUpdatedNotification({
      user,
      appUrl: origin,
      updatedAtIso,
      isInitialSetup: false,
    });

    revalidatePath('/profile');
    revalidatePath('/settings/security');
    revalidatePath('/settings/account');
    revalidatePath('/dashboard');

    return {
      ok: true,
      data: {
        message: emailSent
          ? 'Your password has been updated. A confirmation email has been sent to your email address.'
          : 'Your password has been updated.',
      },
    };
  } catch {
    return {
      ok: false,
      code: 'network_error',
      message: getSafeAuthErrorMessage('network_error'),
    };
  }
}

export async function setAccountPasswordAction(input: {
  password: string;
  confirmPassword: string;
}): Promise<AuthActionResult<{ message: string }>> {
  const reqHeaders = await headers();
  if (!validateServerActionOrigin(reqHeaders)) {
    return {
      ok: false,
      code: 'csrf_rejected',
      message: 'Cross-site request was rejected.',
    };
  }

  const rate = accountMutationRateLimiter.check(getRateLimitClientKey(reqHeaders));
  if (!rate.allowed) {
    return {
      ok: false,
      code: 'rate_limited',
      message: getSafeAuthErrorMessage('rate_limited'),
    };
  }

  const parsed = setPasswordSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      ok: false,
      code: 'validation_error',
      message: parsed.error.issues[0]?.message ?? 'Please check your password fields.',
      fieldErrors,
    };
  }

  const user = await getCurrentUser();
  const supabase = await createClient();
  if (!user || !supabase) {
    return {
      ok: false,
      code: 'unknown_auth_error',
      message: 'Your session has expired. Please sign in again.',
    };
  }

  if (hasEmailPasswordIdentity(user)) {
    return {
      ok: false,
      code: 'validation_error',
      message:
        'This account already has a password configured. Use Security Settings to change your password.',
    };
  }

  try {
    const { error: updateErr } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (updateErr) {
      const rawCode = (updateErr.code ?? '').toLowerCase();
      const rawMsg = (updateErr.message ?? '').toLowerCase();
      if (rawCode === 'reauthentication_needed' || rawMsg.includes('reauthentication')) {
        return {
          ok: false,
          code: 'reauth_required',
          message:
            'Please reauthenticate or use the verified password-setup email link in Security Settings.',
        };
      }
      const mapped = mapSupabaseAuthError(updateErr);
      if (mapped.code === 'same_password') {
        // Supabase only returns same_password when encrypted_password already matches in auth.users.
        await markPasswordConfiguredOnUser(supabase, user, new Date().toISOString());
        revalidatePath('/profile');
        revalidatePath('/settings/security');
        revalidatePath('/settings/account');
        revalidatePath('/dashboard');
        return {
          ok: false,
          code: 'same_password',
          message:
            'This password is already configured on your account. Choose a different password or manage it in Security Settings.',
        };
      }
      return {
        ok: false,
        code: mapped.code,
        message: mapped.message,
      };
    }

    const updatedAtIso = new Date().toISOString();
    await markPasswordConfiguredOnUser(supabase, user, updatedAtIso);

    // Revoke other active sessions while keeping the current authenticated session active.
    await supabase.auth.signOut({ scope: 'others' }).catch(() => {});

    const origin = getTrustedActionOrigin(reqHeaders);
    const emailSent = await sendPasswordUpdatedNotification({
      user,
      appUrl: origin,
      updatedAtIso,
      isInitialSetup: true,
    });

    revalidatePath('/profile');
    revalidatePath('/settings/security');
    revalidatePath('/settings/account');
    revalidatePath('/dashboard');

    return {
      ok: true,
      data: {
        message: emailSent
          ? 'Your account password has been set and a confirmation email has been sent. You can now sign in with your email and password as well.'
          : 'Your account password has been set. You can now sign in with your email and password as well.',
      },
    };
  } catch {
    return {
      ok: false,
      code: 'network_error',
      message: getSafeAuthErrorMessage('network_error'),
    };
  }
}

export async function verifyExistingAccountPasswordAction(input: {
  currentPassword: string;
}): Promise<AuthActionResult<{ message: string }>> {
  const reqHeaders = await headers();
  if (!validateServerActionOrigin(reqHeaders)) {
    return {
      ok: false,
      code: 'csrf_rejected',
      message: 'Cross-site request was rejected.',
    };
  }

  const rate = accountMutationRateLimiter.check(getRateLimitClientKey(reqHeaders));
  if (!rate.allowed) {
    return {
      ok: false,
      code: 'rate_limited',
      message: getSafeAuthErrorMessage('rate_limited'),
    };
  }

  const parsed = verifyExistingPasswordSchema.safeParse(input);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? 'Enter your current password.';
    return {
      ok: false,
      code: 'validation_error',
      message: msg,
      fieldErrors: { currentPassword: msg },
    };
  }

  const user = await getCurrentUser();
  const supabase = await createClient();
  if (!user || !supabase || !user.email) {
    return {
      ok: false,
      code: 'unknown_auth_error',
      message: 'Your session has expired. Please sign in again.',
    };
  }

  if (hasEmailPasswordIdentity(user)) {
    revalidatePath('/profile');
    revalidatePath('/settings/security');
    revalidatePath('/dashboard');
    return {
      ok: true,
      data: {
        message: 'Your account password is already configured and active.',
      },
    };
  }

  try {
    const { error: verifyErr } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: parsed.data.currentPassword,
    });

    if (verifyErr) {
      const mapped = mapSupabaseAuthError(verifyErr);
      if (mapped.code === 'rate_limited') {
        return {
          ok: false,
          code: 'rate_limited',
          message: mapped.message,
        };
      }
      return {
        ok: false,
        code: 'invalid_credentials',
        message: 'Password could not be verified. Check your password or set a new one.',
        fieldErrors: { currentPassword: 'Password is incorrect.' },
      };
    }

    await markPasswordConfiguredOnUser(supabase, user, new Date().toISOString());

    revalidatePath('/profile');
    revalidatePath('/settings/security');
    revalidatePath('/settings/account');
    revalidatePath('/dashboard');

    return {
      ok: true,
      data: {
        message: 'Your existing password has been verified and synced with your profile.',
      },
    };
  } catch {
    return {
      ok: false,
      code: 'network_error',
      message: getSafeAuthErrorMessage('network_error'),
    };
  }
}

export async function sendPasswordSetupForOAuthAction(): Promise<
  AuthActionResult<{ message: string }>
> {
  const reqHeaders = await headers();
  if (!validateServerActionOrigin(reqHeaders)) {
    return {
      ok: false,
      code: 'csrf_rejected',
      message: 'Cross-site request was rejected.',
    };
  }

  const rate = authRecoveryRateLimiter.check(getRateLimitClientKey(reqHeaders));
  if (!rate.allowed) {
    return {
      ok: false,
      code: 'rate_limited',
      message: getSafeAuthErrorMessage('rate_limited'),
    };
  }

  const user = await getCurrentUser();
  const supabase = await createClient();
  if (!user || !supabase || !user.email) {
    return {
      ok: false,
      code: 'unknown_auth_error',
      message: 'A verified account email is required to send a password setup link.',
    };
  }

  if (hasEmailPasswordIdentity(user)) {
    return {
      ok: false,
      code: 'validation_error',
      message: 'This account already has an email/password credential. Use the password update form.',
    };
  }

  try {
    const origin = getTrustedActionOrigin(reqHeaders);
    const recoveryRedirect = `${origin}${AUTH_CONFIG.routes.callback}?next=${encodeURIComponent(AUTH_CONFIG.routes.resetPassword)}`;
    const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
      redirectTo: recoveryRedirect,
    });

    if (error) {
      const mapped = mapSupabaseAuthError(error);
      return {
        ok: false,
        code: mapped.code,
        message: mapped.message,
      };
    }

    return {
      ok: true,
      data: {
        message:
          'A verified password-setup link has been sent to your account email address.',
      },
    };
  } catch {
    return {
      ok: false,
      code: 'network_error',
      message: getSafeAuthErrorMessage('network_error'),
    };
  }
}

export async function updateUserPreferencesAction(
  input: UserPreferencesInput,
): Promise<AuthActionResult<UserPreferencesInput>> {
  const reqHeaders = await headers();
  if (!validateServerActionOrigin(reqHeaders)) {
    return {
      ok: false,
      code: 'csrf_rejected',
      message: 'Cross-site request was rejected.',
    };
  }

  const rate = accountMutationRateLimiter.check(getRateLimitClientKey(reqHeaders));
  if (!rate.allowed) {
    return {
      ok: false,
      code: 'rate_limited',
      message: getSafeAuthErrorMessage('rate_limited'),
    };
  }

  const parsed = userPreferencesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'validation_error',
      message: 'Invalid preference values supplied.',
    };
  }

  const user = await getCurrentUser();
  const supabase = await createClient();
  if (!user || !supabase) {
    return {
      ok: false,
      code: 'unknown_auth_error',
      message: 'Your session has expired. Please sign in again.',
    };
  }

  try {
    const { error } = await supabase.from('user_preferences').upsert(
      {
        user_id: user.id,
        preferred_language: parsed.data.preferredLanguage,
        reduced_motion: parsed.data.reducedMotion,
        notifications_enabled: parsed.data.notificationsEnabled,
        external_reputation_consent: parsed.data.externalReputationConsent,
      },
      { onConflict: 'user_id' },
    );

    if (error) {
      return {
        ok: false,
        code: 'network_error',
        message:
          'Unable to persist preferences to database. Ensure Supabase migrations are applied.',
      };
    }

    revalidatePath('/settings/privacy');
    revalidatePath('/settings/preferences');
    revalidatePath('/profile');

    return {
      ok: true,
      data: parsed.data,
    };
  } catch {
    return {
      ok: false,
      code: 'network_error',
      message: getSafeAuthErrorMessage('network_error'),
    };
  }
}
