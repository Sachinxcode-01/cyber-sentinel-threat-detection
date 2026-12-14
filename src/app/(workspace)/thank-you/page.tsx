import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Info, PhoneCall, ScanSearch } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'Submission Received — Thank You',
  description:
    'Your CyberSentinel inquiry or scam report has been validated. Review your reference ID and delivery status.',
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
  searchParams: Promise<{ ref?: string; category?: string; dispatched?: string }>;
}) {
  const params = await searchParams;
  const referenceId =
    params.ref && /^CS-[A-Z0-9]{4,12}$/.test(params.ref) ? params.ref : 'CS-RECEIVED';
  const categoryLabel =
    (params.category && CATEGORY_LABELS[params.category]) || 'CyberSentinel Support Inquiry';
  const emailDispatched = params.dispatched === '1';

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 md:px-6">
      <PageHeader
        title="Inquiry Validated"
        description="Review your submission reference ID and current mail delivery status below."
        eyebrow="Support Desk"
      />

      <section className="cs-card max-w-2xl p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E3B3E] bg-[#0D2123] text-[#37E5DB]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-[16px] font-medium text-[#FBFBFB]">
              {emailDispatched ? 'Submission Dispatched via Email' : 'Submission Validated Locally'}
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

        {!emailDispatched && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#3F3412] bg-[#211B0C]/80 p-3.5 text-[12px] text-[#FDE68A]"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-medium">SMTP Email Dispatch Is Not Configured Here</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#E5D38A]">
                Your form was validated, but automated email delivery is disabled in this
                environment. To reach the project team directly, write to{' '}
                <a
                  href={`mailto:${SITE_CONFIG.contact.supportEmail}`}
                  className="underline hover:text-[#FBFBFB]"
                >
                  {SITE_CONFIG.contact.supportEmail}
                </a>{' '}
                with reference <span className="cs-mono-meta">{referenceId}</span>.
              </p>
            </div>
          </div>
        )}

        <div className="mt-5 rounded-lg border border-[#182628] bg-[#071012] p-4 text-[12px] leading-relaxed text-[#B8C0C1]">
          <p className="font-medium text-[#E6EBEB]">Important Safety Reminders</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[#9A9E9F]">
            <li>
              If you are currently experiencing financial fraud or a digital arrest call, do not
              wait — hang up and dial <strong className="text-[#37E5DB]">1930</strong> immediately or
              report at{' '}
              <a
                href={SITE_CONFIG.contact.emergencyPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#37E5DB] hover:underline"
              >
                cybercrime.gov.in
              </a>
              .
            </li>
            <li>
              You can continue scanning suspicious URLs or messages locally anytime with zero raw
              submission retention.
            </li>
          </ul>
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-4 py-2 text-[12px] font-medium text-[#37E5DB] transition-colors hover:bg-[#193537]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return to Operations Center</span>
          </Link>

          <Link
            href="/scan"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-4 py-2 text-[12px] font-medium text-[#E6EBEB] transition-colors hover:border-[#2B4E52] hover:text-[#37E5DB]"
          >
            <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Unified Scanner</span>
          </Link>

          <Link
            href="/emergency"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A2224] bg-[#1C0E10] px-4 py-2 text-[12px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#291417]"
          >
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Emergency Help (1930)</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
