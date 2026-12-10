'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { KeyRound, X } from 'lucide-react';
import {
  formatExternalProviderList,
  getAuthProviderLabels,
  hasEmailPasswordIdentity,
} from '@/core/auth/session-policy';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';

const DISMISS_STORAGE_KEY = 'cs_password_setup_banner_dismissed';

export function PasswordSetupBanner() {
  const { user, isLoading } = useSupabaseAuth();
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (
    dismissed ||
    isLoading ||
    !user ||
    pathname === '/profile' ||
    pathname === '/settings/security'
  ) {
    return null;
  }

  const providers = getAuthProviderLabels(user);
  if (providers.length === 0 || hasEmailPasswordIdentity(user)) {
    return null;
  }

  const providerSummary = formatExternalProviderList(providers);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors in restricted browser contexts.
    }
  };

  return (
    <div
      role="status"
      className="mx-auto mt-3 flex w-full max-w-[1600px] items-center justify-between gap-3 px-3 md:px-5 lg:px-6"
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-[9px] border border-[#3F3412] bg-[#26200D]/80 px-3.5 py-2.5 text-[12px] text-[#FDE68A]">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 shrink-0 text-[#FACC15]" aria-hidden="true" />
          <span>
            You signed in with <span className="font-medium text-[#FEF3C7]">{providerSummary}</span>{' '}
            and have not set an account password yet.
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/profile#set-password"
            className="inline-flex h-7 items-center rounded-md border border-[#19C0BA]/65 bg-[#132E30] px-2.5 text-[11.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#183B3E]"
          >
            Set Password in Profile
          </Link>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss password setup reminder"
            className="rounded p-1 text-[#E5C97B] hover:bg-[#3A3013] hover:text-[#FEF3C7]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
