'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { AUTH_CONFIG } from '@/config/auth.config';
import { completePasswordResetAction } from '@/features/auth/actions/password-recovery.action';
import { PasswordInput } from '@/features/auth/components/password-input';
import { PasswordStrength } from '@/features/auth/components/password-strength';
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from '@/features/auth/schemas/password.schema';

interface ResetPasswordFormProps {
  hasValidSession: boolean;
}

export function ResetPasswordForm({ hasValidSession }: ResetPasswordFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const watchedPassword = useWatch({ control, name: 'password', defaultValue: '' });

  if (!hasValidSession) {
    return (
      <section className="cs-card p-6 md:p-7" aria-labelledby="invalid-recovery-heading">
        <div className="mb-3 flex items-center gap-2 text-[#FCA5A5]">
          <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <h1 id="invalid-recovery-heading" className="text-[18px] font-semibold text-[#FBFBFB]">
            Recovery link expired or invalid
          </h1>
        </div>
        <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">
          Your password recovery session could not be verified or has expired. Request a fresh reset
          link to continue.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <Link
            href="/forgot-password"
            className="inline-flex items-center rounded-lg border border-[#19C0BA]/65 bg-[#132E30] px-4 py-2 text-[12px] font-medium text-[#37E5DB] hover:bg-[#183B3E]"
          >
            Request New Reset Link
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center rounded-lg border border-[#1C292B] bg-[#0B1113] px-4 py-2 text-[12px] text-[#B8C0C1] hover:text-[#FBFBFB]"
          >
            Return to Sign In
          </Link>
        </div>
      </section>
    );
  }

  const onSubmit = async (values: ResetPasswordInput) => {
    setServerError(null);
    const outcome = await completePasswordResetAction({
      password: values.password,
      confirmPassword: values.confirmPassword,
    });

    if (!outcome.ok) {
      if (outcome.fieldErrors) {
        for (const [field, msg] of Object.entries(outcome.fieldErrors)) {
          if (field === 'password' || field === 'confirmPassword') {
            setError(field, { message: msg });
          }
        }
      }
      setServerError(outcome.message);
      return;
    }

    router.push(outcome.data.redirectTo);
    router.refresh();
  };

  return (
    <section className="cs-card p-6 md:p-7" aria-labelledby="reset-password-heading">
      <div className="mb-5">
        <h1
          id="reset-password-heading"
          className="text-[20px] font-semibold tracking-tight text-[#FBFBFB]"
        >
          Choose a new password
        </h1>
        <p className="mt-1 text-[12.5px] leading-relaxed text-[#9A9E9F]">
          After updating your password, active recovery sessions are ended and you will sign in
          again.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-2.5 text-[11.5px] text-[#FCA5A5]"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
        <div>
          <label
            htmlFor="reset-password"
            className="mb-1.5 block text-[11.5px] font-medium text-[#C5CDCE]"
          >
            New password
          </label>
          <PasswordInput
            id="reset-password"
            autoComplete="new-password"
            hasError={Boolean(errors.password)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby="reset-password-strength reset-password-error"
            placeholder={`At least ${AUTH_CONFIG.minPasswordLength} characters`}
            {...register('password')}
          />
          <PasswordStrength id="reset-password-strength" password={watchedPassword ?? ''} />
          {errors.password && (
            <p id="reset-password-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
              {errors.password.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="reset-confirm-password"
            className="mb-1.5 block text-[11.5px] font-medium text-[#C5CDCE]"
          >
            Confirm new password
          </label>
          <PasswordInput
            id="reset-confirm-password"
            autoComplete="new-password"
            hasError={Boolean(errors.confirmPassword)}
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? 'reset-confirm-error' : undefined}
            placeholder="Re-enter your new password"
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <p id="reset-confirm-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#19C0BA]/65 bg-[#132E30] text-[12.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#183B3E] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{isSubmitting ? 'Updating password...' : 'Update Password'}</span>
        </button>
      </form>
    </section>
  );
}
