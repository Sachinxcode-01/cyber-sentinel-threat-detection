'use client';

import { useState, type ReactNode } from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { StickyMobileCta } from '@/components/layout/StickyMobileCta';
import { WorkspaceFooter } from '@/components/layout/WorkspaceFooter';
import { AppSidebar } from '@/components/navigation/AppSidebar';
import { CloudHistorySync } from '@/components/history/CloudHistorySync';
import { CookieConsentBanner } from '@/features/legal/components/CookieConsentBanner';
import { DashboardDataProvider } from '@/providers/DashboardDataProvider';
import { SupabaseAuthProvider } from '@/providers/SupabaseAuthProvider';

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <SupabaseAuthProvider>
      <DashboardDataProvider>
        <CloudHistorySync />
        <div className="flex min-h-dvh w-full bg-[#020607] text-[#FBFBFB]">
          <AppSidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
          <div className="flex min-w-0 flex-1 flex-col">
            <AppHeader onOpenMobileNav={() => setMobileOpen(true)} />
            <main className="relative flex-1">{children}</main>
            <WorkspaceFooter />
          </div>
          <StickyMobileCta />
          <CookieConsentBanner />
        </div>
      </DashboardDataProvider>
    </SupabaseAuthProvider>
  );
}
