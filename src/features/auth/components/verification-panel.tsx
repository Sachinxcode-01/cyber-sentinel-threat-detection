'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Loader2, MailCheck } from 'lucide-react';
import { AUTH_CONFIG } from '@/config/auth.config';
import { resendVerificationAction } from '@/features/auth/actions/password-recovery.action';
import { TurnstileWidget } from '@/features/auth/components/turnstile-widget';
import { maskEmailAddress } from '@/features/auth/services/auth.service';

interface VerificationPanelProps {
  turnstileSiteKey?: string | null;
}

export function VerificationPanel({ turnstileSiteKey }: VerificationPanelProps) {
  const searchParams = useSearchParams();
  const rawEmail = searchParams.get('email')?.trim() ?? '';
  const maskedEmail = maskEmailAddress(rawEmail);

  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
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

  const handleResend = async () => {
    if (!rawEmail) {
      setErrorMsg('Return to registration to submit your email address again.');
      return;
    }

    if (requiresTurnstile && !turnstileToken) {
      setErrorMsg('Please complete the security verification check before resending confirmation.');
      return;
    }

    setErrorMsg(null);
    setStatusMsg(null);
    setResending(true);

    try {
      const outcome = await resendVerificationAction({
        email: rawEmail,
        ...(requiresTurnstile ? { turnstileToken } : {}),
      });
      if (!outcome.ok) {
        setErrorMsg(outcome.message);
        return;
      }
      setStatusMsg(outcome.data.message);
      setCooldown(AUTH_CONFIG.emailResendCooldownSeconds);
    } catch {
      setErrorMsg('Unable to reach the authentication service. Please check your connection and try again.');
    } finally {
      setResending(false);
      if (requiresTurnstile) {
        setTurnstileResetSignal((count) => count + 1);
        setTurnstileToken('');
      }
    }
  };

  return (
    <section className="cs-card p-6 md:p-7" aria-labelledby="verify-email-heading">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#1E3B3E] bg-[#102627] text-[#37E5DB]">
          <MailCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h1
            id="verify-email-heading"
            className="text-[19px] font-semibold tracking-tight text-[#FBFBFB]"
          >
            Check your email
          </h1>
          <p className="text-[12px] text-[#9A9E9F]">Confirm your address to activate sign-in</p>
        </div>
      </div>

      <p className="text-[12.5px] leading-relaxed text-[#B8C0C1]">
        We sent a verification link to <span className="cs-mono-meta text-[#37E5DB]">{maskedEmail}</span>.
        Open the link in that message to verify your email address and return to CyberSentinel.
      </p>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-2.5 text-[11.5px] text-[#FCA5A5]"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2 rounded-lg border border-[#1B3A3C] bg-[#102627] px-3 py-2.5 text-[11.5px] text-[#37E5DB]"
        >
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="mt-5 space-y-2.5">
        {rawEmail && activeTurnstileSiteKey && (
          <TurnstileWidget
            siteKey={activeTurnstileSiteKey}
            action="resend-verification"
            resetSignal={turnstileResetSignal}
            onTokenChange={setTurnstileToken}
          />
        )}

        {rawEmail && (
          <button
            type="button"
            onClick={() => void handleResend()}
            disabled={resending || cooldown > 0 || (requiresTurnstile && !turnstileToken)}
            aria-busy={resending}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#19C0BA]/65 bg-[#132E30] text-[12.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#183B3E] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {resending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>
              {resending
                ? 'Sending confirmation...'
                : cooldown > 0
                  ? `Resend available in ${cooldown}s`
                  : 'Resend Confirmation Email'}
            </span>
          </button>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11.5px]">
          <Link href="/login" className="font-medium text-[#19C0BA] hover:text-[#37E5DB]">
            Return to sign in
          </Link>
          <Link href="/register" className="text-[#9A9E9F] hover:text-[#E6EBEB]">
            Use a different email
          </Link>
        </div>
      </div>
    </section>
  );
}
