import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, PhoneCall, ScanSearch, ShieldAlert } from 'lucide-react';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';

export const metadata: Metadata = {
  title: '404 — Page Not Found',
  description:
    'The requested CyberSentinel page could not be found. Return to the Operations Center, Unified Threat Scanner, or Emergency Help.',
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#020607] p-6 text-center text-[#FBFBFB]">
      <div className="cs-card w-full max-w-md p-6 sm:p-8">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#1E3B3E] bg-[#0B191B]">
          <CyberSentinelLogo size={30} />
        </div>

        <p className="cs-mono-meta mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#2C2415] bg-[#17120A] px-2.5 py-0.5 text-[10.5px] uppercase tracking-widest text-[#FACC15]">
          <ShieldAlert className="h-3 w-3" aria-hidden="true" />
          <span>404 — Route Not Found</span>
        </p>

        <h1 className="mt-2 text-[22px] font-medium tracking-tight text-[#FBFBFB]">
          Workspace page unavailable
        </h1>
        <p className="mt-2 text-[12.5px] leading-relaxed text-[#9A9E9F]">
          The route you requested does not exist or may have moved. Use one of the verified
          CyberSentinel paths below to continue safely.
        </p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-[#1E3B3E] bg-[#132728] px-4 py-2 text-[12.5px] font-medium text-[#2FE3DA] transition-colors hover:bg-[#193537] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Operations Center</span>
          </Link>
          <Link
            href="/scan"
            className="inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-[#1C292B] bg-[#0B1113] px-4 py-2 text-[12.5px] font-medium text-[#E6EBEB] transition-colors hover:border-[#2B4E52] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA]"
          >
            <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Threat Scanner</span>
          </Link>
        </div>

        <div className="mt-5 border-t border-[#162325] pt-4 text-[11.5px] text-[#7D8587]">
          <Link
            href="/emergency"
            className="inline-flex items-center gap-1.5 text-[#9A9E9F] transition-colors hover:text-[#37E5DB]"
          >
            <PhoneCall className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
            <span>Need urgent scam help? Visit Emergency Support (Helpline 1930)</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
