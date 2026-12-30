'use client';

import { Suspense, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { AppHeader } from '@/components/layout/AppHeader';
import { StickyMobileCta } from '@/components/layout/StickyMobileCta';
import { WorkspaceFooter } from '@/components/layout/WorkspaceFooter';
import { AccountDeletedBanner } from '@/components/navigation/account-deleted-banner';
import { AppSidebar } from '@/components/navigation/AppSidebar';
import { PasswordSetupBanner } from '@/components/navigation/password-setup-banner';
import { CloudHistorySync } from '@/components/history/CloudHistorySync';
import { RouteProgressBar } from '@/components/motion/RouteProgressBar';
import { CommandPalette } from '@/components/ui/command-palette';
import { CookieConsentBanner } from '@/features/legal/components/CookieConsentBanner';
import { DashboardDataProvider } from '@/providers/DashboardDataProvider';
import { SupabaseAuthProvider } from '@/providers/SupabaseAuthProvider';

export function WorkspaceShell({
  children,
  initialUser = null,
}: {
  children: ReactNode;
  initialUser?: User | null;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  return (
    <SupabaseAuthProvider initialUser={initialUser}>
      <DashboardDataProvider>
        <CloudHistorySync />
        <RouteProgressBar />
        <div className="flex min-h-dvh w-full bg-[#020607] text-[#FBFBFB]">
          <AppSidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
          <div className="flex min-w-0 flex-1 flex-col">
            <AppHeader onOpenMobileNav={() => setMobileOpen(true)} />
            <Suspense fallback={null}>
              <AccountDeletedBanner />
            </Suspense>
            <PasswordSetupBanner />
            <main className="relative flex-1 overflow-x-clip">
              <div
                key={pathname}
                className={pathname === '/emergency' ? 'h-full' : 'cs-page-enter h-full'}
              >
                {children}
              </div>
            </main>
            <WorkspaceFooter />
          </div>
          <StickyMobileCta />
          <CookieConsentBanner />
          <CommandPalette />
        </div>
      </DashboardDataProvider>
    </SupabaseAuthProvider>
  );
}
