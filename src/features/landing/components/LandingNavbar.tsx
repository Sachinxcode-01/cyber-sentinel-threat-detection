'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LayoutGrid, LogIn, Menu, PhoneCall, ScanSearch, X } from 'lucide-react';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';
import { AccountMenu } from '@/components/navigation/account-menu';
import { LANDING_NAV_ITEMS } from '@/features/landing/content/landing-content';
import { useScrollProgress } from '@/features/landing/hooks/use-scroll-progress';
import { trackLandingInteraction } from '@/features/landing/services/landing-analytics.service';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { cn } from '@/lib/utils';

const SECTION_IDS = LANDING_NAV_ITEMS.map((item) => item.sectionId).filter((id): id is string =>
  Boolean(id),
);

export function LandingNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isScrolled, activeSectionId } = useScrollProgress(SECTION_IDS);
  const { user, signOut } = useSupabaseAuth();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full transition-colors duration-200',
        isScrolled
          ? 'border-b border-[#182A2D] bg-[#020607]/94 backdrop-blur-md'
          : 'border-b border-[#111B1D]/70 bg-[#020607]/82 backdrop-blur-sm',
      )}
    >
      <div className="mx-auto flex h-16 max-w-340 items-center justify-between gap-3 px-4 md:px-8">
        {/* Brand Identity */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 rounded-lg py-1 focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
        >
          <CyberSentinelLogo size={28} aria-hidden="true" />
          <div className="flex flex-col">
            <span className="text-[14px] font-medium tracking-tight text-[#FBFBFB]">
              CyberSentinel
            </span>
            <span className="cs-mono-meta hidden text-[9.5px] tracking-wider text-[#19C0BA] sm:block">
              DETECT · DEFEND · EMPOWER
            </span>
          </div>
        </Link>

        {/* Primary Desktop Anchor Navigation */}
        <nav
          aria-label="Landing page sections"
          className="hidden items-center gap-0.5 xl:flex xl:gap-1"
        >
          {LANDING_NAV_ITEMS.map((item) => {
            const active = activeSectionId === item.sectionId;
            return (
              <a
                key={item.id}
                href={item.href}
                aria-current={active ? 'location' : undefined}
                className={cn(
                  'relative rounded-md px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none',
                  active
                    ? 'bg-[#102325] text-[#37E5DB]'
                    : 'text-[#A8B2B4] hover:bg-[#0B1416] hover:text-[#FBFBFB]',
                )}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="cs-rule-draw absolute inset-x-2.5 -bottom-px h-0.5 rounded-full bg-[#37E5DB]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Desktop & Tablet Actions (render crisp Sign In immediately without blank skeleton box) */}
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          {user ? (
            <AccountMenu user={user} onClientSignOut={signOut} />
          ) : (
            <Link
              href="/login"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 text-[12px] font-medium whitespace-nowrap text-[#DDE4E4] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign In</span>
            </Link>
          )}

          <Link
            href="/dashboard"
            onClick={() => trackLandingInteraction('dashboard_clicked', { source: 'navbar' })}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#0D1A1C] px-3 text-[12px] font-medium whitespace-nowrap text-[#E6EBEB] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
            <span>Launch Dashboard</span>
          </Link>

          <Link
            href="/scan"
            onClick={() => trackLandingInteraction('hero_scan_clicked', { source: 'navbar' })}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#19C0BA] px-3 text-[12px] font-medium whitespace-nowrap text-[#020607] transition-colors hover:bg-[#37E5DB] focus-visible:ring-2 focus-visible:ring-[#37E5DB] focus-visible:outline-none"
          >
            <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Start Free Scan</span>
          </Link>
        </div>

        {/* Mobile & Tablet Menu Controls (< 1280px) */}
        <div className="flex shrink-0 items-center gap-2 xl:hidden">
          <Link
            href="/scan"
            onClick={() =>
              trackLandingInteraction('hero_scan_clicked', { source: 'navbar_mobile' })
            }
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#19C0BA] px-2.5 text-[11.5px] font-medium text-[#020607] md:hidden"
          >
            <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scan</span>
          </Link>
          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="landing-mobile-menu"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1C292B] bg-[#0B1113] text-[#E6EBEB] transition-colors hover:border-[#19C0BA] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Accessible Mobile & Tablet Drawer (< 1280px) */}
      {mobileOpen && (
        <div
          id="landing-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile landing navigation"
          className="cs-tab-panel-enter border-t border-[#162528] bg-[#040A0C]/98 px-4 py-4 backdrop-blur-md xl:hidden"
        >
          <nav aria-label="Mobile sections" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {LANDING_NAV_ITEMS.map((item) => {
              const active = activeSectionId === item.sectionId;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  aria-current={active ? 'location' : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-[12.5px] font-medium transition-colors',
                    active
                      ? 'border-[#19C0BA] bg-[#102325] text-[#37E5DB]'
                      : 'border-[#142224] bg-[#091113] text-[#D8E0E0] hover:border-[#19C0BA] hover:text-[#37E5DB]',
                  )}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-[#142224] pt-4 md:hidden">
            <Link
              href="/scan"
              onClick={() => {
                setMobileOpen(false);
                trackLandingInteraction('hero_scan_clicked', { source: 'mobile_drawer' });
              }}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#19C0BA] px-4 text-[13px] font-medium text-[#020607]"
            >
              <ScanSearch className="h-4 w-4" aria-hidden="true" />
              <span>Start Free Scan</span>
            </Link>
            <Link
              href="/dashboard"
              onClick={() => {
                setMobileOpen(false);
                trackLandingInteraction('dashboard_clicked', { source: 'mobile_drawer' });
              }}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#1E3B3E] bg-[#0D1A1C] px-4 text-[13px] font-medium text-[#E6EBEB]"
            >
              <LayoutGrid className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
              <span>Launch Dashboard</span>
            </Link>
            <Link
              href="/emergency"
              onClick={() => setMobileOpen(false)}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-4 text-[13px] font-medium text-[#FCA5A5]"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span>Emergency Help (India 1930)</span>
            </Link>
            {user ? (
              <div className="flex items-center justify-between rounded-lg border border-[#1C292B] bg-[#0A1214] px-3 py-2">
                <span className="text-[12px] text-[#B8C4C5]">Signed in</span>
                <AccountMenu user={user} onClientSignOut={signOut} />
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#1C292B] bg-[#0B1113] px-4 text-[13px] font-medium text-[#37E5DB]"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
