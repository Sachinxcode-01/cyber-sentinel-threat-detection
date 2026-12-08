'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogIn, Settings, UserPlus, UserRound } from 'lucide-react';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { cn } from '@/lib/utils';

interface ProtectedNavigationProps {
  onNavigate?: () => void;
}

export function ProtectedNavigation({ onNavigate }: ProtectedNavigationProps) {
  const pathname = usePathname();
  const { user, isLoading } = useSupabaseAuth();

  if (isLoading) {
    return null;
  }

  if (!user) {
    return (
      <div className="space-y-1.5 border-t border-[#162325] pt-3">
        <p className="px-3 text-[10px] font-medium tracking-wider text-[#7D8587] uppercase">
          Account Workspace
        </p>
        <Link
          href="/login"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3 py-2 text-[12.5px] font-medium text-[#37E5DB]"
        >
          <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Sign In</span>
        </Link>
        <Link
          href="/register"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-2 text-[12.5px] text-[#DDE4E4]"
        >
          <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Create Account</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-1 border-t border-[#162325] pt-3">
      <p className="px-3 text-[10px] font-medium tracking-wider text-[#7D8587] uppercase">
        Personal Account
      </p>
      <Link
        href="/profile"
        onClick={onNavigate}
        aria-current={pathname === '/profile' ? 'page' : undefined}
        className={cn(
          'flex items-center gap-3 rounded-lg border px-3 py-2 text-[12.5px] transition-colors',
          pathname === '/profile'
            ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
            : 'border-transparent text-[#9A9E9F] hover:bg-[#0D1618] hover:text-[#FBFBFB]',
        )}
      >
        <UserRound className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>My Profile</span>
      </Link>
      <Link
        href="/settings/account"
        onClick={onNavigate}
        aria-current={pathname.startsWith('/settings') ? 'page' : undefined}
        className={cn(
          'flex items-center gap-3 rounded-lg border px-3 py-2 text-[12.5px] transition-colors',
          pathname.startsWith('/settings')
            ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
            : 'border-transparent text-[#9A9E9F] hover:bg-[#0D1618] hover:text-[#FBFBFB]',
        )}
      >
        <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Account Settings</span>
      </Link>
    </div>
  );
}
