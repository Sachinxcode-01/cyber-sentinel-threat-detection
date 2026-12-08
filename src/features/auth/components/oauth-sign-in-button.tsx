'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { startGoogleOAuthAction } from '@/features/auth/actions/google-auth.action';
import { startGitHubOAuthAction, type OAuthProvider } from '@/features/auth/actions/oauth.action';

const PROVIDER_META: Record<
  OAuthProvider,
  { defaultLabel: string; pendingLabel: string; displayName: string }
> = {
  google: {
    defaultLabel: 'Continue with Google',
    pendingLabel: 'Redirecting to Google...',
    displayName: 'Google',
  },
  github: {
    defaultLabel: 'Continue with GitHub',
    pendingLabel: 'Redirecting to GitHub...',
    displayName: 'GitHub',
  },
};

export interface OAuthSignInButtonProps {
  provider: OAuthProvider;
  nextPath?: string;
  disabled?: boolean;
  label?: string;
  onError?: (message: string) => void;
}

function ProviderIcon({ provider }: { provider: OAuthProvider }) {
  if (provider === 'github') {
    return (
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
      </svg>
    );
  }

  return (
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
  );
}

/** Shared OAuth sign-in button that starts PKCE browser redirect via Supabase or server action fallback. */
export function OAuthSignInButton({
  provider,
  nextPath = '/dashboard',
  disabled = false,
  label,
  onError,
}: OAuthSignInButtonProps) {
  const [pending, setPending] = useState(false);
  const meta = PROVIDER_META[provider];

  const handleClick = async () => {
    setPending(true);
    try {
      const { createClient } = await import('@/lib/supabase/client');
      const supabase = createClient();
      if (supabase) {
        const safeNext =
          nextPath && nextPath.startsWith('/') && !/^\/[\/\\]/.test(nextPath)
            ? nextPath
            : '/dashboard';
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider,
          options: {
            redirectTo,
            skipBrowserRedirect: true,
            ...(provider === 'google' ? { queryParams: { prompt: 'select_account' } } : {}),
          },
        });
        if (error || !data?.url) {
          onError?.(`${meta.displayName} sign-in is currently unavailable. Please try again later.`);
          setPending(false);
          return;
        }
        window.location.assign(data.url);
        return;
      }

      const outcome =
        provider === 'github'
          ? await startGitHubOAuthAction({ next: nextPath })
          : await startGoogleOAuthAction({ next: nextPath });
      if (!outcome.ok) {
        onError?.(outcome.message);
        setPending(false);
        return;
      }
      window.location.assign(outcome.data.url);
    } catch {
      onError?.(`Unable to start ${meta.displayName} sign-in right now. Please try again.`);
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      disabled={disabled || pending}
      aria-busy={pending}
      className="flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-[#233B3E] bg-[#0F1A1C] px-4 text-[13px] font-medium text-[#FBFBFB] transition-colors hover:border-[#19C0BA] hover:bg-[#132728] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin text-[#37E5DB]" aria-hidden="true" />
      ) : (
        <ProviderIcon provider={provider} />
      )}
      <span>{pending ? meta.pendingLabel : (label ?? meta.defaultLabel)}</span>
    </button>
  );
}

export function GitHubSignInButton(props: Omit<OAuthSignInButtonProps, 'provider'>) {
  return <OAuthSignInButton provider="github" {...props} />;
}
