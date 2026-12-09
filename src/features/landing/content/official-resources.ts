import { SITE_CONFIG } from '@/config/site';
import type { AwarenessArticle, OfficialResourceItem } from '@/features/landing/types';

export const AWARENESS_ARTICLES: readonly AwarenessArticle[] = [
  {
    id: 'suspicious-messages',
    title: 'Recognizing Suspicious Messages',
    category: 'Phishing & Smishing',
    summary:
      'Spot urgent threats, misspelled brand greetings, and off-channel contact requests before replying.',
    keyTakeaways: [
      'Watch for artificial deadlines ("within 2 hours") paired with account-freeze warnings.',
      'Check whether the message asks you to act outside your official banking or service app.',
    ],
    reviewedDate: '2026-12-08',
    href: '/scan/phishing',
    ctaLabel: 'Test a Message',
  },
  {
    id: 'verify-sender',
    title: 'Verifying Sender Identities',
    category: 'Email & Caller Trust',
    summary:
      'Display names and caller IDs can be spoofed; inspect email addresses, Reply-To fields, and official numbers.',
    keyTakeaways: [
      'Compare the sender email domain against the organization’s true domain, not just the display name.',
      'Verify suspicious calls by hanging up and dialing the official number on your bank card.',
    ],
    reviewedDate: '2026-12-08',
    href: '/scan/email',
    ctaLabel: 'Inspect Email Headers',
  },
  {
    id: 'protect-otps',
    title: 'Protecting Passwords & Verification Codes',
    category: 'Credential Hygiene',
    summary:
      'Legitimate support desks never ask for OTPs, ATM/UPI PINs, CVVs, or passwords to cancel a transaction.',
    keyTakeaways: [
      'Never share an OTP or enter a UPI PIN to "receive" a refund or reverse a charge.',
      'Use unique passwords and authenticator-based 2FA on critical email and financial accounts.',
    ],
    reviewedDate: '2026-12-08',
    href: '/awareness',
    ctaLabel: 'Read Credential Guide',
  },
  {
    id: 'deceptive-urls',
    title: 'Identifying Deceptive URLs',
    category: 'Link Safety',
    summary:
      'Read the registrable domain right before the first single slash and beware of lookalike characters.',
    keyTakeaways: [
      'Ignore brand names placed as subdomains (e.g., `sbi-kyc.untrusted-host.example`).',
      'Inspect unfamiliar links with a zero-fetch URL analyzer before opening them.',
    ],
    reviewedDate: '2026-12-08',
    href: '/scan/url',
    ctaLabel: 'Analyze a URL Safely',
  },
  {
    id: 'suspicious-apks',
    title: 'Avoiding Suspicious App Installations',
    category: 'Mobile Security',
    summary:
      'Do not sideload `.apk` files sent via WhatsApp or Telegram, and never grant Accessibility access to unknown tools.',
    keyTakeaways: [
      'Keep "Install unknown apps" disabled and download utilities only from official app stores.',
      'Disconnect remote-access apps (AnyDesk, TeamViewer) if requested by an unknown caller.',
    ],
    reviewedDate: '2026-12-08',
    href: '/scan/application',
    ctaLabel: 'Check App Risk',
  },
  {
    id: 'financial-pressure',
    title: 'Recognizing Financial Pressure',
    category: 'Payment Safety',
    summary:
      'Scammers fabricate urgency, fees, or high returns to prevent calm verification before money leaves your account.',
    keyTakeaways: [
      'Refuse "verification deposits," registration fees for job tasks, or last-minute invoice bank changes.',
      'Confirm any payment request out-of-band with a known trusted contact.',
    ],
    reviewedDate: '2026-12-08',
    href: '/scan/whatsapp',
    ctaLabel: 'Check Messaging Risk',
  },
  {
    id: 'digital-arrest-awareness',
    title: 'Understanding Digital Arrest Scams',
    category: 'Authority Coercion',
    summary:
      'No government agency, police unit, or court places citizens under arrest over video calls or demands bail transfers.',
    keyTakeaways: [
      'Scammers demand secrecy and continuous video surveillance to isolate victims from family.',
      'End the call immediately and verify with local police or dial 1930.',
    ],
    reviewedDate: '2026-12-08',
    href: '/scan/digital-arrest',
    ctaLabel: 'Check Coercion Indicators',
  },
  {
    id: 'reporting-cybercrime',
    title: 'Reporting Suspected Cybercrime',
    category: 'Emergency Response',
    summary:
      'Preserve evidence, freeze compromised banking channels, and report quickly via official national portals.',
    keyTakeaways: [
      'In India, call Helpline 1930 immediately for financial fraud and file at cybercrime.gov.in.',
      'Save screenshots, transaction IDs, URLs, and caller numbers before blocking.',
    ],
    reviewedDate: '2026-12-08',
    href: '/emergency',
    ctaLabel: 'Open Emergency Checklist',
  },
];

export const OFFICIAL_RESOURCES: readonly OfficialResourceItem[] = [
  {
    id: 'india-1930',
    name: 'India National Cyber Crime Helpline',
    jurisdiction: 'India (MHA / I4C)',
    channelType: 'helpline',
    displayValue: SITE_CONFIG.contact.emergencyHelpline,
    href: `tel:${SITE_CONFIG.contact.emergencyHelpline}`,
    description:
      '24x7 national helpline operated for reporting active financial cyber fraud and requesting rapid transaction freezes.',
  },
  {
    id: 'india-portal',
    name: 'National Cyber Crime Reporting Portal',
    jurisdiction: 'India (Government of India)',
    channelType: 'portal',
    displayValue: 'cybercrime.gov.in',
    href: SITE_CONFIG.contact.emergencyPortalUrl,
    description:
      'Official Government of India portal to submit online cybercrime complaints, digital arrest impersonation reports, and evidence.',
  },
  {
    id: 'cert-in',
    name: 'CERT-In (Indian Computer Emergency Response Team)',
    jurisdiction: 'India (MeitY)',
    channelType: 'advisory',
    displayValue: 'cert-in.org.in',
    href: 'https://www.cert-in.org.in',
    description:
      'National nodal agency publishing security advisories and vulnerability alerts for Indian internet users and organizations.',
  },
  {
    id: 'international-ic3',
    name: 'International Fraud Reporting Guidance',
    jurisdiction: 'Global Users',
    channelType: 'advisory',
    displayValue: 'CyberSentinel Emergency Guide',
    href: '/emergency',
    description:
      'Containment checklist and guidance on contacting local law enforcement and national cyber fraud centers outside India.',
  },
];
