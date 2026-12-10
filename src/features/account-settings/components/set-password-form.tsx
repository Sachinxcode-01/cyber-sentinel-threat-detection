'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { AUTH_CONFIG } from '@/config/auth.config';
import { formatExternalProviderList } from '@/core/auth/session-policy';
import { setAccountPasswordAction } from '@/features/account-settings/actions/settings.actions';
import { PasswordInput } from '@/features/auth/components/password-input';
import { PasswordStrength } from '@/features/auth/components/password-strength';
import { setPasswordSchema, type SetPasswordInput } from '@/features/auth/schemas/password.schema';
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
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const form = useForm<SetPasswordInput>({
    resolver: zodResolver(setPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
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

  const passwordInputId = `${idPrefix}-set-password`;
  const confirmInputId = `${idPrefix}-set-confirm-password`;
  const strengthId = `${idPrefix}-set-password-strength`;
  const passwordErrorId = `${idPrefix}-set-password-error`;
  const confirmErrorId = `${idPrefix}-set-confirm-error`;

  return (
    <div className="space-y-3.5">
      <p className="text-[12px] leading-relaxed text-[#9A9E9F]">
        Your account is signed in through{' '}
        <span className="font-medium text-[#E6EBEB]">{providerSummary}</span> and currently has no
        local password. Set an account password below so you can also sign in with your email and
        password.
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
      </form>
    </div>
  );
}
