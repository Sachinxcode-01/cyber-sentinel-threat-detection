'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, X } from 'lucide-react';

export function AccountDeletedBanner() {
  const searchParams = useSearchParams();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || searchParams.get('account_deleted') !== '1') {
    return null;
  }

  return (
    <div
      role="status"
      className="mx-auto mt-3 flex w-full max-w-[1600px] items-center justify-between gap-3 px-3 md:px-5 lg:px-6"
    >
      <div className="flex w-full items-center justify-between gap-3 rounded-[9px] border border-[#1B3A3C] bg-[#102627] px-3.5 py-2.5 text-[12px] text-[#37E5DB]">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Your CyberSentinel account and associated personal data have been permanently deleted. You
            can continue scanning in Public Guest Mode.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss account deletion confirmation"
          className="rounded p-1 text-[#9AC8C9] hover:bg-[#173638] hover:text-[#FBFBFB]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
