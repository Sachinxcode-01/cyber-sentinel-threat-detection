import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Link2, MailWarning, QrCode, ShieldAlert, Smartphone, Users } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Cybersecurity Awareness Centre',
  description:
    'Plain-language cybersecurity awareness guides covering digital arrest scams, suspicious links, mobile app hygiene, phishing, and family safety for citizens and students.',
};

const GUIDES = [
  {
    id: 'digital-arrest',
    icon: ShieldAlert,
    iconColor: 'text-[#FCA5A5]',
    category: 'Scam Awareness',
    title: 'Recognizing Digital Arrest Scams',
    description:
      'No real law-enforcement agency in India places citizens under "digital arrest" over WhatsApp, Skype, or any video call. These calls are elaborate social-engineering scripts designed to induce panic and extort money.',
    bullets: [
      'Legitimate police never conduct arrests via video call or demand money for verification.',
      'Callers claiming to be from CBI, ED, Narcotics, or Cyber Crime Branch via messaging apps are always fraudulent.',
      'Never transfer money to any escrow, safe account, or RBI clearance account.',
      'Isolate the call, note the number, and immediately report to Cyber Crime Helpline 1930.',
    ],
    link: { href: '/scan/digital-arrest', label: 'Scan a transcript' },
  },
  {
    id: 'phishing-links',
    icon: Link2,
    iconColor: 'text-[#F97316]',
    category: 'URL Safety',
    title: 'Identifying Phishing Links & Deceptive URLs',
    description:
      'Phishing links mimic trusted brands using lookalike domains, misleading subdomains, and urgency-driven messages. A single wrong click can expose credentials or install malware.',
    bullets: [
      'Check the root domain immediately before the first / after https://. Ignore subdomains like sbi., icici., or secure.',
      'Never click shortened links in SMS or WhatsApp messages claiming account suspension, KYC failures, or prize wins.',
      'Watch for Unicode homoglyphs: characters resembling Latin letters from different scripts.',
      'When in doubt, navigate directly to the official website by typing the address manually.',
    ],
    link: { href: '/scan/url', label: 'Analyze a URL' },
  },
  {
    id: 'app-safety',
    icon: Smartphone,
    iconColor: 'text-[#86EFAC]',
    category: 'App Safety',
    title: 'Safe Mobile App Practices',
    description:
      'Malicious apps disguised as utilities, loan services, or government tools are a leading vector for financial fraud and credential theft in India.',
    bullets: [
      'Install banking, UPI, and utility apps only from Google Play or the Apple App Store - never via APK links shared over chat.',
      'Deny Accessibility Service, SMS Read, and Device Admin permissions to any app without an obvious need for them.',
      'Review permissions before installing; a flashlight app requesting Contacts or Call Logs is a red flag.',
      'Uninstall apps you no longer use - dormant apps can still access data in the background.',
    ],
    link: { href: '/scan/application', label: 'Inspect an APK' },
  },
  {
    id: 'email-sms-fraud',
    icon: MailWarning,
    iconColor: 'text-[#FDE68A]',
    category: 'Phishing',
    title: 'Spotting Fraudulent Emails & SMS',
    description:
      'Fraudulent emails and smishing (SMS phishing) messages exploit urgency, authority, and reward to trick recipients into acting without thinking.',
    bullets: [
      'Verify the actual sender domain - display names like "SBI Official" can mask addresses like noreply@sbi-secure-login.xyz.',
      'Never click Verify Now, Update KYC, or Claim Reward links in unsolicited SMS messages.',
      'Legitimate banks never ask for OTPs, CVVs, card numbers, or internet banking passwords via email or SMS.',
      'Check for SPF/DKIM/DMARC failures in email headers - these indicate the message may have been spoofed.',
    ],
    link: { href: '/scan/email', label: 'Check an email' },
  },
  {
    id: 'family-safety',
    icon: Users,
    iconColor: 'text-[#C4B5FD]',
    category: 'Family Safety',
    title: 'Protecting Senior Citizens & Family Members',
    description:
      'Older adults and less digitally-familiar family members are disproportionately targeted by telephone and video-call scams that rely on confusion, fear, and urgency.',
    bullets: [
      'Establish a family safe phrase - a codeword to verify that an urgent financial request is legitimate.',
      'Teach family members to pause any call demanding immediate payment and call back on the official number.',
      'Never share OTPs, UPI PINs, or remote screen-sharing access with unknown callers, even those claiming to be from a bank or government.',
      'Report fraudulent numbers to the TRAI DND registry and the National Cyber Crime Reporting Portal.',
    ],
    link: null,
  },
  {
    id: 'qr-upi',
    icon: QrCode,
    iconColor: 'text-[#67E8F9]',
    category: 'Payment Safety',
    title: 'Safe QR Code & UPI Practices',
    description:
      'Fraudulent QR codes and fake UPI collection requests are increasingly used to steal money by impersonating payment portals, refund flows, or vendor accounts.',
    bullets: [
      'Scanning a QR code to receive money is impossible - any QR code claiming to send you money is a scam.',
      'Inspect the UPI ID in a payment request carefully; scammers use IDs like sbi-refund@icici or govt-verify@paytm.',
      'Never enter your UPI PIN after scanning an unknown QR code, even if prompted by an official-looking screen.',
      'Use the QR Security Inspector to decode and examine a QR payload before acting on it.',
    ],
    link: { href: '/scan/qr', label: 'Inspect a QR code' },
  },
] as const;

