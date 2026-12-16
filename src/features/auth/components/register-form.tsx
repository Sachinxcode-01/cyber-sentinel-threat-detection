'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Loader2, Mail, UserRound } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { AUTH_CONFIG } from '@/config/auth.config';
import { sanitizeRedirectPath } from '@/core/auth/redirect-policy';
import { signUpAction } from '@/features/auth/actions/sign-up.action';
import { GoogleSignInButton } from '@/features/auth/components/google-sign-in-button';
import { PasswordInput } from '@/features/auth/components/password-input';
import { PasswordStrength } from '@/features/auth/components/password-strength';
import { TurnstileWidget } from '@/features/auth/components/turnstile-widget';
import { registerSchema, type RegisterInput } from '@/features/auth/schemas/register.schema';
import type { EnabledOAuthProviders } from '@/lib/supabase/env';
import { cn } from '@/lib/utils';

interface RegisterFormProps {
  supabaseConfigured?: boolean;
  oauthProviders?: EnabledOAuthProviders;
  turnstileSiteKey?: string | null;
}

export function RegisterForm({
  supabaseConfigured = true,
  oauthProviders = { google: true, github: false },
  turnstileSiteKey,
}: RegisterFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeRedirectPath(searchParams.get('next'));
  const [serverError, setServerError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetSignal, setTurnstileResetSignal] = useState(0);
  const errorBoxRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptedTerms: undefined,
      next: nextPath,
    },
  });

  const watchedPassword = useWatch({ control, name: 'password', defaultValue: '' });

  useEffect(() => {
    if (serverError) {
      errorBoxRef.current?.focus();
    }
  }, [serverError]);

  const activeTurnstileSiteKey =
    turnstileSiteKey === undefined
      ? (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null)
      : (turnstileSiteKey || null);
  const requiresTurnstile = Boolean(activeTurnstileSiteKey);

  const onSubmit = async (values: RegisterInput) => {
    setServerError(null);

    if (requiresTurnstile && !turnstileToken) {
      setServerError('Please complete the security verification check before creating an account.');
      return;
    }

    let outcome;
    try {
      outcome = await signUpAction({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        confirmPassword: values.confirmPassword,
        acceptedTerms: values.acceptedTerms,
        next: nextPath,
        ...(requiresTurnstile ? { turnstileToken } : {}),
      });
    } catch {
      setServerError('Unable to reach the authentication service. Please check your connection and try again.');
      return;
    } finally {
      if (requiresTurnstile) {
        setTurnstileResetSignal((count) => count + 1);
        setTurnstileToken('');
      }
    }

    if (!outcome.ok) {
      if (outcome.fieldErrors) {
        for (const [field, msg] of Object.entries(outcome.fieldErrors)) {
          if (
            field === 'fullName' ||
            field === 'email' ||
            field === 'password' ||
            field === 'confirmPassword' ||
            field === 'acceptedTerms'
          ) {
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
    <section className="cs-card p-6 md:p-7" aria-labelledby="register-heading">
      <div className="mb-5">
        <h1 id="register-heading" className="text-[20px] font-semibold tracking-tight text-[#FBFBFB]">
          Create your account
        </h1>
        <p className="mt-1 text-[12.5px] leading-relaxed text-[#9A9E9F]">
          Establish a CyberSentinel account to sync redacted scan summaries and manage security
          preferences.
        </p>
      </div>

      {!supabaseConfigured && (
        <div
          role="status"
          className="mb-4 rounded-lg border border-[#3F3412] bg-[#26200D]/75 p-3 text-[11.5px] text-[#FDE68A]"
        >
          Authentication is not configured in this environment. Set{' '}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (or{' '}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) in{' '}
          <code className="font-mono">.env.local</code> or your deployment environment variables.
        </div>
      )}

      {oauthProviders.google && (
        <>
          <GoogleSignInButton
            nextPath={nextPath}
            disabled={!supabaseConfigured || isSubmitting}
            onError={(msg) => {
              setServerError(msg);
            }}
          />

          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#182628]" />
            <span className="text-[10.5px] tracking-wider text-[#7D8587] uppercase">
              or register with email
            </span>
            <div className="h-px flex-1 bg-[#182628]" />
          </div>
        </>
      )}

      {serverError && (
        <div
          ref={errorBoxRef}
          role="alert"
          tabIndex={-1}
          className="mb-4 flex items-start gap-2 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-2.5 text-[11.5px] text-[#FCA5A5] focus:outline-none"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
        <div>
          <label htmlFor="register-name" className="mb-1.5 block text-[11.5px] font-medium text-[#C5CDCE]">
            Full name
          </label>
          <div className="relative">
            <UserRound
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7D8587]"
              aria-hidden="true"
            />
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? 'register-name-error' : undefined}
              placeholder="Aarav Mehta"
              className={cn(
                'cs-auth-input h-10 w-full rounded-lg border bg-[#070D0E] pr-3 pl-9 text-[12.5px] text-[#FBFBFB] transition-colors focus:outline-none',
                errors.fullName && 'cs-input-error',
              )}
              {...register('fullName')}
            />
          </div>
          {errors.fullName && (
            <p id="register-name-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
              {errors.fullName.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="register-email" className="mb-1.5 block text-[11.5px] font-medium text-[#C5CDCE]">
            Email address
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7D8587]"
              aria-hidden="true"
            />
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'register-email-error' : undefined}
              placeholder="analyst@example.com"
              className={cn(
                'cs-auth-input h-10 w-full rounded-lg border bg-[#070D0E] pr-3 pl-9 text-[12.5px] text-[#FBFBFB] transition-colors focus:outline-none',
                errors.email && 'cs-input-error',
              )}
              {...register('email')}
            />
          </div>
          {errors.email && (
            <p id="register-email-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="register-password" className="mb-1.5 block text-[11.5px] font-medium text-[#C5CDCE]">
            Password
          </label>
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            hasError={Boolean(errors.password)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby="register-password-strength register-password-error"
            placeholder={`At least ${AUTH_CONFIG.minPasswordLength} characters`}
            {...register('password')}
          />
          <PasswordStrength id="register-password-strength" password={watchedPassword ?? ''} />
          {errors.password && (
            <p id="register-password-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
              {errors.password.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-confirm-password"
            className="mb-1.5 block text-[11.5px] font-medium text-[#C5CDCE]"
          >
            Confirm password
          </label>
          <PasswordInput
            id="register-confirm-password"
            autoComplete="new-password"
            hasError={Boolean(errors.confirmPassword)}
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? 'register-confirm-error' : undefined}
            placeholder="Re-enter your password"
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <p id="register-confirm-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <div>
          <label className="flex items-start gap-2.5 text-[11.5px] leading-snug text-[#9A9E9F]">
            <input
              type="checkbox"
              aria-invalid={Boolean(errors.acceptedTerms)}
              aria-describedby={errors.acceptedTerms ? 'register-terms-error' : undefined}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border border-[#233B3E] bg-[#070D0E] accent-[#19C0BA]"
              {...register('acceptedTerms')}
            />
            <span>
              I acknowledge the{' '}
              <Link href="/privacy" className="text-[#19C0BA] hover:text-[#37E5DB] hover:underline">
                Privacy Policy
              </Link>{' '}
              and{' '}
              <Link href="/terms" className="text-[#19C0BA] hover:text-[#37E5DB] hover:underline">
                Terms &amp; Conditions
              </Link>
              .
            </span>
          </label>
          {errors.acceptedTerms && (
            <p id="register-terms-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
              {errors.acceptedTerms.message}
            </p>
          )}
        </div>

        {activeTurnstileSiteKey && (
          <TurnstileWidget
            siteKey={activeTurnstileSiteKey}
            action="signup"
            resetSignal={turnstileResetSignal}
            onTokenChange={setTurnstileToken}
          />
        )}

        <button
          type="submit"
          disabled={!supabaseConfigured || isSubmitting || (requiresTurnstile && !turnstileToken)}
          aria-busy={isSubmitting}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#19C0BA]/65 bg-[#132E30] text-[12.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#183B3E] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{isSubmitting ? 'Creating account...' : 'Create Account'}</span>
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#162325] pt-4 text-[11.5px]">
        <p className="text-[#8A9496]">
          Already have an account?{' '}
          <Link
            href={nextPath !== '/dashboard' ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}
            className="font-medium text-[#19C0BA] hover:text-[#37E5DB]"
          >
            Sign in
          </Link>
        </p>

        <Link href="/dashboard" className="text-[#9A9E9F] transition-colors hover:text-[#E6EBEB]">
          Continue as guest
        </Link>
      </div>
    </section>
  );
}
