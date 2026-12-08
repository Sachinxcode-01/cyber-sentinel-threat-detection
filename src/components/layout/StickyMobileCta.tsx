'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PhoneCall, ScanSearch } from 'lucide-react';
import { trackEvent } from '@/lib/analytics';

export function StickyMobileCta() {
  const pathname = usePathname();
  const isOnUnifiedScan = pathname === '/scan';
  const primaryHref = isOnUnifiedScan ? '/scan/url' : '/scan';
  const primaryLabel = isOnUnifiedScan ? 'URL Scanner' : 'Scan Threat';

  return (
    <div
      role="region"
      aria-label="Quick mobile actions"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[#182B2E] bg-[#040A0C]/95 px-3 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto flex max-w-md items-center gap-2">
        <Link
          href={primaryHref}
          onClick={() => trackEvent('cta_clicked', { cta: 'sticky_mobile_scan', route: pathname })}
          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[#19C0BA] px-3 text-[12px] font-medium text-[#020607] transition-colors hover:bg-[#37E5DB]"
        >
          <ScanSearch className="h-4 w-4" aria-hidden="true" />
          <span>{primaryLabel}</span>
        </Link>

        <Link
          href="/emergency"
          onClick={() =>
            trackEvent('cta_clicked', { cta: 'sticky_mobile_emergency', route: pathname })
          }
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[8px] border border-[#4A1C20] bg-[#220F12] px-3 text-[12px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#32161A]"
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          <span>1930 Help</span>
        </Link>
      </div>
    </div>
  );
}
