'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { AUTH_CONFIG } from '@/config/auth.config';
import { formatExternalProviderList } from '@/core/auth/session-policy';
import {
  setAccountPasswordAction,
  verifyExistingAccountPasswordAction,
} from '@/features/account-settings/actions/settings.actions';
import { PasswordInput } from '@/features/auth/components/password-input';
import { PasswordStrength } from '@/features/auth/components/password-strength';
import {
  setPasswordSchema,
  verifyExistingPasswordSchema,
  type SetPasswordInput,
  type VerifyExistingPasswordInput,
} from '@/features/auth/schemas/password.schema';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';

interface SetPasswordFormProps {
  providers: readonly string[];
  idPrefix?: string;
  onSuccess?: (message: string) => void;
}

export function SetPasswordForm({
  providers,
  idPrefix = 'profile',
  onSuccess,
}: SetPasswordFormProps) {
  const router = useRouter();
  const { refreshUser } = useSupabaseAuth();
  const [mode, setMode] = useState<'set' | 'verify'>('set');
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const form = useForm<SetPasswordInput>({
    resolver: zodResolver(setPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  const verifyForm = useForm<VerifyExistingPasswordInput>({
    resolver: zodResolver(verifyExistingPasswordSchema),
    defaultValues: {
      currentPassword: '',
    },
  });

  const watchedPassword = useWatch({
    control: form.control,
    name: 'password',
    defaultValue: '',
  });

  const providerSummary = formatExternalProviderList(providers);

  const onSubmit = async (values: SetPasswordInput) => {
    setNotice(null);
    const outcome = await setAccountPasswordAction({
      password: values.password,
      confirmPassword: values.confirmPassword,
    });

    if (!outcome.ok) {
      if (outcome.fieldErrors) {
        for (const [field, msg] of Object.entries(outcome.fieldErrors)) {
          if (field === 'password' || field === 'confirmPassword') {
            form.setError(field, { message: msg });
          }
        }
      }
      setNotice({ tone: 'error', text: outcome.message });
      return;
    }

    form.reset();
    if (onSuccess) {
      onSuccess(outcome.data.message);
    } else {
      setNotice({ tone: 'success', text: outcome.data.message });
    }
    await refreshUser();
    router.refresh();
  };

  const onVerifyExisting = async (values: VerifyExistingPasswordInput) => {
    setNotice(null);
    const outcome = await verifyExistingAccountPasswordAction({
      currentPassword: values.currentPassword,
    });

    if (!outcome.ok) {
      if (outcome.fieldErrors?.currentPassword) {
        verifyForm.setError('currentPassword', {
          message: outcome.fieldErrors.currentPassword,
        });
      }
      setNotice({ tone: 'error', text: outcome.message });
      return;
    }

    verifyForm.reset();
    if (onSuccess) {
      onSuccess(outcome.data.message);
    } else {
      setNotice({ tone: 'success', text: outcome.data.message });
    }
    await refreshUser();
    router.refresh();
  };

  const passwordInputId = `${idPrefix}-set-password`;
  const confirmInputId = `${idPrefix}-set-confirm-password`;
  const verifyPasswordInputId = `${idPrefix}-verify-existing-password`;
  const verifyErrorId = `${idPrefix}-verify-existing-error`;
  const strengthId = `${idPrefix}-set-password-strength`;
  const passwordErrorId = `${idPrefix}-set-password-error`;
  const confirmErrorId = `${idPrefix}-set-confirm-error`;

  return (
    <div className="space-y-3.5">
      <p className="text-[12px] leading-relaxed text-[#9A9E9F]">
        Your account is signed in through{' '}
        <span className="font-medium text-[#E6EBEB]">{providerSummary}</span>
        {mode === 'set'
          ? ' and currently has no local password. Set an account password below so you can also sign in with your email and password.'
          : '. If you already set a local password earlier, verify it below to sync your profile status.'}
      </p>

      {notice && (
        <div
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-[11.5px] ${
            notice.tone === 'error'
              ? 'border-[#4A1C20] bg-[#2B1215] text-[#FCA5A5]'
              : 'border-[#1B3A3C] bg-[#102627] text-[#37E5DB]'
          }`}
        >
          {notice.tone === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {mode === 'set' ? (
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
          <div>
            <label
              htmlFor={passwordInputId}
              className="mb-1.5 block text-[11.5px] font-medium text-[#C5CDCE]"
            >
              New password
            </label>
            <PasswordInput
              id={passwordInputId}
              autoComplete="new-password"
              hasError={Boolean(form.formState.errors.password)}
              aria-invalid={Boolean(form.formState.errors.password)}
              aria-describedby={
                form.formState.errors.password ? `${strengthId} ${passwordErrorId}` : strengthId
              }
              placeholder={`At least ${AUTH_CONFIG.minPasswordLength} characters`}
              {...form.register('password')}
            />
            <PasswordStrength id={strengthId} password={watchedPassword ?? ''} />
            {form.formState.errors.password && (
              <p id={passwordErrorId} role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
                {form.formState.errors.password.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={confirmInputId}
              className="mb-1.5 block text-[11.5px] font-medium text-[#C5CDCE]"
            >
              Confirm password
            </label>
            <PasswordInput
              id={confirmInputId}
              autoComplete="new-password"
              hasError={Boolean(form.formState.errors.confirmPassword)}
              aria-invalid={Boolean(form.formState.errors.confirmPassword)}
              aria-describedby={form.formState.errors.confirmPassword ? confirmErrorId : undefined}
              placeholder="Re-enter your password"
              {...form.register('confirmPassword')}
            />
            {form.formState.errors.confirmPassword && (
              <p id={confirmErrorId} role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
                {form.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={form.formState.isSubmitting}
              aria-busy={form.formState.isSubmitting}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#19C0BA]/65 bg-[#132E30] px-4 text-[12px] font-medium text-[#37E5DB] transition-colors hover:bg-[#183B3E] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {form.formState.isSubmitting && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>{form.formState.isSubmitting ? 'Setting password...' : 'Set Password'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNotice(null);
                setMode('verify');
              }}
              className="text-[11.5px] font-medium text-[#8A9496] underline-offset-2 hover:text-[#37E5DB] hover:underline"
            >
              Already set a password? Verify it
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={verifyForm.handleSubmit(onVerifyExisting)} className="space-y-3.5" noValidate>
          <div>
            <label
              htmlFor={verifyPasswordInputId}
              className="mb-1.5 block text-[11.5px] font-medium text-[#C5CDCE]"
            >
              Current password
            </label>
            <PasswordInput
              id={verifyPasswordInputId}
              autoComplete="current-password"
              hasError={Boolean(verifyForm.formState.errors.currentPassword)}
              aria-invalid={Boolean(verifyForm.formState.errors.currentPassword)}
              aria-describedby={verifyForm.formState.errors.currentPassword ? verifyErrorId : undefined}
              placeholder="Enter your existing password"
              {...verifyForm.register('currentPassword')}
            />
            {verifyForm.formState.errors.currentPassword && (
              <p id={verifyErrorId} role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
                {verifyForm.formState.errors.currentPassword.message}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={verifyForm.formState.isSubmitting}
              aria-busy={verifyForm.formState.isSubmitting}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#19C0BA]/65 bg-[#132E30] px-4 text-[12px] font-medium text-[#37E5DB] transition-colors hover:bg-[#183B3E] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {verifyForm.formState.isSubmitting && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>{verifyForm.formState.isSubmitting ? 'Verifying...' : 'Verify Password'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNotice(null);
                setMode('set');
              }}
              className="text-[11.5px] font-medium text-[#8A9496] underline-offset-2 hover:text-[#37E5DB] hover:underline"
            >
              Set a new password instead
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
