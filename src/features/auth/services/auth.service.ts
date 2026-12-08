import { AUTH_CONFIG } from '@/config/auth.config';
import type { PasswordStrengthResult } from '@/features/auth/types/auth.types';

/**
 * Masks an email address for UI verification panels (e.g., "an***@example.com").
 */
export function maskEmailAddress(email: string | null | undefined): string {
  if (!email) return 'your email address';
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0) return 'your email address';
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  if (!domain) return 'your email address';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

/**
 * Evaluates password strength based on length, character variety, and common pattern checks
 * without imposing arbitrary composition bans that hinder password managers or passphrases.
 */
export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  if (!password || password.length < AUTH_CONFIG.minPasswordLength) {
    return {
      score: password.length > 0 ? 1 : 0,
      label: password.length > 0 ? 'Weak' : 'Too short',
      guidance: `Use at least ${AUTH_CONFIG.minPasswordLength} characters; passphrases of 3+ words work well.`,
      meetsMinimum: false,
    };
  }

  let variety = 0;
  if (/[a-z]/.test(password)) variety += 1;
  if (/[A-Z]/.test(password)) variety += 1;
  if (/\d/.test(password)) variety += 1;
  if (/[^A-Za-z0-9]/.test(password)) variety += 1;

  const uniqueChars = new Set(password).size;
  if (uniqueChars < 5) {
    return {
      score: 1,
      label: 'Weak',
      guidance: 'Avoid repeating the same few characters.',
      meetsMinimum: true,
    };
  }

  if (password.length >= 20 || (password.length >= 16 && variety >= 3)) {
    return {
      score: 4,
      label: 'Very strong',
      guidance: 'Strong length and entropy.',
      meetsMinimum: true,
    };
  }

  if (password.length >= 14 || variety >= 3) {
    return {
      score: 3,
      label: 'Strong',
      guidance: 'Meets CyberSentinel passphrase recommendations.',
      meetsMinimum: true,
    };
  }

  return {
    score: 2,
    label: 'Fair',
    guidance: 'Valid length. Adding more words or characters improves resilience.',
    meetsMinimum: true,
  };
}
