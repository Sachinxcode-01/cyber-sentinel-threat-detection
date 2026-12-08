import type { AuthErrorCode } from '@/core/auth/auth-errors';

export type AuthActionResult<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | {
      ok: false;
      code: AuthErrorCode | 'validation_error' | 'csrf_rejected';
      message: string;
      fieldErrors?: Record<string, string>;
    };

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too short' | 'Weak' | 'Fair' | 'Strong' | 'Very strong';
  guidance: string;
  meetsMinimum: boolean;
}
