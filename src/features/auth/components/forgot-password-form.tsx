'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { AUTH_CONFIG } from '@/config/auth.config';
import { requestPasswordResetAction } from '@/features/auth/actions/password-recovery.action';
import { TurnstileWidget } from '@/features/auth/components/turnstile-widget';
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from '@/features/auth/schemas/password.schema';
import { cn } from '@/lib/utils';

interface ForgotPasswordFormProps {
  supabaseConfigured?: boolean;
  turnstileSiteKey?: string | null;
}

export function ForgotPasswordForm({
  supabaseConfigured = true,
  turnstileSiteKey,
}: ForgotPasswordFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetSignal, setTurnstileResetSignal] = useState(0);

  const activeTurnstileSiteKey =
    turnstileSiteKey === undefined
      ? (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null)
      : (turnstileSiteKey || null);
  const requiresTurnstile = Boolean(activeTurnstileSiteKey);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    setServerError(null);

    if (requiresTurnstile && !turnstileToken) {
      setServerError('Please complete the security verification check before requesting a reset link.');
      return;
    }

    let outcome;
    try {
      outcome = await requestPasswordResetAction({
        email: values.email,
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
      setServerError(outcome.message);
      return;
    }

    setSuccessMsg(outcome.data.message);
    setCooldown(AUTH_CONFIG.emailResendCooldownSeconds);
  };

  return (
    <section className="cs-card p-6 md:p-7" aria-labelledby="forgot-password-heading">
      <div className="mb-5">
        <h1
          id="forgot-password-heading"
          className="text-[20px] font-semibold tracking-tight text-[#FBFBFB]"
        >
          Reset your password
        </h1>
        <p className="mt-1 text-[12.5px] leading-relaxed text-[#9A9E9F]">
          Enter your account email address to receive a single-use password recovery link.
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

      {successMsg && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2 rounded-lg border border-[#1B3A3C] bg-[#102627] px-3 py-2.5 text-[11.5px] text-[#37E5DB]"
        >
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
        <div>
          <label
            htmlFor="forgot-email"
            className="mb-1.5 block text-[11.5px] font-medium text-[#C5CDCE]"
          >
            Email address
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7D8587]"
              aria-hidden="true"
            />
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'forgot-email-error' : undefined}
              placeholder="analyst@example.com"
              className={cn(
                'cs-auth-input h-10 w-full rounded-lg border bg-[#070D0E] pr-3 pl-9 text-[12.5px] text-[#FBFBFB] transition-colors focus:outline-none',
                errors.email && 'cs-input-error',
              )}
              {...register('email')}
            />
          </div>
          {errors.email && (
            <p id="forgot-email-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
              {errors.email.message}
            </p>
          )}
        </div>

        {activeTurnstileSiteKey && (
          <TurnstileWidget
            siteKey={activeTurnstileSiteKey}
            action="forgot-password"
            resetSignal={turnstileResetSignal}
            onTokenChange={setTurnstileToken}
          />
        )}

        <button
          type="submit"
          disabled={!supabaseConfigured || isSubmitting || cooldown > 0 || (requiresTurnstile && !turnstileToken)}
          aria-busy={isSubmitting}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#19C0BA]/65 bg-[#132E30] text-[12.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#183B3E] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>
            {isSubmitting
              ? 'Sending reset link...'
              : cooldown > 0
                ? `Resend available in ${cooldown}s`
                : 'Send Reset Link'}
          </span>
        </button>
      </form>

      <div className="mt-5 flex items-center justify-between border-t border-[#162325] pt-4 text-[11.5px]">
        <Link href="/login" className="font-medium text-[#19C0BA] hover:text-[#37E5DB]">
          Return to sign in
        </Link>
        <Link href="/dashboard" className="text-[#9A9E9F] hover:text-[#E6EBEB]">
          Continue as guest
        </Link>
      </div>
    </section>
  );
}
