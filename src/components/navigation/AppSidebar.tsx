'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AppWindow,
  BarChart3,
  BookOpenCheck,
  FolderOpen,
  Globe,
  History,
  ImagePlay,
  LayoutGrid,
  Link2,
  MailCheck,
  MailWarning,
  MessageSquareWarning,
  PhoneCall,
  QrCode,
  Scale,
  ScanSearch,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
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
import { WORKSPACE_NAV_ITEMS, type NavItem } from '@/config/navigation';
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
  ImageScan: ImagePlay,
  QrCode,
  FolderOpen,
  TrendingUp,
  ShieldCheck,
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
  if (href === '/history') {
    return pathname === '/history' || pathname.startsWith('/history/');
  }
  if (href === '/collections') {
    return pathname === '/collections' || pathname.startsWith('/collections/');
  }
  if (href === '/settings') {
    return pathname === '/settings' || pathname.startsWith('/settings/');
  }
  return pathname === href;
}

export function AppSidebar({ mobileOpen, onCloseMobile }: AppSidebarProps) {
  const pathname = usePathname();

  const coreItems = WORKSPACE_NAV_ITEMS.filter((item) => item.group === 'core');
  const detectionItems = WORKSPACE_NAV_ITEMS.filter((item) => item.group === 'detection');
  const insightItems = WORKSPACE_NAV_ITEMS.filter((item) => item.group === 'insights');
  const utilityItems = WORKSPACE_NAV_ITEMS.filter((item) => item.group === 'utility');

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
              'flex h-8 w-8 items-center justify-center rounded-lg border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
              active
                ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA] shadow-[inset_0_1px_0_rgba(55,229,219,0.08)]'
                : 'border-transparent text-[#8A9496] hover:bg-[#0D1618] hover:text-[#DDE4E4]',
            )}
          >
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
      <TooltipProvider delayDuration={180}>
        <aside
          aria-label="Primary workspace navigation"
          className="sticky top-0 z-30 hidden h-dvh w-17 shrink-0 flex-col items-center justify-between overflow-y-auto border-r border-[#142022] bg-[#05090A] py-3 md:flex"
        >
          <div className="flex flex-col items-center">
            <Link
              href="/dashboard"
              aria-label="CyberSentinel Home"
              className="mb-5 flex h-9 w-9 items-center justify-center rounded-lg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
            >
              <CyberSentinelLogo size={28} aria-hidden="true" />
            </Link>

            <nav aria-label="Primary" className="flex flex-col items-center gap-1">
              {coreItems.map(renderDesktopLink)}
              <div className="my-1.5 h-px w-5 bg-[#162325]" aria-hidden="true" />
              {detectionItems.map(renderDesktopLink)}
              <div className="my-1.5 h-px w-5 bg-[#162325]" aria-hidden="true" />
              {insightItems.map(renderDesktopLink)}
            </nav>
          </div>

          <div className="flex flex-col items-center gap-1.5 pt-2">
            {utilityItems.map(renderDesktopLink)}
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
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-66 flex-col border-r border-[#1C292B] bg-[#05090A] p-4">
            <div className="mb-5 flex items-center justify-between">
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

            <nav className="flex-1 space-y-1 overflow-y-auto pr-1">
              {WORKSPACE_NAV_ITEMS.map((item) => {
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
