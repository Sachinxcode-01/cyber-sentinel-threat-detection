'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AppWindow,
  BarChart3,
  BookOpenCheck,
  Command,
  Globe,
  History,
  LayoutGrid,
  Link2,
  MailCheck,
  MailWarning,
  MessageSquareWarning,
  PhoneCall,
  Scale,
  ScanSearch,
  Settings,
  ShieldAlert,
  Smartphone,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';
import { ProtectedNavigation } from '@/components/navigation/protected-navigation';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  NAV_GROUP_LABELS,
  WORKSPACE_NAV_ITEMS,
  type NavGroup,
  type NavItem,
} from '@/config/navigation';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { cn } from '@/lib/utils';

const ICON_MAP: Record<NavItem['iconName'], typeof LayoutGrid> = {
  LayoutGrid,
  ScanSearch,
  MailWarning,
  MailCheck,
  Smartphone,
  MessageSquareWarning,
  Link2,
  ShieldAlert,
  AppWindow,
  Globe,
  BarChart3,
  History,
  BookOpenCheck,
  Sparkles,
  PhoneCall,
  Scale,
  Settings,
  UserRound,
};

interface AppSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function isRouteActive(pathname: string, href: string): boolean {
  if (href === '/dashboard') {
    return pathname === '/dashboard' || pathname === '/';
  }
  if (href === '/legal') {
    return pathname === '/legal' || pathname.startsWith('/legal/');
  }
  if (href === '/scan/application') {
    return pathname === '/scan/application' || pathname.startsWith('/scan/application/');
  }
  if (href === '/settings') {
    return pathname === '/settings' || pathname.startsWith('/settings/');
  }
  return pathname === href;
}

const DESKTOP_GROUPS: readonly NavGroup[] = ['workspace', 'scanners', 'protection', 'personal'];

