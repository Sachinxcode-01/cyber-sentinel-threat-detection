import { ClipboardList, ShieldCheck } from 'lucide-react';

export function ReportingGuide() {
  return (
    <section aria-label="Official Cybercrime Reporting Preparation Guide" className="cs-card p-4">
      <div className="mb-2.5 flex items-center gap-2">
        <ClipboardList className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
        <h2 className="cs-card-title">What to Keep Ready Before Calling 1930 or Filing Online</h2>
      </div>

      <ol className="list-decimal space-y-2 pl-4 text-[12px] leading-relaxed text-[#C5CDCE]">
        <li>
          <strong className="text-[#FBFBFB]">Exact Transaction &amp; Bank Details:</strong> Bank
          account/card number, beneficiary UPI ID or account number, UTR/reference number, amount, and
          exact date/time of each transfer.
        </li>
        <li>
          <strong className="text-[#FBFBFB]">Caller &amp; Platform Identifiers:</strong> Phone numbers,
          WhatsApp/Skype/Telegram usernames, SMS sender IDs, and suspicious URLs or APK download links.
        </li>
        <li>
          <strong className="text-[#FBFBFB]">Unaltered Screenshots:</strong> Full-screen captures of
          chats, call logs, bank debit SMS alerts, and fake FIR/warrant PDFs.
        </li>
        <li>
          <strong className="text-[#FBFBFB]">Submit Directly Yourself:</strong> Dial{' '}
          <span className="cs-mono-meta text-[#37E5DB]">1930</span> or file on{' '}
          <a
            href="https://cybercrime.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#37E5DB] underline hover:text-[#19C0BA]"
          >
            https://cybercrime.gov.in/
          </a>
          . CyberSentinel does not auto-submit reports and cannot promise financial recovery.
        </li>
      </ol>

      <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#182628] bg-[#081012] p-2.5 text-[11px] text-[#9A9E9F]">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#19C0BA]" aria-hidden="true" />
        <span>
          If you ran a CyberSentinel Digital Arrest or Phishing scan, you can export a sanitized JSON/PDF
          summary from that report to organize indicators before filing with authorities.
        </span>
      </div>
    </section>
  );
}
