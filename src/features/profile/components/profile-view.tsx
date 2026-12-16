'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ImageIcon,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Settings,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import type { StyleId } from 'inkfolk';
import { Avatar } from 'inkfolk/react';
import { useForm } from 'react-hook-form';
import { UserAvatar } from '@/components/navigation/user-avatar';
import { formatAuthProviderName } from '@/core/auth/session-policy';
import { SetPasswordForm } from '@/features/account-settings/components/set-password-form';
import { updateProfileAction } from '@/features/profile/actions/update-profile.action';
import {
  AVATAR_GENDER_OPTIONS,
  INKFOLK_CATEGORY_OPTIONS,
  buildInkfolkTraits,
  resolveUserAvatarSeed,
  type AvatarGenderPreference,
} from '@/features/profile/lib/avatar';
import {
  updateProfileSchema,
  type UpdateProfileInput,
} from '@/features/profile/schemas/profile.schema';
import type { UserProfileViewData } from '@/features/profile/types/profile.types';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { cn } from '@/lib/utils';

interface ProfileViewProps {
  profile: UserProfileViewData;
}

const GENDER_LABELS: Record<AvatarGenderPreference, string> = {
  auto: 'Auto',
  feminine: 'Feminine',
  masculine: 'Masculine',
};

export function ProfileView({ profile }: ProfileViewProps) {
  const router = useRouter();
  const { refreshUser } = useSupabaseAuth();
  const [selectedStyle, setSelectedStyle] = useState<StyleId>(profile.avatarStyle);
  const [selectedGender, setSelectedGender] = useState<AvatarGenderPreference>(
    profile.avatarGender,
  );
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarStatus, setAvatarStatus] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [passwordSuccessMessage, setPasswordSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      fullName: profile.fullName,
    },
  });

  const avatarSeed = resolveUserAvatarSeed(profile.id, profile.fullName);

  const onSubmit = async (values: UpdateProfileInput) => {
    setStatusMessage(null);
    setErrorMessage(null);

    const outcome = await updateProfileAction({
      fullName: values.fullName,
      avatarStyle: selectedStyle,
      avatarGender: selectedGender,
    });
    if (!outcome.ok) {
      setErrorMessage(outcome.message);
      return;
    }

    await refreshUser();
    router.refresh();
    setStatusMessage('Your profile has been updated.');
  };

  const handleSaveAvatar = async () => {
    setAvatarStatus(null);
    setAvatarError(null);
    setAvatarSaving(true);
    try {
      const currentName = getValues('fullName').trim() || profile.fullName;
      const outcome = await updateProfileAction({
        fullName: currentName,
        avatarStyle: selectedStyle,
        avatarGender: selectedGender,
      });
      if (!outcome.ok) {
        setAvatarError(outcome.message);
        return;
      }

      await refreshUser();
      router.refresh();
      setAvatarStatus('Your profile image preferences have been updated.');
    } finally {
      setAvatarSaving(false);
    }
  };

  const formattedCreatedAt = new Date(profile.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">My Profile</h1>
          <p className="cs-subtitle-page mt-1">
            Manage your CyberSentinel display identity, connected providers, and account shortcuts.
          </p>
        </div>

        <Link
          href="/settings/account"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] transition-colors hover:bg-[#193537]"
        >
          <Settings className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Account Settings</span>
        </Link>
      </div>

      {!profile.schemaReady && (
        <div
          role="status"
          className="mb-4 rounded-lg border border-[#3F3412] bg-[#26200D]/75 p-3 text-[11.5px] text-[#FDE68A]"
        >
          Database profile tables (<code className="font-mono">public.profiles</code> /{' '}
          <code className="font-mono">public.user_preferences</code>) are awaiting SQL migration
          deployment on this Supabase project. Identity fields continue reading from verified
          Supabase Auth metadata.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Identity Summary Card */}
        <section className="cs-card p-5 lg:col-span-5" aria-label="Account identity summary">
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E3B3E] bg-[#102325] text-[15px] font-semibold text-[#37E5DB]">
              <UserAvatar
                avatarUrl={profile.avatarUrl}
                seed={avatarSeed}
                alt={profile.fullName}
                size={56}
                avatarStyle={selectedStyle}
                avatarGender={selectedGender}
                motion={!profile.preferences.reducedMotion}
              />
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-[16px] font-semibold text-[#FBFBFB]">
                {profile.fullName}
              </h2>
              <p className="truncate text-[12px] text-[#9A9E9F]">
                {profile.email ?? 'Email managed by provider'}
              </p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 border-t border-[#162325] pt-4 text-[12px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-1.5 text-[#8A9496]">
                <Mail className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                <span>Email verification</span>
              </dt>
              <dd
                className={cn(
                  'rounded px-2 py-0.5 text-[10.5px] font-medium',
                  profile.emailVerified
                    ? 'border border-[#1B3A3C] bg-[#102627] text-[#37E5DB]'
                    : 'border border-[#3F3412] bg-[#26200D] text-[#FDE68A]',
                )}
              >
                {profile.emailVerified ? 'Verified' : 'Pending verification'}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-1.5 text-[#8A9496]">
                <Calendar className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                <span>Account created</span>
              </dt>
              <dd className="cs-mono-meta text-[#E6EBEB]">{formattedCreatedAt}</dd>
            </div>

            <div className="flex items-start justify-between gap-2">
              <dt className="flex items-center gap-1.5 text-[#8A9496]">
                <KeyRound className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                <span>Sign-in providers</span>
              </dt>
              <dd className="flex flex-wrap justify-end gap-1.5">
                {profile.providers.length > 0 ? (
                  profile.providers.map((provider) => (
                    <span
                      key={provider}
                      className="rounded border border-[#1E3B3E] bg-[#0D1E20] px-2 py-0.5 text-[10.5px] text-[#37E5DB]"
                    >
                      {formatAuthProviderName(provider)}
                    </span>
                  ))
                ) : (
                  <span className="text-[#9A9E9F]">Supabase Auth</span>
                )}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-1.5 text-[#8A9496]">
                <Lock className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                <span>Account password</span>
              </dt>
              <dd
                className={cn(
                  'rounded px-2 py-0.5 text-[10.5px] font-medium',
                  profile.hasPasswordIdentity
                    ? 'border border-[#1B3A3C] bg-[#102627] text-[#37E5DB]'
                    : 'border border-[#3F3412] bg-[#26200D] text-[#FDE68A]',
                )}
              >
                {profile.hasPasswordIdentity ? 'Configured' : 'Not set'}
              </dd>
            </div>
          </dl>

          <div className="mt-5 grid grid-cols-2 gap-2 border-t border-[#162325] pt-4 text-[11.5px]">
            <Link
              href="/settings/security"
              className="rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-2 text-center text-[#DDE4E4] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB]"
            >
              Security Settings
            </Link>
            <Link
              href="/settings/privacy"
              className="rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-2 text-center text-[#DDE4E4] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB]"
            >
              Privacy Controls
            </Link>
          </div>
        </section>

        {/* Editable Profile Form */}
        <section className="cs-card p-5 lg:col-span-7" aria-labelledby="edit-profile-heading">
          <div className="mb-4 flex items-center gap-2">
            <UserRound className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
            <h2 id="edit-profile-heading" className="cs-card-title text-[14px]">
              Profile Details
            </h2>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-2.5 text-[11.5px] text-[#FCA5A5]"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2 rounded-lg border border-[#1B3A3C] bg-[#102627] px-3 py-2.5 text-[11.5px] text-[#37E5DB]"
            >
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="profile-full-name"
                className="mb-1.5 block text-[11.5px] font-medium text-[#C5CDCE]"
              >
                Display name
              </label>
              <input
                id="profile-full-name"
                type="text"
                autoComplete="name"
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? 'profile-name-error' : undefined}
                className={cn(
                  'cs-auth-input h-10 w-full rounded-lg border bg-[#070D0E] px-3 text-[12.5px] text-[#FBFBFB] transition-colors focus:outline-none',
                  errors.fullName ? 'border-[#EF4444]' : 'border-[#1C292B]',
                )}
                {...register('fullName')}
              />
              {errors.fullName && (
                <p id="profile-name-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-email-readonly"
                className="mb-1.5 block text-[11.5px] font-medium text-[#C5CDCE]"
              >
                Account email (managed via authentication)
              </label>
              <input
                id="profile-email-readonly"
                type="email"
                readOnly
                value={profile.email ?? ''}
                className="h-10 w-full cursor-not-allowed rounded-lg border border-[#162325] bg-[#060B0C] px-3 text-[12.5px] text-[#8A9496] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-[#8A9496]">
                To change your authentication email with verification, visit{' '}
                <Link href="/settings/account" className="text-[#19C0BA] hover:underline">
                  Account Settings
                </Link>
                .
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5 text-[11px] text-[#8A9496]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                <span>Protected by Supabase Row Level Security</span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#19C0BA]/65 bg-[#132E30] px-4 text-[12px] font-medium text-[#37E5DB] transition-colors hover:bg-[#183B3E] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>{isSubmitting ? 'Saving...' : 'Save Profile'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Profile Image (Inkfolk Avatars by Category) */}
        <section
          id="profile-image"
          className="cs-card p-5 lg:col-span-12"
          aria-labelledby="profile-image-heading"
        >
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
                <h2 id="profile-image-heading" className="cs-card-title text-[14px]">
                  Profile Image
                </h2>
              </div>
              <p className="mt-1 text-[12px] text-[#9A9E9F]">
                {profile.avatarUrl
                  ? 'Your Google or GitHub profile photo is currently active. Choose an Inkfolk avatar category below as your automatic fallback whenever a provider photo is unavailable.'
                  : 'No Google or GitHub profile photo was provided for this account. Choose an Inkfolk avatar category for your profile image.'}
              </p>
            </div>

            <div className="flex items-center gap-1.5" role="group" aria-label="Avatar presentation">
              {AVATAR_GENDER_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selectedGender === option}
                  onClick={() => setSelectedGender(option)}
                  className={cn(
                    'rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors',
                    selectedGender === option
                      ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                      : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]',
                  )}
                >
                  {GENDER_LABELS[option]}
                </button>
              ))}
            </div>
          </div>

          {avatarError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-2.5 text-[11.5px] text-[#FCA5A5]"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{avatarError}</span>
            </div>
          )}

          {avatarStatus && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2 rounded-lg border border-[#1B3A3C] bg-[#102627] px-3 py-2.5 text-[11.5px] text-[#37E5DB]"
            >
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{avatarStatus}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {INKFOLK_CATEGORY_OPTIONS.map((option) => {
              const isSelected = selectedStyle === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedStyle(option.id)}
                  className={cn(
                    'flex flex-col items-center rounded-xl border p-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                    isSelected
                      ? 'border-[#19C0BA] bg-[#102627] text-[#FBFBFB]'
                      : 'border-[#1C292B] bg-[#080F11] text-[#C5CDCE] hover:border-[#2A4246]',
                  )}
                >
                  <div className="mb-2 flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg border border-[#1E3B3E] bg-[#0D1A1C]">
                    <Avatar
                      variant={option.id}
                      seed={avatarSeed}
                      size={48}
                      shape="square"
                      alt={`${option.name} avatar preview`}
                      motion={false}
                      traits={buildInkfolkTraits(selectedGender)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <span className="text-[12px] font-semibold text-[#FBFBFB]">{option.name}</span>
                  <span className="mt-0.5 text-[10px] tracking-wide text-[#37E5DB] uppercase">
                    {option.category}
                  </span>
                  <span className="mt-1 line-clamp-2 text-[10.5px] leading-snug text-[#8A9496]">
                    {option.description}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#162325] pt-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#1E3B3E] bg-[#102325]">
                <UserAvatar
                  avatarUrl={profile.avatarUrl}
                  seed={avatarSeed}
                  alt={profile.fullName}
                  size={36}
                  avatarStyle={selectedStyle}
                  avatarGender={selectedGender}
                  motion={!profile.preferences.reducedMotion}
                />
              </div>
              <p className="text-[11.5px] text-[#9A9E9F]">
                {profile.avatarUrl ? 'Provider photo active' : 'Selected category:'}{' '}
                <span className="font-medium text-[#E6EBEB]">
                  {INKFOLK_CATEGORY_OPTIONS.find((item) => item.id === selectedStyle)?.name ??
                    selectedStyle}
                </span>
              </p>
            </div>

            <button
              type="button"
              disabled={avatarSaving}
              aria-busy={avatarSaving}
              onClick={() => void handleSaveAvatar()}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#19C0BA]/65 bg-[#132E30] px-4 text-[12px] font-medium text-[#37E5DB] transition-colors hover:bg-[#183B3E] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {avatarSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>{avatarSaving ? 'Saving...' : 'Save Profile Image'}</span>
            </button>
          </div>
        </section>

        {/* Set Account Password (for OAuth users without a local password) */}
        <section
          id="set-password"
          className="cs-card p-5 lg:col-span-12"
          aria-labelledby="profile-password-heading"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
              <h2 id="profile-password-heading" className="cs-card-title text-[14px]">
                {profile.hasPasswordIdentity ? 'Account Password' : 'Set Account Password'}
              </h2>
            </div>

            {!profile.hasPasswordIdentity && (
              <span className="rounded border border-[#3F3412] bg-[#26200D] px-2 py-0.5 text-[10.5px] font-medium text-[#FDE68A]">
                Password not set
              </span>
            )}
          </div>

          {passwordSuccessMessage && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2 rounded-lg border border-[#1B3A3C] bg-[#102627] px-3 py-2.5 text-[11.5px] text-[#37E5DB]"
            >
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{passwordSuccessMessage}</span>
            </div>
          )}

          {profile.hasPasswordIdentity ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[12px] leading-relaxed text-[#9A9E9F]">
                Your account has a local password configured. You can sign in using your email and
                password or any linked sign-in provider.
              </p>
              <Link
                href="/settings/security"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3.5 text-[12px] font-medium text-[#DDE4E4] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB]"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                <span>Update Password in Security Settings</span>
              </Link>
            </div>
          ) : (
            <div className="max-w-xl">
              <SetPasswordForm
                providers={profile.providers}
                idPrefix="profile"
                onSuccess={(msg) => setPasswordSuccessMessage(msg)}
              />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
