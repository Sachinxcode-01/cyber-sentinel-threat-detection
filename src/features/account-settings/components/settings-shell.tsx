'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, KeyRound, Shield, SlidersHorizontal, UserCog } from 'lucide-react';
import { cn } from '@/lib/utils';

const SETTINGS_TABS = [
  { href: '/settings/account', label: 'Account', icon: UserCog },
  { href: '/settings/security', label: 'Security', icon: KeyRound },
  { href: '/settings/privacy', label: 'Privacy', icon: Shield },
  { href: '/settings/preferences', label: 'Preferences', icon: SlidersHorizontal },
] as const;

export function SettingsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Operations Center</span>
        </Link>

        <Link
          href="/profile"
          className="text-[12px] font-medium text-[#19C0BA] hover:text-[#37E5DB]"
        >
          View My Profile
        </Link>
      </div>

      <div className="mb-5">
        <h1 className="cs-title-page">Account &amp; Workspace Settings</h1>
        <p className="cs-subtitle-page mt-1">
          Manage your CyberSentinel profile, authentication security, privacy controls, and
          workspace preferences.
        </p>
      </div>

      <nav
        aria-label="Settings sections"
        className="mb-5 flex flex-wrap gap-2 border-b border-[#162325] pb-3"
      >
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors',
                active
                  ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                  : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:border-[#233B3E] hover:text-[#FBFBFB]',
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>

      {children}
    </div>
  );
}
