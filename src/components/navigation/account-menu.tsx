'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import {
  ChevronDown,
  History,
  KeyRound,
  LogOut,
  Settings,
  Shield,
  SlidersHorizontal,
  UserRound,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { isAllowedAvatarUrl } from '@/config/auth.config';
import {
  formatAuthProviderName,
  getAuthProviderLabels,
  hasEmailPasswordIdentity,
} from '@/core/auth/session-policy';
import { signOutAction } from '@/features/auth/actions/sign-out.action';
import { useSessionScanStore } from '@/stores/session-scan.store';

interface AccountMenuProps {
  user: User;
  onClientSignOut: () => Promise<void>;
}

function getDisplayName(user: User): string {
  const fullName = user.user_metadata?.full_name;
  if (typeof fullName === 'string' && fullName.trim()) {
    return fullName.trim();
  }
  const name = user.user_metadata?.name;
  if (typeof name === 'string' && name.trim()) {
    return name.trim();
  }
  return user.email ?? 'CyberSentinel Member';
}

function getInitials(label: string): string {
  const parts = label.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
  }
  return label.slice(0, 2).toUpperCase() || 'CS';
}

export function AccountMenu({ user, onClientSignOut }: AccountMenuProps) {
  const router = useRouter();
  const resetSession = useSessionScanStore((s) => s.resetSession);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const displayName = getDisplayName(user);
  const rawAvatarUrl =
    typeof user.user_metadata?.avatar_url === 'string'
      ? user.user_metadata.avatar_url
      : typeof user.user_metadata?.picture === 'string'
        ? user.user_metadata.picture
        : null;
  const avatarUrl = isAllowedAvatarUrl(rawAvatarUrl) && !avatarFailed ? rawAvatarUrl : null;
  const providerLabels = getAuthProviderLabels(user);
  const methodLabels = [...providerLabels];
  if (hasEmailPasswordIdentity(user) && !methodLabels.includes('email')) {
    methodLabels.push('email');
  }
  const providerSummary =
    methodLabels.length > 0
      ? methodLabels.map(formatAuthProviderName).join(' · ')
      : formatAuthProviderName('email');

  const handleSignOut = async () => {
    await signOutAction('local');
    resetSession();
    await onClientSignOut();
    router.push('/login?status=signed_out');
    router.refresh();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Account menu for ${displayName}`}
          className="flex h-8 max-w-47.5 items-center gap-2 rounded-lg border border-[#1E3335] bg-[#0D1A1C] pr-2 pl-1 text-[#ECEFEF] transition-colors hover:border-[#19C0BA] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#1E3B3E] bg-[#102325] text-[10px] font-semibold text-[#37E5DB]">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={displayName}
                width={24}
                height={24}
                unoptimized
                onError={() => setAvatarFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{getInitials(displayName)}</span>
            )}
          </span>
          <span className="hidden truncate text-[11.5px] font-medium xl:inline">
            {displayName}
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#8A9496]" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-61.25 p-2">
        <div className="flex items-center gap-2.5 px-1.5 pb-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[7px] border border-[#1E3B3E] bg-[#102325] text-[11px] font-semibold text-[#37E5DB]">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={displayName}
                width={32}
                height={32}
                unoptimized
                onError={() => setAvatarFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{getInitials(displayName)}</span>
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[12px] font-medium text-[#FBFBFB]">{displayName}</p>
            <p className="truncate text-[10.5px] text-[#8A9496]">
              Signed in via {providerSummary}
            </p>
          </div>
        </div>

        <DropdownMenuSeparator />

        <DropdownMenuItem onSelect={() => router.push('/profile')}>
          <span>My Profile</span>
          <UserRound className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push('/history')}>
          <span>Synced Scan History</span>
          <History className="h-3.5 w-3.5 text-[#8A9496]" aria-hidden="true" />
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push('/settings/account')}>
          <span>Account Settings</span>
          <Settings className="h-3.5 w-3.5 text-[#8A9496]" aria-hidden="true" />
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push('/settings/security')}>
          <span>Security Settings</span>
          <KeyRound className="h-3.5 w-3.5 text-[#8A9496]" aria-hidden="true" />
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push('/settings/privacy')}>
          <span>Privacy Preferences</span>
          <Shield className="h-3.5 w-3.5 text-[#8A9496]" aria-hidden="true" />
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push('/settings/preferences')}>
          <span>Workspace Preferences</span>
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#8A9496]" aria-hidden="true" />
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem onSelect={() => void handleSignOut()}>
          <span>Sign Out</span>
          <LogOut className="h-3.5 w-3.5 text-[#FCA5A5]" aria-hidden="true" />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
