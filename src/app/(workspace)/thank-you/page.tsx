import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, PhoneCall, ScanSearch } from 'lucide-react';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';

export const metadata: Metadata = {
  title: 'Submission Received — Thank You',
  description:
    'Your CyberSentinel inquiry or scam report has been received. Review your reference ID and next safety steps.',
  robots: {
    index: false,
    follow: true,
  },
};

const CATEGORY_LABELS: Record<string, string> = {
  'scam-report': 'Scam / Suspicious Campaign Report',
  'false-positive': 'Scanner False Positive Review',
  'privacy-request': 'Privacy & Data Rights Inquiry',
  'general-support': 'General Support Inquiry',
};

export default async function ThankYouPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; category?: string }>;
}) {
  const params = await searchParams;
  const referenceId =
    params.ref && /^CS-[A-Z0-9]{4,12}$/.test(params.ref) ? params.ref : 'CS-RECEIVED';
  const categoryLabel =
    (params.category && CATEGORY_LABELS[params.category]) || 'CyberSentinel Support Inquiry';

  return (
    <WorkspacePlaceholder
      title="Thank You for Reaching Out"
      description="Your submission has been validated and routed to the CyberSentinel Trust & Safety desk."
      phaseTarget="Confirmation"
    >
      <section className="cs-card max-w-2xl p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E3B3E] bg-[#0D2123] text-[#37E5DB]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-[16px] font-medium text-[#FBFBFB]">
              Submission Confirmed
            </h2>
            <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">
              Category: <span className="text-[#E6EBEB]">{categoryLabel}</span>
            </p>
            <p className="text-[12.5px] text-[#9A9E9F]">
              Reference ID:{' '}
              <span className="cs-mono-meta rounded border border-[#1E3B3E] bg-[#081315] px-2 py-0.5 text-[#37E5DB]">
                {referenceId}
              </span>
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-lg border border-[#182628] bg-[#071012] p-4 text-[12px] leading-relaxed text-[#B8C0C1]">
          <p className="font-medium text-[#E6EBEB]">What happens next?</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[#9A9E9F]">
            <li>Our team typically responds to non-emergency inquiries within 1 business day.</li>
            <li>
              If you are currently experiencing financial fraud or a digital arrest call, do not
              wait — hang up and dial <strong className="text-[#37E5DB]">1930</strong> immediately.
            </li>
            <li>
              You can continue scanning suspicious URLs or messages locally anytime with zero data
              retention.
            </li>
          </ul>
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#1E3B3E] bg-[#132728] px-4 py-2 text-[12px] font-medium text-[#37E5DB] transition-colors hover:bg-[#193537]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return to Operations Center</span>
          </Link>

          <Link
            href="/scan"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#1C292B] bg-[#0B1113] px-4 py-2 text-[12px] font-medium text-[#E6EBEB] transition-colors hover:border-[#2B4E52] hover:text-[#37E5DB]"
          >
            <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Unified Scanner</span>
          </Link>

          <Link
            href="/emergency"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#3A2224] bg-[#1C0E10] px-4 py-2 text-[12px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#291417]"
          >
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Emergency Help (1930)</span>
          </Link>
        </div>
      </section>
    </WorkspacePlaceholder>
  );
}
