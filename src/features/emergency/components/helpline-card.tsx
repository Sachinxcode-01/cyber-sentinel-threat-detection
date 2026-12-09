import { ExternalLink, PhoneCall, ShieldAlert } from 'lucide-react';

export function HelplineCard() {
  return (
    <section
      aria-label="National Cybercrime Helpline 1930 and Reporting Portal"
      className="cs-card border-[#4A1C20] bg-[#140A0B] p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <div className="mb-1 flex items-center gap-2 text-[#FCA5A5]">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="cs-mono-meta text-[11px] uppercase tracking-wider">
              Immediate Official Assistance · Available Without Login
            </span>
          </div>
          <h2 className="text-[15px] font-semibold text-[#FBFBFB]">
            If money was demanded, transferred, or you are on a coercive call — act now
          </h2>
          <p className="mt-1 text-[12px] leading-relaxed text-[#D8C5C6]">
            Hang up any video or screen-sharing call immediately. In India, call{' '}
            <strong className="text-[#FBFBFB]">1930</strong> (24×7) and report directly on the
            National Cyber Crime Reporting Portal. CyberSentinel never submits complaints on your
            behalf and cannot guarantee fund recovery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="tel:1930"
            className="inline-flex items-center gap-2 rounded-lg border border-[#EF4444]/60 bg-[#3B1518] px-3.5 py-2 text-[12.5px] font-semibold text-[#FEE2E2] transition-colors hover:bg-[#4D1B1F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444]"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            <span>Call 1930 (India)</span>
          </a>

          <a
            href="https://cybercrime.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#19C0BA]/50 bg-[#0D1E20] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] transition-colors hover:bg-[#132C2F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA]"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open cybercrime.gov.in</span>
          </a>
        </div>
      </div>
    </section>
  );
}
