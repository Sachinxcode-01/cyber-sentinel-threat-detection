'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { AUTH_CONFIG } from '@/config/auth.config';
import { formatAuthProviderName } from '@/core/auth/session-policy';
import {
  emailChangeSchema,
  type EmailChangeInput,
} from '@/features/account-settings/schemas/settings.schema';
import { requestEmailChangeAction } from '@/features/account-settings/actions/settings.actions';
import { updateProfileAction } from '@/features/profile/actions/update-profile.action';
import {
  updateProfileSchema,
  type UpdateProfileInput,
} from '@/features/profile/schemas/profile.schema';
import type { UserProfileViewData } from '@/features/profile/types/profile.types';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { cn } from '@/lib/utils';

interface AccountSettingsPanelProps {
  profile: UserProfileViewData;
  emailUpdatedNotice?: boolean;
  emailPendingNotice?: boolean;
}

export function AccountSettingsPanel({
  profile,
  emailUpdatedNotice = false,
  emailPendingNotice = false,
}: AccountSettingsPanelProps) {
  const router = useRouter();
  const { refreshUser, signOut } = useSupabaseAuth();
  const resetSession = useSessionScanStore((s) => s.resetSession);

  const [nameNotice, setNameNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null,
  );
  const [emailNotice, setEmailNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    emailUpdatedNotice
      ? { tone: 'success', text: 'Your authentication email address has been updated.' }
      : emailPendingNotice
        ? {
            tone: 'success',
            text: 'First confirmation recorded. Please also confirm the verification link sent to the other email address to finish updating your email.',
          }
        : null,
  );

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePhrase, setDeletePhrase] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);

  const nameForm = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { fullName: profile.fullName },
  });

  const emailForm = useForm<EmailChangeInput>({
    resolver: zodResolver(emailChangeSchema),
    defaultValues: { newEmail: '' },
  });

  const onSaveName = async (values: UpdateProfileInput) => {
    setNameNotice(null);
    const outcome = await updateProfileAction({ fullName: values.fullName });
    if (!outcome.ok) {
      setNameNotice({ tone: 'error', text: outcome.message });
      return;
    }
    await refreshUser();
    router.refresh();
    setNameNotice({ tone: 'success', text: 'Your profile display name has been updated.' });
  };

  const onChangeEmail = async (values: EmailChangeInput) => {
    setEmailNotice(null);
    const outcome = await requestEmailChangeAction({ newEmail: values.newEmail });
    if (!outcome.ok) {
      setEmailNotice({ tone: 'error', text: outcome.message });
      return;
    }
    emailForm.reset();
    setEmailNotice({ tone: 'success', text: outcome.data.message });
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError(null);
    setNeedsReauth(false);

    if (deletePhrase.trim() !== AUTH_CONFIG.deleteConfirmationPhrase) {
      setDeleteError(`Type "${AUTH_CONFIG.deleteConfirmationPhrase}" exactly to confirm.`);
      return;
    }

    setDeletePending(true);
    try {
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          confirmation: deletePhrase.trim(),
          password: deletePassword || undefined,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: { code?: string; message?: string };
      };

      if (!res.ok || !json.success) {
        if (json.error?.code === 'REAUTH_REQUIRED') {
          setNeedsReauth(true);
        }
        setDeleteError(
          json.error?.message ?? 'Account deletion could not be completed. Please try again.',
        );
        return;
      }

      resetSession();
      await signOut();
      router.push('/dashboard?account_deleted=1');
      router.refresh();
    } catch {
      setDeleteError('Network error while contacting the account deletion endpoint.');
    } finally {
      setDeletePending(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Display Name */}
      <section className="cs-card max-w-2xl p-5" aria-labelledby="account-name-heading">
        <div className="mb-3 flex items-center gap-2">
          <UserRound className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 id="account-name-heading" className="cs-card-title text-[14px]">
            Display Name
          </h2>
        </div>

        <form onSubmit={nameForm.handleSubmit(onSaveName)} className="space-y-3" noValidate>
          <div>
            <label
              htmlFor="account-full-name"
              className="mb-1 block text-[11.5px] font-medium text-[#C5CDCE]"
            >
              Full name
            </label>
            <input
              id="account-full-name"
              type="text"
              autoComplete="name"
              aria-invalid={Boolean(nameForm.formState.errors.fullName)}
              className={cn(
                'cs-auth-input h-10 w-full rounded-lg border bg-[#070D0E] px-3 text-[12.5px] text-[#FBFBFB] focus:outline-none',
                nameForm.formState.errors.fullName ? 'border-[#EF4444]' : 'border-[#1C292B]',
              )}
              {...nameForm.register('fullName')}
            />
            {nameForm.formState.errors.fullName && (
              <p role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
                {nameForm.formState.errors.fullName.message}
              </p>
            )}
          </div>

          {nameNotice && (
            <p
              role={nameNotice.tone === 'error' ? 'alert' : 'status'}
              className={cn(
                'flex items-center gap-1.5 text-[11.5px]',
                nameNotice.tone === 'error' ? 'text-[#FCA5A5]' : 'text-[#37E5DB]',
              )}
            >
              {nameNotice.tone === 'success' ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{nameNotice.text}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={nameForm.formState.isSubmitting}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#19C0BA]/65 bg-[#132E30] px-4 text-[12px] font-medium text-[#37E5DB] hover:bg-[#183B3E] disabled:opacity-50"
          >
            {nameForm.formState.isSubmitting && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            <span>Save Display Name</span>
          </button>
        </form>
      </section>

      {/* Email Management */}
      <section className="cs-card max-w-2xl p-5" aria-labelledby="account-email-heading">
        <div className="mb-3 flex items-center gap-2">
          <Mail className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 id="account-email-heading" className="cs-card-title text-[14px]">
            Authentication Email
          </h2>
        </div>

        <p className="mb-3 text-[12px] text-[#9A9E9F]">
          Current email:{' '}
          <span className="cs-mono-meta text-[#FBFBFB]">{profile.email ?? 'Unavailable'}</span>{' '}
          ({profile.emailVerified ? 'verified' : 'unverified'}). Email changes require confirmation
          through Supabase Auth before taking effect.
        </p>

        <form onSubmit={emailForm.handleSubmit(onChangeEmail)} className="space-y-3" noValidate>
          <div>
            <label
              htmlFor="account-new-email"
              className="mb-1 block text-[11.5px] font-medium text-[#C5CDCE]"
            >
              New email address
            </label>
            <input
              id="account-new-email"
              type="email"
              autoComplete="email"
              placeholder="new-address@example.com"
              aria-invalid={Boolean(emailForm.formState.errors.newEmail)}
              className={cn(
                'cs-auth-input h-10 w-full rounded-lg border bg-[#070D0E] px-3 text-[12.5px] text-[#FBFBFB] focus:outline-none',
                emailForm.formState.errors.newEmail ? 'border-[#EF4444]' : 'border-[#1C292B]',
              )}
              {...emailForm.register('newEmail')}
            />
            {emailForm.formState.errors.newEmail && (
              <p role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
                {emailForm.formState.errors.newEmail.message}
              </p>
            )}
          </div>

          {emailNotice && (
            <p
              role={emailNotice.tone === 'error' ? 'alert' : 'status'}
              className={cn(
                'flex items-start gap-1.5 text-[11.5px]',
                emailNotice.tone === 'error' ? 'text-[#FCA5A5]' : 'text-[#37E5DB]',
              )}
            >
              {emailNotice.tone === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{emailNotice.text}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={emailForm.formState.isSubmitting}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#1E3B3E] bg-[#0F1E20] px-4 text-[12px] font-medium text-[#DDE4E4] hover:border-[#19C0BA] hover:text-[#37E5DB] disabled:opacity-50"
          >
            {emailForm.formState.isSubmitting && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            <span>Send Email Change Verification</span>
          </button>
        </form>
      </section>

      {/* Connected Identity Providers */}
      <section className="cs-card max-w-2xl p-5" aria-labelledby="connected-providers-heading">
        <div className="mb-3 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 id="connected-providers-heading" className="cs-card-title text-[14px]">
            Connected Identity Providers
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {profile.providers.map((provider) => (
            <span
              key={provider}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#1E3B3E] bg-[#0D1E20] px-3 py-1 text-[11.5px] font-medium text-[#37E5DB]"
            >
              <span>{formatAuthProviderName(provider)}</span>
            </span>
          ))}
        </div>

        <p className="mt-3 text-[11.5px] leading-relaxed text-[#8A9496]">
          Identity linking and unlinking are managed by Supabase Auth. Unlinking your primary
          authentication provider is disabled here so your account cannot become inaccessible.
        </p>
      </section>

      {/* Danger Zone: Account Deletion */}
      <section
        id="delete-account"
        className="max-w-2xl rounded-[10px] border border-[#4A1C20] bg-[#190B0D]/85 p-5"
        aria-labelledby="delete-account-heading"
      >
        <div className="mb-2 flex items-center gap-2 text-[#FCA5A5]">
          <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <h2 id="delete-account-heading" className="text-[14px] font-semibold">
            Delete Account
          </h2>
        </div>

        <p className="text-[12px] leading-relaxed text-[#D8B4B7]">
          Permanently deletes your CyberSentinel authentication record, profile, preferences, and
          synced scan summaries. This action cannot be undone.
        </p>

        {!deleteOpen ? (
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#6B272D] bg-[#2B1215] px-4 text-[12px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#3D191E]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Request Account Deletion</span>
          </button>
        ) : (
          <form onSubmit={handleDeleteAccount} className="mt-4 space-y-3 border-t border-[#3E181C] pt-4">
            <div>
              <label
                htmlFor="delete-confirmation-phrase"
                className="mb-1 block text-[11.5px] text-[#F3D5D7]"
              >
                Type{' '}
                <code className="cs-mono-meta rounded bg-[#2B1215] px-1.5 py-0.5 text-[#FCA5A5]">
                  {AUTH_CONFIG.deleteConfirmationPhrase}
                </code>{' '}
                to confirm
              </label>
              <input
                id="delete-confirmation-phrase"
                type="text"
                value={deletePhrase}
                onChange={(e) => setDeletePhrase(e.target.value)}
                placeholder={AUTH_CONFIG.deleteConfirmationPhrase}
                className="cs-danger-input h-9 w-full rounded-lg border bg-[#110709] px-3 text-[12px] text-[#FBFBFB] focus:outline-none"
              />
            </div>

            {profile.hasPasswordIdentity && (
              <div>
                <label
                  htmlFor="delete-current-password"
                  className="mb-1 block text-[11.5px] text-[#F3D5D7]"
                >
                  Confirm your password (required for reauthentication)
                </label>
                <input
                  id="delete-current-password"
                  type="password"
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter your password"
                  className="cs-danger-input h-9 w-full rounded-lg border bg-[#110709] px-3 text-[12px] text-[#FBFBFB] focus:outline-none"
                />
              </div>
            )}

            {deleteError && (
              <div
                role="alert"
                className="rounded-lg border border-[#6B272D] bg-[#2B1215] px-3 py-2 text-[11.5px] text-[#FCA5A5]"
              >
                <p>{deleteError}</p>
                {needsReauth && (
                  <p className="mt-1">
                    <Link
                      href="/login?next=/settings/account"
                      className="font-medium text-[#37E5DB] underline"
                    >
                      Reauthenticate now
                    </Link>
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={deletePending}
                aria-busy={deletePending}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#EF4444]/70 bg-[#5B1B20] px-4 text-[12px] font-medium text-[#FEE2E2] hover:bg-[#732229] disabled:opacity-50"
              >
                {deletePending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>{deletePending ? 'Deleting account...' : 'Permanently Delete Account'}</span>
              </button>
              <button
                type="button"
                disabled={deletePending}
                onClick={() => {
                  setDeleteOpen(false);
                  setDeleteError(null);
                  setDeletePhrase('');
                  setDeletePassword('');
                }}
                className="h-9 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3.5 text-[12px] text-[#B8C0C1] hover:text-[#FBFBFB]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
