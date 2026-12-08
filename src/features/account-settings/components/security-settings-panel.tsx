'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2, KeyRound, Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { AUTH_CONFIG } from '@/config/auth.config';
import {
  changePasswordAction,
  sendPasswordSetupForOAuthAction,
} from '@/features/account-settings/actions/settings.actions';
import { signOutAction } from '@/features/auth/actions/sign-out.action';
import { PasswordInput } from '@/features/auth/components/password-input';
import { PasswordStrength } from '@/features/auth/components/password-strength';
import {
  changePasswordSchema,
  type ChangePasswordInput,
} from '@/features/auth/schemas/password.schema';
import type { UserProfileViewData } from '@/features/profile/types/profile.types';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { useSessionScanStore } from '@/stores/session-scan.store';

interface SecuritySettingsPanelProps {
  profile: UserProfileViewData;
}

export function SecuritySettingsPanel({ profile }: SecuritySettingsPanelProps) {
  const router = useRouter();
  const { signOut } = useSupabaseAuth();
  const resetSession = useSessionScanStore((s) => s.resetSession);

  const [passwordNotice, setPasswordNotice] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const [oauthSetupPending, setOauthSetupPending] = useState(false);
  const [signOutPending, setSignOutPending] = useState<'local' | 'global' | null>(null);

  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const watchedNewPassword = useWatch({
    control: form.control,
    name: 'newPassword',
    defaultValue: '',
  });

  const onChangePassword = async (values: ChangePasswordInput) => {
    setPasswordNotice(null);
    const outcome = await changePasswordAction(values);
    if (!outcome.ok) {
      if (outcome.fieldErrors) {
        for (const [field, msg] of Object.entries(outcome.fieldErrors)) {
          if (
            field === 'currentPassword' ||
            field === 'newPassword' ||
            field === 'confirmPassword'
          ) {
            form.setError(field, { message: msg });
          }
        }
      }
      setPasswordNotice({ tone: 'error', text: outcome.message });
      return;
    }

    form.reset();
    setPasswordNotice({ tone: 'success', text: outcome.data.message });
  };

  const handleOAuthPasswordSetup = async () => {
    setPasswordNotice(null);
    setOauthSetupPending(true);
    try {
      const outcome = await sendPasswordSetupForOAuthAction();
      if (!outcome.ok) {
        setPasswordNotice({ tone: 'error', text: outcome.message });
        return;
      }
      setPasswordNotice({ tone: 'success', text: outcome.data.message });
    } finally {
      setOauthSetupPending(false);
    }
  };

  const handleSignOut = async (scope: 'local' | 'global') => {
    setSignOutPending(scope);
    try {
      await signOutAction(scope);
      resetSession();
      await signOut();
      router.push('/login?status=signed_out');
      router.refresh();
    } finally {
      setSignOutPending(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Password Management */}
      <section className="cs-card max-w-2xl p-5" aria-labelledby="security-password-heading">
        <div className="mb-3 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 id="security-password-heading" className="cs-card-title text-[14px]">
            Password &amp; Credentials
          </h2>
        </div>

        {profile.hasPasswordIdentity ? (
          <form onSubmit={form.handleSubmit(onChangePassword)} className="space-y-3.5" noValidate>
            <div>
              <label
                htmlFor="security-current-password"
                className="mb-1 block text-[11.5px] font-medium text-[#C5CDCE]"
              >
                Current password
              </label>
              <PasswordInput
                id="security-current-password"
                autoComplete="current-password"
                hasError={Boolean(form.formState.errors.currentPassword)}
                placeholder="Enter your current password"
                {...form.register('currentPassword')}
              />
              {form.formState.errors.currentPassword && (
                <p role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
                  {form.formState.errors.currentPassword.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="security-new-password"
                className="mb-1 block text-[11.5px] font-medium text-[#C5CDCE]"
              >
                New password
              </label>
              <PasswordInput
                id="security-new-password"
                autoComplete="new-password"
                hasError={Boolean(form.formState.errors.newPassword)}
                placeholder={`At least ${AUTH_CONFIG.minPasswordLength} characters`}
                {...form.register('newPassword')}
              />
              <PasswordStrength password={watchedNewPassword ?? ''} />
              {form.formState.errors.newPassword && (
                <p role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
                  {form.formState.errors.newPassword.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="security-confirm-password"
                className="mb-1 block text-[11.5px] font-medium text-[#C5CDCE]"
              >
                Confirm new password
              </label>
              <PasswordInput
                id="security-confirm-password"
                autoComplete="new-password"
                hasError={Boolean(form.formState.errors.confirmPassword)}
                placeholder="Re-enter your new password"
                {...form.register('confirmPassword')}
              />
              {form.formState.errors.confirmPassword && (
                <p role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
                  {form.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>

            {passwordNotice && (
              <p
                role={passwordNotice.tone === 'error' ? 'alert' : 'status'}
                className={`flex items-start gap-1.5 text-[11.5px] ${
                  passwordNotice.tone === 'error' ? 'text-[#FCA5A5]' : 'text-[#37E5DB]'
                }`}
              >
                {passwordNotice.tone === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{passwordNotice.text}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#19C0BA]/65 bg-[#132E30] px-4 text-[12px] font-medium text-[#37E5DB] hover:bg-[#183B3E] disabled:opacity-50"
            >
              {form.formState.isSubmitting && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>Update Password</span>
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            <p className="text-[12px] leading-relaxed text-[#9A9E9F]">
              Your account is signed in through Google OAuth and currently has no local password.
              If you want to add email/password login without entering a current password, request a
              verified password-setup link to your account email.
            </p>

            {passwordNotice && (
              <p
                role={passwordNotice.tone === 'error' ? 'alert' : 'status'}
                className={`flex items-start gap-1.5 text-[11.5px] ${
                  passwordNotice.tone === 'error' ? 'text-[#FCA5A5]' : 'text-[#37E5DB]'
                }`}
              >
                {passwordNotice.tone === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{passwordNotice.text}</span>
              </p>
            )}

            <button
              type="button"
              disabled={oauthSetupPending}
              onClick={() => void handleOAuthPasswordSetup()}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#1E3B3E] bg-[#0F1E20] px-4 text-[12px] font-medium text-[#DDE4E4] hover:border-[#19C0BA] hover:text-[#37E5DB] disabled:opacity-50"
            >
              {oauthSetupPending && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>Send Verified Password Setup Link</span>
            </button>
          </div>
        )}
      </section>

      {/* Session Termination */}
      <section className="cs-card max-w-2xl p-5" aria-labelledby="security-session-heading">
        <div className="mb-2 flex items-center gap-2">
          <LogOut className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 id="security-session-heading" className="cs-card-title text-[14px]">
            Session Controls
          </h2>
        </div>

        <p className="mb-4 text-[12px] leading-relaxed text-[#9A9E9F]">
          Sign out from this browser or revoke all active Supabase refresh sessions across devices.
          Note: existing short-lived JWT access tokens remain valid until their configured expiry
          window.
        </p>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={signOutPending !== null}
            onClick={() => void handleSignOut('local')}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#1C292B] bg-[#0B1113] px-4 text-[12px] font-medium text-[#E6EBEB] hover:border-[#19C0BA] hover:text-[#37E5DB] disabled:opacity-50"
          >
            {signOutPending === 'local' && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            <span>Sign Out This Device</span>
          </button>

          <button
            type="button"
            disabled={signOutPending !== null}
            onClick={() => void handleSignOut('global')}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-4 text-[12px] font-medium text-[#FCA5A5] hover:bg-[#3B191D] disabled:opacity-50"
          >
            {signOutPending === 'global' && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            <span>Sign Out All Sessions</span>
          </button>
        </div>
      </section>

      {/* Honest MFA Status */}
      <section className="cs-card max-w-2xl p-5" aria-labelledby="security-mfa-heading">
        <div className="mb-2 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 id="security-mfa-heading" className="cs-card-title text-[14px]">
            Multi-Factor Authentication (MFA)
          </h2>
        </div>
        <p className="text-[12px] leading-relaxed text-[#9A9E9F]">
          TOTP enrollment is not enabled in Phase 05. Google OAuth accounts benefit from your Google
          account&apos;s own 2-Step Verification and passkey protections.
        </p>
      </section>
    </div>
  );
}
