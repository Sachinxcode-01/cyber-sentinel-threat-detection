'use client';

import Link from 'next/link';
import { LogIn, UserPlus } from 'lucide-react';

export function GuestActions() {
  return (
    <div className="flex shrink-0 items-center gap-1.5" aria-label="Guest authentication actions">
      <Link
        href="/login"
        className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1E3B3E] bg-[#132728] px-2.5 text-[11.5px] font-medium text-[#37E5DB] transition-colors hover:border-[#19C0BA] hover:bg-[#193537] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
      >
        <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Sign In</span>
      </Link>
      <Link
        href="/register"
        className="hidden h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1C292B] bg-[#0B1113] px-2.5 text-[11.5px] font-medium text-[#DDE4E4] transition-colors hover:border-[#233B3E] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] xl:inline-flex"
      >
        <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Create Account</span>
      </Link>
    </div>
  );
}
