'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { sanitizeRedirectPath } from '@/core/auth/redirect-policy';
import { signInAction } from '@/features/auth/actions/sign-in.action';
import { GoogleSignInButton } from '@/features/auth/components/google-sign-in-button';
import { GitHubSignInButton } from '@/features/auth/components/oauth-sign-in-button';
import { PasswordInput } from '@/features/auth/components/password-input';
import { TurnstileWidget } from '@/features/auth/components/turnstile-widget';
import { loginSchema, type LoginInput } from '@/features/auth/schemas/login.schema';
import type { EnabledOAuthProviders } from '@/lib/supabase/env';
import { cn } from '@/lib/utils';

interface LoginFormProps {
  supabaseConfigured?: boolean;
  oauthProviders?: EnabledOAuthProviders;
  turnstileSiteKey?: string | null;
}

const STATUS_NOTICES: Record<string, string> = {
  password_reset: 'Your password has been updated. Sign in with your new password.',
  signed_out: 'You have signed out cleanly.',
  session_expired: 'Your session has expired. Please sign in again.',
  account_deleted: 'Your account and associated personal data have been permanently deleted.',
};

export function LoginForm({
  supabaseConfigured = true,
  oauthProviders = { google: true, github: true },
  turnstileSiteKey,
}: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextRaw = searchParams.get('next');
  const nextPath = sanitizeRedirectPath(nextRaw);
  const statusParam = searchParams.get('status');
  const hasProtectedDestination = Boolean(nextRaw && nextPath !== '/dashboard');

  const [serverError, setServerError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetSignal, setTurnstileResetSignal] = useState(0);
  const errorBoxRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      next: nextPath,
    },
  });

  const statusNotice = statusParam ? STATUS_NOTICES[statusParam] ?? null : null;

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

  const onSubmit = async (values: LoginInput) => {
    setServerError(null);
    setUnverifiedEmail(null);

    if (requiresTurnstile && !turnstileToken) {
      setServerError('Please complete the security verification check before signing in.');
      return;
    }

    let outcome;
    try {
      outcome = await signInAction({
        email: values.email,
        password: values.password,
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
      // Clear password field on failure while preserving email input.
      setValue('password', '');
      if (outcome.fieldErrors) {
        for (const [field, msg] of Object.entries(outcome.fieldErrors)) {
          if (field === 'email' || field === 'password') {
            setError(field, { message: msg });
          }
        }
      }
      if (outcome.code === 'email_not_confirmed') {
        setUnverifiedEmail(values.email.trim());
      }
      setServerError(outcome.message);
      return;
    }

    router.push(outcome.data.redirectTo);
    router.refresh();
  };

  return (
    <section className="cs-card p-6 md:p-7" aria-labelledby="login-heading">
      <div className="mb-5">
        <h1 id="login-heading" className="text-[20px] font-semibold tracking-tight text-[#FBFBFB]">
          Welcome back
        </h1>
        <p className="mt-1 text-[12.5px] leading-relaxed text-[#9A9E9F]">
          Sign in to manage your cybersecurity assessments and security preferences.
        </p>
      </div>

      {hasProtectedDestination && (
        <div
          role="status"
          className="mb-4 rounded-lg border border-[#1B3A3C] bg-[#0B1C1E] px-3 py-2.5 text-[11.5px] text-[#B8D8D8]"
        >
          Sign in to access your personal security workspace ({nextPath}).
        </div>
      )}

      {statusNotice && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2 rounded-lg border border-[#1B3A3C] bg-[#102627] px-3 py-2.5 text-[11.5px] text-[#37E5DB]"
        >
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{statusNotice}</span>
        </div>
      )}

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

      {(oauthProviders.google || oauthProviders.github) && (
        <>
          <div className="space-y-2.5">
            {oauthProviders.google && (
              <GoogleSignInButton
                nextPath={nextPath}
                disabled={!supabaseConfigured || isSubmitting}
                onError={(msg) => {
                  setServerError(msg);
                }}
              />
            )}
            {oauthProviders.github && (
              <GitHubSignInButton
                nextPath={nextPath}
                disabled={!supabaseConfigured || isSubmitting}
                onError={(msg) => {
                  setServerError(msg);
                }}
              />
            )}
          </div>

          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#182628]" />
            <span className="text-[10.5px] tracking-wider text-[#7D8587] uppercase">
              or sign in with email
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
          className="mb-4 space-y-1.5 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-2.5 text-[11.5px] text-[#FCA5A5] focus:outline-none"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
          {unverifiedEmail && (
            <p className="pl-5 text-[11px]">
              <Link
                href={`/verify-email?email=${encodeURIComponent(unverifiedEmail)}`}
                className="font-medium text-[#37E5DB] underline-offset-2 hover:underline"
              >
                Resend confirmation email
              </Link>
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-[11.5px] font-medium text-[#C5CDCE]">
            Email address
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7D8587]"
              aria-hidden="true"
            />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              placeholder="analyst@example.com"
              className={cn(
                'cs-auth-input h-10 w-full rounded-lg border bg-[#070D0E] pr-3 pl-9 text-[12.5px] text-[#FBFBFB] transition-colors focus:outline-none',
                errors.email && 'cs-input-error',
              )}
              {...register('email')}
            />
          </div>
          {errors.email && (
            <p id="login-email-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="text-[11.5px] font-medium text-[#C5CDCE]">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-[11px] text-[#19C0BA] transition-colors hover:text-[#37E5DB]"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            hasError={Boolean(errors.password)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'login-password-error' : undefined}
            placeholder="Enter your password"
            {...register('password')}
          />
          {errors.password && (
            <p id="login-password-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
              {errors.password.message}
            </p>
          )}
        </div>

        {activeTurnstileSiteKey && (
          <TurnstileWidget
            siteKey={activeTurnstileSiteKey}
            action="login"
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
          <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#162325] pt-4 text-[11.5px]">
        <p className="text-[#8A9496]">
          New to CyberSentinel?{' '}
          <Link
            href={nextPath !== '/dashboard' ? `/register?next=${encodeURIComponent(nextPath)}` : '/register'}
            className="font-medium text-[#19C0BA] hover:text-[#37E5DB]"
          >
            Create account
          </Link>
        </p>

        <Link href="/dashboard" className="text-[#9A9E9F] transition-colors hover:text-[#E6EBEB]">
          Continue as guest
        </Link>
      </div>
    </section>
  );
}
