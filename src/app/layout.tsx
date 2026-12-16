import type { Metadata } from 'next';
import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import type { ReactNode } from 'react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { AnalyticsProvider } from '@/components/analytics/AnalyticsProvider';
import { SITE_CONFIG } from '@/config/site';
import { FloatingAssistant } from '@/features/ai-assistant/components/floating/FloatingAssistant';
import { GlobalAssistantProvider } from '@/features/ai-assistant/providers/GlobalAssistantProvider';
import { DashboardDataProvider } from '@/providers/DashboardDataProvider';
import { SupabaseAuthProvider } from '@/providers/SupabaseAuthProvider';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: {
    default: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description: SITE_CONFIG.description,
  applicationName: SITE_CONFIG.name,
  manifest: '/manifest/site.webmanifest',
  icons: {
    icon: [
      { url: '/branding/logo-mark.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/icons/icon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    siteName: SITE_CONFIG.name,
    title: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    description: SITE_CONFIG.description,
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    description: SITE_CONFIG.description,
  },
  robots: {
    index: true,
    follow: true,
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
        <AnalyticsProvider />
        <SupabaseAuthProvider>
          <DashboardDataProvider>
            <GlobalAssistantProvider>
              {children}
              <FloatingAssistant />
            </GlobalAssistantProvider>
          </DashboardDataProvider>
        </SupabaseAuthProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
