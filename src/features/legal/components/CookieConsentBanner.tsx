'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Cookie } from 'lucide-react';
import { trackEvent } from '@/lib/analytics';
import { useComplianceStore } from '@/stores/compliance-store';

export function CookieConsentBanner() {
  const {
    hydrated,
    hydrate,
    bannerDismissed,
    acceptAllCookies,
    rejectNonEssentialCookies,
  } = useComplianceStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  if (!hydrated || bannerDismissed) {
    return null;
  }

  return (
    <aside
      role="region"
      aria-label="Cookie and Privacy Consent"
      className="fixed right-3 bottom-28 left-3 z-40 mx-auto max-w-md rounded-[10px] border border-[#1E3B3E] bg-[#081214]/96 p-3 shadow-[0_12px_30px_rgba(0,0,0,0.8)] backdrop-blur-xs sm:right-20 sm:bottom-4 sm:left-auto"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Cookie className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
          <div className="text-[11.5px] leading-relaxed text-[#B8C0C1]">
            <p className="font-medium text-[#FBFBFB]">Privacy &amp; Storage Notice</p>
            <p className="mt-0.5">
              CyberSentinel runs scans locally in volatile memory with zero tracking or ad cookies.{' '}
              <Link
                href="/legal/cookie-consent"
                className="text-[#37E5DB] underline-offset-2 hover:underline"
              >
                Manage preferences
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={rejectNonEssentialCookies}
            className="rounded-lg border border-[#1C292B] bg-[#0D1618] px-2.5 py-1.5 text-[11px] font-medium text-[#DDE4E4] transition-colors hover:border-[#2A4246] hover:text-[#FBFBFB]"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => {
              acceptAllCookies();
              trackEvent('consent_updated', { analytics: true }, { bypassConsentCheck: true });
            }}
            className="rounded-lg bg-[#19C0BA] px-2.5 py-1.5 text-[11px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB]"
          >
            Accept All
          </button>
        </div>
      </div>
    </aside>
  );
}
