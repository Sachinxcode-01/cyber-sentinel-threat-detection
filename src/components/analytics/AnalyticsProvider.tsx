'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { hasAnalyticsConsent, trackEvent } from '@/lib/analytics';
import { useComplianceStore } from '@/stores/compliance-store';

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || '';

export function AnalyticsProvider() {
  const pathname = usePathname();
  const hydrate = useComplianceStore((s) => s.hydrate);
  const analyticsEnabled = useComplianceStore(
    (s) => s.hydrated && s.cookiePreferences.diagnostics && hasAnalyticsConsent(),
  );

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!analyticsEnabled) return;
    trackEvent('page_view', { route: pathname });
  }, [analyticsEnabled, pathname]);

  if (!analyticsEnabled || !GA_MEASUREMENT_ID) {
    return null;
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`}
        strategy="afterInteractive"
      />
      <Script id="cs-ga-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}', { anonymize_ip: true });`}
      </Script>
    </>
  );
}