export default function AwarenessPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6">
      <div className="mb-1">
        <h1 className="cs-title-page">Cybersecurity Awareness Centre</h1>
        <p className="cs-subtitle-page mt-1">
          Plain-language guidance for citizens, students, professionals, and senior citizens on
          recognizing and avoiding online threats.
        </p>
      </div>
      <p className="mb-6 text-[11px] text-[#5A6468]">6 guides covering key online threat categories.</p>

      <div className="grid gap-4 md:grid-cols-2">
        {GUIDES.map((guide) => {
          const Icon = guide.icon;
          return (
            <section
              key={guide.id}
              className="cs-card flex flex-col p-5"
              aria-labelledby={`guide-${guide.id}-title`}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1C292B] bg-[#070E10]">
                  <Icon className={`h-4 w-4 ${guide.iconColor}`} aria-hidden="true" />
                </div>
                <span className="text-[10.5px] uppercase tracking-wide text-[#5A6468]">
                  {guide.category}
                </span>
              </div>

              <h2 id={`guide-${guide.id}-title`} className="cs-card-title mt-3 mb-2">
                {guide.title}
              </h2>

              <p className="mb-3 text-[12.5px] leading-relaxed text-[#9A9E9F]">
                {guide.description}
              </p>

              <ul className="mb-4 flex-1 space-y-2">
                {guide.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2 text-[12px] text-[#8A9496]">
                    <span
                      className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]"
                      aria-hidden="true"
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>

              {guide.link && (
                <div className="mt-auto flex justify-end">
                  <Link
                    href={guide.link.href}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] hover:bg-[#193537]"
                  >
                    <span>{guide.link.label}</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </section>
          );
        })}
      </div>

      <section className="mt-6 cs-card p-5" aria-labelledby="take-action-heading">
        <h2 id="take-action-heading" className="cs-card-title mb-2">
          Start a Security Assessment
        </h2>
        <p className="mb-5 text-[12.5px] text-[#9A9E9F]">
          Use CyberSentinel&#39;s detection tools to analyze suspicious content right now. All
          analysis runs locally in your browser - nothing is sent to external servers without your
          explicit consent.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/scan"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] hover:bg-[#193537]"
          >
            <span>Unified Scanner</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
          <Link
            href="/scan/url"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] hover:bg-[#193537]"
          >
            <span>URL Scanner</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
          <Link
            href="/emergency"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3.5 py-2 text-[12px] font-medium text-[#FCA5A5] hover:bg-[#3B191D]"
          >
            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
            <span>Emergency Help</span>
          </Link>
        </div>
      </section>
    </div>
  );
}