export function AppSidebar({ mobileOpen, onCloseMobile }: AppSidebarProps) {
  const pathname = usePathname();
  const { user } = useSupabaseAuth();

  const visibleItems = WORKSPACE_NAV_ITEMS.filter((item) => !item.requiresAuth || Boolean(user));
  const accountItems = visibleItems.filter((item) => item.group === 'account');

  const renderDesktopLink = (item: NavItem) => {
    const Icon = ICON_MAP[item.iconName];
    const active = isRouteActive(pathname, item.href);

    return (
      <Tooltip key={item.id}>
        <TooltipTrigger asChild>
          <Link
            href={item.href}
            aria-label={item.label}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex h-8 w-8 items-center justify-center rounded-lg border transition-all duration-150 hover:scale-[1.04] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
              active
                ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA] shadow-[inset_0_1px_0_rgba(55,229,219,0.08)]'
                : item.id === 'emergency-help'
                  ? 'border-transparent text-[#FCA5A5]/85 hover:bg-[#1E0F12] hover:text-[#FCA5A5]'
                  : 'border-transparent text-[#8A9496] hover:bg-[#0D1618] hover:text-[#DDE4E4]',
            )}
          >
            {active && (
              <span
                aria-hidden="true"
                className="cs-nav-indicator absolute -left-[18px] h-4 w-0.5 rounded-r-full bg-[#37E5DB] shadow-[0_0_8px_rgba(55,229,219,0.65)]"
              />
            )}
            <Icon className="h-4 w-4" strokeWidth={1.65} />
          </Link>
        </TooltipTrigger>
        <TooltipContent side="right">
          <span>{item.label}</span>
        </TooltipContent>
      </Tooltip>
    );
  };

  return (
    <>
      {/* Desktop persistent compact icon rail */}
      <TooltipProvider delayDuration={160}>
        <aside
          aria-label="Primary workspace navigation"
          className="sticky top-0 z-30 hidden h-dvh w-17 shrink-0 flex-col items-center justify-between overflow-y-auto border-r border-[#142022] bg-[#05090A] py-3 md:flex"
        >
          <div className="flex flex-col items-center">
            <Link
              href="/dashboard"
              aria-label="CyberSentinel Home"
              className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
            >
              <CyberSentinelLogo size={28} aria-hidden="true" />
            </Link>

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="Open command palette (Ctrl+K)"
                  onClick={() => window.dispatchEvent(new CustomEvent('cs:open-command-palette'))}
                  className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg border border-[#1B2C2F] bg-[#0B1416] text-[#19C0BA] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
                >
                  <Command className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">
                <span>Quick Jump (Ctrl+K)</span>
              </TooltipContent>
            </Tooltip>

            <nav aria-label="Primary" className="flex flex-col items-center gap-1">
              {DESKTOP_GROUPS.map((group, gIdx) => {
                const groupItems = visibleItems.filter((item) => item.group === group);
                if (groupItems.length === 0) return null;
                return (
                  <div key={group} className="flex flex-col items-center gap-1">
                    {gIdx > 0 && <div className="my-1.5 h-px w-5 bg-[#162325]" aria-hidden="true" />}
                    {groupItems.map(renderDesktopLink)}
                  </div>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col items-center gap-1.5 pt-2">
            {accountItems.map(renderDesktopLink)}
          </div>
        </aside>
      </TooltipProvider>

      {/* Mobile slide-over navigation drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="cs-backdrop-enter fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
            <aside className="cs-drawer-enter relative z-10 flex h-full w-72 flex-col border-r border-[#1C292B] bg-[#05090A] p-4">
              <div className="mb-4 flex items-center justify-between">
                <Link
                  href="/dashboard"
                  onClick={onCloseMobile}
                  className="flex items-center gap-2.5"
                >
                  <CyberSentinelLogo size={26} aria-hidden="true" />
                  <div className="flex flex-col">
                    <span className="text-[13px] font-medium text-[#FBFBFB]">CyberSentinel</span>
                    <span className="text-[10px] text-[#8A9496]">Detect. Defend. Empower.</span>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close navigation menu"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[#1C292B] text-[#9A9E9F] hover:text-[#FBFBFB]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  window.dispatchEvent(new CustomEvent('cs:open-command-palette'));
                }}
                className="mb-3 flex items-center justify-between rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-2 text-[12px] text-[#9A9E9F] hover:border-[#19C0BA] hover:text-[#FBFBFB]"
              >
                <span className="inline-flex items-center gap-2">
                  <Command className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                  <span>Quick Jump</span>
                </span>
                <span className="cs-mono-meta text-[10px] text-[#7D8587]">Ctrl+K</span>
              </button>

              <nav className="flex-1 space-y-4 overflow-y-auto pr-1">
                {(['workspace', 'scanners', 'protection', 'personal', 'account'] as const).map(
                  (group) => {
                    const groupItems = visibleItems.filter((item) => item.group === group);
                    if (groupItems.length === 0) return null;
                    return (
                      <div key={group} className="space-y-1">
                        <p className="px-3 text-[10px] font-medium tracking-wider text-[#7D8587] uppercase">
                          {NAV_GROUP_LABELS[group]}
                        </p>
                        {groupItems.map((item) => {
                          const Icon = ICON_MAP[item.iconName];
                          const active = isRouteActive(pathname, item.href);
                          return (
                            <Link
                              key={item.id}
                              href={item.href}
                              onClick={onCloseMobile}
                              aria-current={active ? 'page' : undefined}
                              className={cn(
                                'flex items-center gap-3 rounded-lg border px-3 py-2 text-[12.5px] transition-colors',
                                active
                                  ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                                  : 'border-transparent text-[#9A9E9F] hover:bg-[#0D1618] hover:text-[#FBFBFB]',
                              )}
                            >
                              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.65} />
                              <span>{item.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    );
                  },
                )}

                <div className="my-2 h-px bg-[#162325]" aria-hidden="true" />
                <Link
                  href="/contact"
                  onClick={onCloseMobile}
                  aria-current={pathname === '/contact' ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-lg border px-3 py-2 text-[12.5px] transition-colors',
                    pathname === '/contact'
                      ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                      : 'border-transparent text-[#9A9E9F] hover:bg-[#0D1618] hover:text-[#FBFBFB]',
                  )}
                >
                  <PhoneCall className="h-4 w-4 shrink-0" strokeWidth={1.65} />
                  <span>Contact &amp; Support</span>
                </Link>
                <ProtectedNavigation onNavigate={onCloseMobile} />
              </nav>
            </aside>
        </div>
      )}
    </>
  );
}
