'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

type AuthMode = 'signin' | 'signup';

function sanitizeNext(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) {
    return '/dashboard';
  }
  return raw;
}

export function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNext(searchParams.get('next'));
  const supabase = useMemo(() => createClient(), []);

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    if (!supabase) {
      setErrorMsg('Supabase environment variables are not configured.');
      return;
    }

    setErrorMsg(null);
    setInfoMsg(null);
    setGooglePending(true);

    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setGooglePending(false);
      }
    } catch {
      setErrorMsg('Unable to start Google sign-in right now. Please try again.');
      setGooglePending(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setErrorMsg('Supabase environment variables are not configured.');
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || password.length < 6) {
      setErrorMsg('Enter a valid email address and a password of at least 6 characters.');
      return;
    }

    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        router.push(nextPath);
        router.refresh();
      } else {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            emailRedirectTo: redirectTo,
          },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        if (data.session) {
          router.push(nextPath);
          router.refresh();
        } else {
          setInfoMsg(
            'Account created. Check your inbox to confirm your email address before signing in.',
          );
        }
      }
    } catch {
      setErrorMsg('Authentication request failed. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <Link
        href="/dashboard"
        className="mb-5 inline-flex items-center gap-1.5 self-start text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Operations Center</span>
      </Link>

      <section className="cs-card p-6">
        <div className="mb-5 flex items-center gap-3">
          <CyberSentinelLogo size={32} aria-hidden="true" />
          <div>
            <h1 className="text-[17px] font-semibold tracking-tight text-[#FBFBFB]">
              {mode === 'signin' ? 'Sign in to CyberSentinel' : 'Create CyberSentinel Account'}
            </h1>
            <p className="text-[11.5px] text-[#8A9496]">
              Sync sanitized scan summaries across sessions with Supabase Auth
            </p>
          </div>
        </div>

        {!supabase && (
          <div
            role="status"
            className="mb-4 rounded-lg border border-[#3F3412] bg-[#26200D]/70 p-3 text-[11.5px] text-[#FDE68A]"
          >
            Supabase client keys are not configured. Set{' '}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in{' '}
            <code className="font-mono">.env.local</code>.
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={!supabase || googlePending || submitting}
          className="flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-[#233B3E] bg-[#0F1A1C] px-4 text-[13px] font-medium text-[#FBFBFB] transition-colors hover:border-[#19C0BA] hover:bg-[#132728] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>{googlePending ? 'Redirecting to Google...' : 'Continue with Google'}</span>
        </button>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#182628]" />
          <span className="text-[10.5px] tracking-wider text-[#7D8587] uppercase">
            or continue with email
          </span>
          <div className="h-px flex-1 bg-[#182628]" />
        </div>

        <form onSubmit={handleEmailAuth} className="space-y-3" noValidate>
          <div>
            <label htmlFor="auth-email" className="mb-1 block text-[11.5px] text-[#B8C0C1]">
              Email address
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7D8587]"
                aria-hidden="true"
              />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="analyst@example.com"
                className="cs-auth-input h-9 w-full rounded-lg border bg-[#070D0E] pr-3 pl-9 text-[12.5px] text-[#FBFBFB] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1 block text-[11.5px] text-[#B8C0C1]">
              Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7D8587]"
                aria-hidden="true"
              />
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="cs-auth-input h-9 w-full rounded-lg border bg-[#070D0E] pr-3 pl-9 text-[12.5px] text-[#FBFBFB] focus:outline-none"
              />
            </div>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-[7px] border border-[#4A1C20] bg-[#2B1215] px-3 py-2 text-[11.5px] text-[#FCA5A5]"
            >
              {errorMsg}
            </p>
          )}

          {infoMsg && (
            <p
              role="status"
              className="flex items-start gap-2 rounded-[7px] border border-[#1B3A3C] bg-[#102627] px-3 py-2 text-[11.5px] text-[#37E5DB]"
            >
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{infoMsg}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={!supabase || submitting || googlePending}
            className={cn(
              'h-9 w-full rounded-lg border border-[#19C0BA]/60 bg-[#132E30] text-[12.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#183B3E] disabled:cursor-not-allowed disabled:opacity-50',
            )}
          >
            {submitting
              ? mode === 'signin'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'signin'
                ? 'Sign in with Email'
                : 'Create Account'}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between border-t border-[#162325] pt-3.5 text-[11.5px]">
          <button
            type="button"
            onClick={() => {
              setMode((prev) => (prev === 'signin' ? 'signup' : 'signin'));
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className="text-[#19C0BA] hover:text-[#37E5DB]"
          >
            {mode === 'signin' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
          </button>

          <Link href="/dashboard" className="text-[#8A9496] hover:text-[#E6EBEB]">
            Continue as Guest
          </Link>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-[7px] border border-[#172628] bg-[#080F11] p-2.5 text-[11px] text-[#8A9496]">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#19C0BA]" aria-hidden="true" />
          <span>
            Privacy guarantee: only redacted scan previews and risk metadata are stored when signed
            in. OTPs, tokens, and raw credentials remain scrubbed.
          </span>
        </div>
      </section>
    </div>
  );
}
