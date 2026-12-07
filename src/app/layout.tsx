import type { Metadata } from 'next';
import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import type { ReactNode } from 'react';
import { SITE_CONFIG } from '@/config/site';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description: SITE_CONFIG.description,
  manifest: '/manifest/site.webmanifest',
  icons: {
    icon: '/branding/logo-mark.svg',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} dark`}>
      {/* Prevent hydration mismatch warnings when browser extensions inject attributes onto body */}
      <body
        suppressHydrationWarning
        className="min-h-dvh bg-[#020607] text-[#FBFBFB] antialiased selection:bg-[#19C0BA]/30 selection:text-[#FBFBFB]"
      >
        {children}
      </body>
    </html>
  );
}
