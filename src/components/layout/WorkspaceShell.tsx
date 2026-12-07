'use client';

import { useState, type ReactNode } from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { AppSidebar } from '@/components/navigation/AppSidebar';
import { DashboardDataProvider } from '@/providers/DashboardDataProvider';

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <DashboardDataProvider>
      <div className="flex min-h-dvh w-full bg-[#020607] text-[#FBFBFB]">
        <AppSidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader onOpenMobileNav={() => setMobileOpen(true)} />
          <main className="relative flex-1">{children}</main>
        </div>
      </div>
    </DashboardDataProvider>
  );
}
