import { describe, expect, it } from 'vitest';
import { getSafeAuthErrorMessage, mapSupabaseAuthError } from '@/core/auth/auth-errors';
import { loginSchema } from '@/features/auth/schemas/login.schema';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  setPasswordSchema,
} from '@/features/auth/schemas/password.schema';
import { registerSchema } from '@/features/auth/schemas/register.schema';
import {
  evaluatePasswordStrength,
  maskEmailAddress,
} from '@/features/auth/services/auth.service';
import { updateProfileSchema } from '@/features/profile/schemas/profile.schema';
import {
  accountDeleteSchema,
  emailChangeSchema,
  userPreferencesSchema,
} from '@/features/account-settings/schemas/settings.schema';

describe('Authentication validation & safe error mapping', () => {
  it('validates login inputs and rejects invalid emails or empty passwords', () => {
    expect(
      loginSchema.safeParse({ email: 'analyst@example.com', password: 'correct-horse-battery' }).success,
    ).toBe(true);
    expect(loginSchema.safeParse({ email: 'not-an-email', password: 'secret' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'analyst@example.com', password: '' }).success).toBe(false);
  });

  it('enforces >=12 char passphrase policy, confirmation match, and terms acceptance on registration', () => {
    const valid = registerSchema.safeParse({
      fullName: 'Aarav Mehta',
      email: 'aarav@example.com',
      password: 'correct horse battery staple',
      confirmPassword: 'correct horse battery staple',
      acceptedTerms: true,
    });
    expect(valid.success).toBe(true);

    const shortPw = registerSchema.safeParse({
      fullName: 'Aarav Mehta',
      email: 'aarav@example.com',
      password: 'short',
      confirmPassword: 'short',
      acceptedTerms: true,
    });
    expect(shortPw.success).toBe(false);

    const mismatch = registerSchema.safeParse({
      fullName: 'Aarav Mehta',
      email: 'aarav@example.com',
      password: 'twelve-char-password',
      confirmPassword: 'different-password',
      acceptedTerms: true,
    });
    expect(mismatch.success).toBe(false);

    const noTerms = registerSchema.safeParse({
      fullName: 'Aarav Mehta',
      email: 'aarav@example.com',
      password: 'twelve-char-password',
      confirmPassword: 'twelve-char-password',
      acceptedTerms: false,
    });
    expect(noTerms.success).toBe(false);
  });

  it('validates password reset, password change, profile, preferences, and account deletion schemas', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'user@example.com' }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: 'invalid' }).success).toBe(false);

    expect(
      resetPasswordSchema.safeParse({
        password: 'long passphrase 2027',
        confirmPassword: 'long passphrase 2027',
      }).success,
    ).toBe(true);

    expect(
      setPasswordSchema.safeParse({
        password: 'long passphrase 2027',
        confirmPassword: 'long passphrase 2027',
      }).success,
    ).toBe(true);
    expect(
      setPasswordSchema.safeParse({
        password: 'short',
        confirmPassword: 'short',
      }).success,
    ).toBe(false);
    expect(
      setPasswordSchema.safeParse({
        password: 'long passphrase 2027',
        confirmPassword: 'different passphrase 2027',
      }).success,
    ).toBe(false);

    expect(
      changePasswordSchema.safeParse({
        currentPassword: 'old-password-1234',
        newPassword: 'old-password-1234',
        confirmPassword: 'old-password-1234',
      }).success,
    ).toBe(false);

    expect(updateProfileSchema.safeParse({ fullName: 'A' }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ fullName: 'Meera Nair' }).success).toBe(true);

    expect(emailChangeSchema.safeParse({ newEmail: 'new@example.com' }).success).toBe(true);
    expect(
      userPreferencesSchema.safeParse({
        preferredLanguage: 'hi',
        reducedMotion: true,
        notificationsEnabled: false,
        externalReputationConsent: true,
      }).success,
    ).toBe(true);
    expect(
      userPreferencesSchema.safeParse({
        preferredLanguage: 'fr',
        reducedMotion: false,
        notificationsEnabled: true,
        externalReputationConsent: false,
      }).success,
    ).toBe(false);

    expect(accountDeleteSchema.safeParse({ confirmation: 'DELETE MY ACCOUNT' }).success).toBe(true);
    expect(accountDeleteSchema.safeParse({ confirmation: 'delete' }).success).toBe(false);
  });

  it('evaluates password strength without arbitrary composition bans', () => {
    expect(evaluatePasswordStrength('short').meetsMinimum).toBe(false);
    expect(evaluatePasswordStrength('correct horse battery staple').meetsMinimum).toBe(true);
    expect(evaluatePasswordStrength('correct horse battery staple').score).toBeGreaterThanOrEqual(3);
  });

  it('masks email addresses safely for verification UI', () => {
    expect(maskEmailAddress('analyst@example.com')).toBe('an***@example.com');
    expect(maskEmailAddress('a@example.com')).toBe('a***@example.com');
    expect(maskEmailAddress('')).toBe('your email address');
  });

  it('maps raw Supabase errors to safe non-enumerating messages', () => {
    expect(mapSupabaseAuthError({ code: 'invalid_credentials' }).code).toBe('invalid_credentials');
    expect(mapSupabaseAuthError({ message: 'User already registered' }).code).toBe('email_in_use');
    expect(mapSupabaseAuthError({ message: 'Unsupported provider: google' }).code).toBe(
      'provider_unavailable',
    );
    expect(mapSupabaseAuthError({ code: 'access_denied' }).code).toBe('oauth_cancelled');
    expect(getSafeAuthErrorMessage('arbitrary_spoofed_text_from_query')).toBe(
      getSafeAuthErrorMessage('unknown_auth_error'),
    );
  });
});
