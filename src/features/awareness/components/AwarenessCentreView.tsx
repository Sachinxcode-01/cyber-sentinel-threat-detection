'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  PhoneCall,
  Search,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { cn } from '@/lib/utils';

type AwarenessLocale = 'en' | 'hi' | 'ta';

const LOCALE_OPTIONS: ReadonlyArray<{ id: AwarenessLocale; label: string }> = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिंदी' },
  { id: 'ta', label: 'தமிழ்' },
];

const LOCALIZED_UI: Record<
  AwarenessLocale,
  {
    eyebrow: string;
    title: string;
    description: string;
    emergencyCta: string;
    priorityHeading: string;
    searchPlaceholder: string;
    note?: string;
    digitalArrestTitle: string;
    digitalArrestSummary: string;
    phishingTitle: string;
    phishingSummary: string;
  }
> = {
  en: {
    eyebrow: 'Protection · Citizen & Analyst Guidance',
    title: 'Cybersecurity Awareness Centre',
    description:
      'Plain-language guides on digital arrest scams, deceptive links, malicious APKs, email spoofing, financial fraud, and family containment.',
    emergencyCta: 'Emergency Help (1930)',
    priorityHeading: 'Priority Citizen Advisories',
    searchPlaceholder: 'Search scams, OTP phishing, APK permissions, UPI safety, SPF/DKIM...',
    digitalArrestTitle: 'Recognizing Fake Police & "Digital Arrest" Video Calls',
    digitalArrestSummary:
      'Law enforcement, CBI, ED, customs, and TRAI never conduct interrogations over WhatsApp/Skype video or demand verification transfers.',
    phishingTitle: 'How SMS & Messaging Phishing Combines Urgency with Fake Verification',
    phishingSummary:
      'Attackers mimic KYC expiration alerts, electricity disconnection notices, and courier holds to force hasty OTP or card entry.',
  },
  hi: {
    eyebrow: 'सुरक्षा · नागरिक एवं विश्लेषक मार्गदर्शन',
    title: 'साइबर सुरक्षा जागरूकता केंद्र',
    description:
      'डिजिटल अरेस्ट स्कैम, फर्जी लिंक, संदिग्ध APK, ईमेल स्पूफिंग और वित्तीय धोखाधड़ी से बचाव के सरल उपाय।',
    emergencyCta: 'आपातकालीन सहायता (1930)',
    priorityHeading: 'प्राथमिक नागरिक परामर्श',
    searchPlaceholder: 'स्कैम, OTP फ़िशिंग, APK, UPI सुरक्षा खोजें...',
    note: 'प्राथमिक सलाह हिंदी में उपलब्ध हैं; विस्तृत तकनीकी चेकलिस्ट नीचे अंग्रेज़ी में हैं।',
    digitalArrestTitle: 'फर्जी पुलिस व "डिजिटल अरेस्ट" वीडियो कॉल को पहचानें',
    digitalArrestSummary:
      'पुलिस, CBI, ED, कस्टम्स या TRAI कभी भी WhatsApp/Skype वीडियो पर पूछताछ नहीं करते और न ही सत्यापन के नाम पर पैसे ट्रांसफर करने को कहते हैं।',
    phishingTitle: 'SMS व मैसेजिंग फ़िशिंग: जल्दबाज़ी और फर्जी KYC अलर्ट से बचें',
    phishingSummary:
      'ठग बिजली कटने, सिम बंद होने या KYC समाप्त होने का डर दिखाकर OTP या कार्ड जानकारी हासिल करने की कोशिश करते हैं।',
  },
  ta: {
    eyebrow: 'பாதுகாப்பு · குடிமக்கள் வழிகாட்டி',
    title: 'சைபர் பாதுகாப்பு விழிப்புணர்வு மையம்',
    description:
      'டிஜிட்டல் கைது மோசடிகள், போலி இணைப்புகள், சந்தேகத்திற்குரிய APKகள் மற்றும் நிதி மோசடிகளிலிருந்து பாதுகாப்பாக இருக்க எளிய வழிகாட்டிகள்.',
    emergencyCta: 'அவசர உதவி (1930)',
    priorityHeading: 'முக்கிய குடிமக்கள் அறிவுறுத்தல்கள்',
    searchPlaceholder: 'மோசடி, OTP பிஷிங், APK, UPI பாதுகாப்பு தேடுக...',
    note: 'முக்கிய அறிவுறுத்தல்கள் தமிழில் வழங்கப்பட்டுள்ளன; விரிவான தொழில்நுட்ப சரிபார்ப்பு பட்டியல்கள் கீழே ஆங்கிலத்தில் உள்ளன.',
    digitalArrestTitle: 'போலி காவல்துறை & "டிஜிட்டல் கைது" வீடியோ அழைப்புகளை அடையாளம் காணுங்கள்',
    digitalArrestSummary:
      'காவல்துறை, CBI, ED, சுங்கத்துறை அல்லது TRAI ஒருபோதும் WhatsApp/Skype வீடியோவில் விசாரணை நடத்தாது அல்லது பணப் பரிமாற்றம் கோராது.',
    phishingTitle: 'SMS & செய்தி பிஷிங்: அவசர எச்சரிக்கை மற்றும் போலி KYC மோசடி',
    phishingSummary:
      'மின்சாரம் துண்டிக்கப்படும் அல்லது KYC காலாவதியாகும் எனப் பயமுறுத்தி OTP அல்லது வங்கித் தகவல்களைப் பெற முயற்சிக்கிறார்கள்.',
  },
};

type TopicId =
  | 'all'
  | 'phishing'
  | 'digital-arrest'
  | 'url-safety'
  | 'application-security'
  | 'financial-scams'
  | 'email-security'
  | 'family-protection'
  | 'account-security';

interface AwarenessArticle {
  id: string;
  topic: Exclude<TopicId, 'all'>;
  topicLabel: string;
  featured?: boolean;
  title: string;
  summary: string;
  warningSigns: string[];
  protectiveSteps: string[];
  scannerHref: string;
  scannerLabel: string;
}

const TOPICS: ReadonlyArray<{ id: TopicId; label: string }> = [
  { id: 'all', label: 'All Topics' },
  { id: 'phishing', label: 'Phishing' },
  { id: 'digital-arrest', label: 'Digital Arrest' },
  { id: 'url-safety', label: 'URL Safety' },
  { id: 'application-security', label: 'Application Security' },
  { id: 'financial-scams', label: 'Financial Scams' },
  { id: 'email-security', label: 'Email Security' },
  { id: 'family-protection', label: 'Family Protection' },
  { id: 'account-security', label: 'Account Security' },
];

const ARTICLES: readonly AwarenessArticle[] = [
  {
    id: 'digital-arrest-coercion',
    topic: 'digital-arrest',
    topicLabel: 'Digital Arrest',
    featured: true,
    title: 'Recognizing Fake Police & "Digital Arrest" Video Calls',
    summary:
      'Law enforcement, CBI, ED, customs, and TRAI never conduct interrogations over WhatsApp/Skype video or demand verification transfers.',
    warningSigns: [
      'Caller claims your Aadhaar, courier parcel, or SIM is linked to money laundering or narcotics.',
      'Demands that you stay isolated on continuous video call ("do not tell family or disconnect").',
      'Shows fabricated arrest warrants, fake courtrooms, or uniformed backgrounds and requests "escrow" or "RBI clearance" deposits.',
    ],
    protectiveSteps: [
      'Disconnect the call immediately without negotiation or proof-of-innocence transfers.',
      'Dial 1930 (India National Cyber Crime Helpline) or file at cybercrime.gov.in if pressured or coerced.',
      'Paste suspicious transcripts or run the guided checklist inside CyberSentinel Digital Arrest Scanner.',
    ],
    scannerHref: '/scan/digital-arrest',
    scannerLabel: 'Open Digital Arrest Scanner',
  },
  {
    id: 'phishing-otp-lures',
    topic: 'phishing',
    topicLabel: 'Phishing',
    featured: true,
    title: 'How SMS & Messaging Phishing Combines Urgency with Fake Verification',
    summary:
      'Attackers mimic KYC expiration alerts, electricity disconnection notices, and courier holds to force hasty OTP or card entry.',
    warningSigns: [
      'Countdown deadlines ("account blocked in 2 hours", "SIM deactivated tonight") paired with an external link.',
      'Sender address is a personal mobile number or random short code instead of a registered bank header.',
      'Requests to enter netbanking passwords, PINs, CVV, or approve a collect request to receive money.',
    ],
    protectiveSteps: [
      'Navigate to your bank or utility directly through its official app or bookmarked website rather than SMS links.',
      'Remember legitimate banks send protective reminders ("Never share your OTP") rather than asking you to disclose codes.',
      'Inspect the text in CyberSentinel Phishing Scanner to extract and defang embedded links safely.',
    ],
    scannerHref: '/scan/phishing',
    scannerLabel: 'Open Phishing Scanner',
  },
  {
    id: 'url-anatomy-lookalikes',
    topic: 'url-safety',
    topicLabel: 'URL Safety',
    title: 'Inspecting Registrable Domains, Subdomains, and Lookalike Links',
    summary:
      'Understanding the true registrable domain (the label immediately before the public suffix) prevents falling for deceptive subdomains.',
    warningSigns: [
      'Brand keywords pushed into subdomains (e.g., sbi-verify.random-portal.example) where the real owner is random-portal.example.',
      'Homoglyph substitutions (paypa1, iclcl-bank), excessive hyphens, raw IPv4 hosts, or unencrypted http:// login paths.',
      'Shortened URLs or open redirect query parameters hiding the true final host.',
    ],
    protectiveSteps: [
      'Paste suspicious URLs into CyberSentinel URL Inspector instead of opening them in a browser.',
      'Verify Unicode/Punycode warnings when internationalized characters resemble Latin letters.',
    ],
    scannerHref: '/scan/url',
    scannerLabel: 'Inspect URL Anatomy',
  },
  {
    id: 'apk-sideload-hygiene',
    topic: 'application-security',
    topicLabel: 'Application Security',
    title: 'Avoiding Malicious APK Sideloads & Dangerous Android Permissions',
    summary:
      'Fraudsters send ".apk" files via WhatsApp disguised as bank KYC updates, courier trackers, or government rebate apps.',
    warningSigns: [
      'Installation link ending in .apk or hosted on file-sharing drives rather than Google Play Store.',
      'Requests for READ_SMS / RECEIVE_SMS (intercepting OTPs) combined with BIND_ACCESSIBILITY_SERVICE (screen reading/auto-clicking).',
      'Prompt asking you to disable Google Play Protect or install AnyDesk/TeamViewer remote-control tools.',
    ],
    protectiveSteps: [
      'Inspect downloaded APK metadata locally inside CyberSentinel Application Security without installing it.',
      'Revoke "Install Unknown Apps" permissions across browsers and messaging apps.',
    ],
    scannerHref: '/scan/application',
    scannerLabel: 'Open Application Inspector',
  },
  {
    id: 'financial-upi-refund-traps',
    topic: 'financial-scams',
    topicLabel: 'Financial Scams',
    title: 'UPI Collect Traps, "Mistaken Transfer" Scams, and Fake Refunds',
    summary:
      'Entering a UPI PIN is always required only to send money — never to receive a refund, prize, or payment.',
    warningSigns: [
      'Strangers ask you to accept a UPI "Collect Request" or scan a QR code to claim a refund.',
      'Promises of guaranteed daily returns on Telegram/WhatsApp task groups ("prepaid task scams").',
      'Pressure to install screen-sharing apps while logging into banking apps.',
    ],
    protectiveSteps: [
      'If unauthorized debit occurs, call 1930 and your bank fraud desk within the golden first 1-2 hours.',
      'Report suspicious UPI handles or payment screenshots to your PSP app and cybercrime.gov.in.',
    ],
    scannerHref: '/scan/whatsapp',
    scannerLabel: 'Check Messaging Scam',
  },
  {
    id: 'email-header-spoofing',
    topic: 'email-security',
    topicLabel: 'Email Security',
    title: 'Checking Sender Alignment, Reply-To Mismatches, and Auth Headers',
    summary:
      'Display names can be spoofed freely; inspect actual From domains, Reply-To addresses, and reported SPF/DKIM/DMARC headers.',
    warningSigns: [
      'Urgent invoice or HR notice whose Display Name says "Accounts Team" but actual address is an unrelated freemail account.',
      'Reply-To address points to a different external domain from the claimed organization.',
      'Executable attachments (.html, .iso, .zip, .vbs) or password-protected archives.',
    ],
    protectiveSteps: [
      'Paste raw headers and plain message text into Email Security Scanner without loading remote HTML images.',
      'Remember reported Authentication-Results headers are informational unless independently cryptographically verified.',
    ],
    scannerHref: '/scan/email',
    scannerLabel: 'Open Email Security',
  },
  {
    id: 'senior-citizen-family-shield',
    topic: 'family-protection',
    topicLabel: 'Family Protection',
    title: 'Protecting Senior Citizens & Family Members Against High-Pressure Calls',
    summary:
      'Coercion scams rely on panic, isolation, and shame; establishing a simple "2-minute pause and verify" family rule breaks the script.',
    warningSigns: [
      'Family member appears unusually anxious, locks themselves in a room on a continuous video call, or visits a bank urgently.',
      'Caller instructs the victim not to mention the call to relatives or bank staff.',
    ],
    protectiveSteps: [
      'Agree on a family verification phrase or rule: never transfer money or share banking details without speaking to a second family member in person.',
      'Save 1930 and bank fraud numbers in speed dial on elderly family members’ phones.',
    ],
    scannerHref: '/emergency',
    scannerLabel: 'Open Emergency Containment',
  },
  {
    id: 'account-hardening-essentials',
    topic: 'account-security',
    topicLabel: 'Account Security',
    title: 'Post-Exposure Account Hardening & Phishing-Resistant Recovery',
    summary:
      'If credentials were entered on a deceptive site or an unknown app was granted permissions, rapid containment limits damage.',
    warningSigns: [
      'Unrecognized login alerts, sudden SIM signal loss (possible SIM-swap), or unknown devices listed in active sessions.',
      'Unexpected forwarding rules added to your primary email inbox.',
    ],
    protectiveSteps: [
      'Change affected passwords from a clean, separate device using unique 12+ character passphrases.',
      'Enable authenticator-app or hardware-key MFA, sign out all active sessions, and review email forwarding filters.',
    ],
    scannerHref: '/assistant',
    scannerLabel: 'Ask Security Assistant',
  },
];

function calculateReadingMinutes(article: AwarenessArticle): number {
  const text = [
    article.title,
    article.summary,
    ...article.warningSigns,
    ...article.protectiveSteps,
  ].join(' ');
  const words = text.trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 180));
}

export function AwarenessCentreView() {
  const [locale, setLocale] = useState<AwarenessLocale>('en');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<TopicId>('all');
  const [expandedId, setExpandedId] = useState<string | null>(ARTICLES[0]?.id ?? null);
  const copy = LOCALIZED_UI[locale];

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ARTICLES.filter((article) => {
      if (selectedTopic !== 'all' && article.topic !== selectedTopic) return false;
      if (!q) return true;
      const haystack = [
        article.title,
        article.summary,
        article.topicLabel,
        ...article.warningSigns,
        ...article.protectiveSteps,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery, selectedTopic]);

  const featuredArticles = ARTICLES.filter((a) => a.featured);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 md:px-6">
      <PageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Awareness language"
              className="inline-flex items-center rounded-lg border border-[#18282A] bg-[#070E10] p-0.5 text-[11px]"
            >
              {LOCALE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={locale === opt.id}
                  onClick={() => setLocale(opt.id)}
                  className={cn(
                    'rounded-md px-2 py-1 font-medium transition-colors focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none',
                    locale === opt.id
                      ? 'bg-[#123946] text-[#37E5DB]'
                      : 'text-[#8A9496] hover:text-[#E6EBEB]',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <Link
              href="/emergency"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-1.5 text-[11.5px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#3B191D]"
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.emergencyCta}</span>
            </Link>
          </div>
        }
      />

      {copy.note && (
        <p className="rounded-lg border border-[#193335] bg-[#081315] px-3 py-2 text-[11.5px] text-[#9AC8C9]">
          {copy.note}
        </p>
      )}

      {/* Featured Guidance Strip */}
      <section aria-label="Featured Priority Guidance" className="cs-card cs-reveal-up p-4">
        <div className="mb-2.5 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">{copy.priorityHeading}</h2>
        </div>
        <div className="cs-stagger grid grid-cols-1 gap-3 md:grid-cols-2">
          {featuredArticles.map((item) => {
            const localizedTitle =
              item.id === 'digital-arrest-coercion'
                ? copy.digitalArrestTitle
                : item.id === 'phishing-otp-lures'
                  ? copy.phishingTitle
                  : item.title;
            const localizedSummary =
              item.id === 'digital-arrest-coercion'
                ? copy.digitalArrestSummary
                : item.id === 'phishing-otp-lures'
                  ? copy.phishingSummary
                  : item.summary;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-lg border border-[#193335] bg-[#081214] p-3.5"
              >
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[10.5px]">
                    <span className="rounded border border-[#1E3B3E] bg-[#0D1E20] px-2 py-0.5 font-medium text-[#37E5DB]">
                      {item.topicLabel}
                    </span>
                    <span className="cs-mono-meta inline-flex items-center gap-1 text-[#7D8587]">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {calculateReadingMinutes(item)} min read
                    </span>
                  </div>
                  <h3 className="text-[13.5px] font-medium text-[#FBFBFB]">{localizedTitle}</h3>
                  <p className="mt-1 text-[12px] leading-relaxed text-[#9A9E9F]">
                    {localizedSummary}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#142325] pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTopic(item.topic);
                      setExpandedId(item.id);
                    }}
                    className="text-[11.5px] font-medium text-[#37E5DB] hover:underline"
                  >
                    Read Full Guide
                  </button>
                  <Link
                    href={item.scannerHref}
                    className="inline-flex items-center gap-1 text-[11px] text-[#9A9E9F] hover:text-[#37E5DB]"
                  >
                    <span>{item.scannerLabel}</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Search & Topic Filters */}
      <section aria-label="Filter awareness guides" className="space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7D8587]"
            aria-hidden="true"
          />
          <label htmlFor="awareness-search" className="sr-only">
            Search awareness guides
          </label>
          <input
            id="awareness-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="cs-auth-input h-10 w-full rounded-lg border bg-[#070D0E] pr-3 pl-9 text-[12.5px] text-[#FBFBFB] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Awareness topics">
          {TOPICS.map((topic) => {
            const active = selectedTopic === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedTopic(topic.id)}
                className={cn(
                  'rounded-full border px-3 py-1 text-[11px] font-medium transition-colors focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none',
                  active
                    ? 'border-[#19C0BA] bg-[#123946]/70 text-[#37E5DB]'
                    : 'border-[#182628] bg-[#091214] text-[#9A9E9F] hover:border-[#244246] hover:text-[#E6EBEB]',
                )}
              >
                {topic.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Guides List */}
      {filteredArticles.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
          title="No matching awareness guides"
          description="Try clearing your search keyword or switching back to All Topics."
          action={
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedTopic('all');
              }}
              className="rounded-lg border border-[#1E3B3E] bg-[#0D1E20] px-3 py-1.5 text-[12px] font-medium text-[#37E5DB] hover:bg-[#132C2F]"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filteredArticles.map((article) => {
            const isOpen = expandedId === article.id;
            const mins = calculateReadingMinutes(article);
            return (
              <article key={article.id} className="cs-card overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[10.5px]">
                      <span className="rounded border border-[#193335] bg-[#0B1618] px-2 py-0.5 text-[#19C0BA]">
                        {article.topicLabel}
                      </span>
                      <span className="cs-mono-meta inline-flex items-center gap-1 text-[#7D8587]">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {mins} min read
                      </span>
                    </div>
                    <h2 className="text-[14px] font-medium text-[#FBFBFB]">{article.title}</h2>
                    <p className="text-[12px] leading-relaxed text-[#9A9E9F]">{article.summary}</p>
                  </div>

                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? null : article.id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#1A2D30] bg-[#0A1416] px-3 py-1.5 text-[11.5px] font-medium text-[#DDE4E4] hover:border-[#19C0BA] hover:text-[#37E5DB]"
                  >
                    <span>{isOpen ? 'Hide Checklist' : 'Read Checklist'}</span>
                    {isOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {isOpen && (
                  <div className="cs-tab-panel-enter border-t border-[#142325] bg-[#070E10] p-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <h3 className="mb-2 text-[11.5px] font-semibold tracking-wide text-[#FBBF24] uppercase">
                          Common Warning Signs
                        </h3>
                        <ul className="space-y-1.5 text-[12px] text-[#C5CDCE]">
                          {article.warningSigns.map((sign) => (
                            <li key={sign} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FBBF24]" />
                              <span>{sign}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h3 className="mb-2 text-[11.5px] font-semibold tracking-wide text-[#37E5DB] uppercase">
                          Protective Actions
                        </h3>
                        <ul className="space-y-1.5 text-[12px] text-[#C5CDCE]">
                          {article.protectiveSteps.map((step) => (
                            <li key={step} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
                              <span>{step}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#142325] pt-3">
                      <Link
                        href={article.scannerHref}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#0D1E20] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] hover:bg-[#132C2F]"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{article.scannerLabel}</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                      <Link
                        href="/emergency"
                        className="text-[11.5px] text-[#FCA5A5] hover:underline"
                      >
                        Need urgent containment? View Emergency Helplines →
                      </Link>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Verified Official Resources */}
      <section aria-label="Official Cyber Safety Resources" className="cs-card p-4">
        <h2 className="cs-card-title mb-2">Official Government &amp; Reporting Channels</h2>
        <p className="mb-3 text-[12px] text-[#9A9E9F]">
          CyberSentinel provides local risk analysis and educational guidance; official complaints
          and financial holds must be submitted directly through authorized channels.
        </p>
        <div className="cs-stagger grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <a
            href="https://cybercrime.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg border border-[#182628] bg-[#081012] p-3 text-[12px] text-[#E6EBEB] hover:border-[#19C0BA]"
          >
            <div>
              <p className="font-medium">National Cyber Crime Portal</p>
              <p className="cs-mono-meta text-[10.5px] text-[#7D8587]">cybercrime.gov.in · Dial 1930</p>
            </div>
            <ExternalLink className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
          </a>
          <a
            href="https://www.cert-in.org.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg border border-[#182628] bg-[#081012] p-3 text-[12px] text-[#E6EBEB] hover:border-[#19C0BA]"
          >
            <div>
              <p className="font-medium">CERT-In Advisories</p>
              <p className="cs-mono-meta text-[10.5px] text-[#7D8587]">cert-in.org.in</p>
            </div>
            <ExternalLink className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
          </a>
          <a
            href="https://sachet.rbi.org.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg border border-[#182628] bg-[#081012] p-3 text-[12px] text-[#E6EBEB] hover:border-[#19C0BA]"
          >
            <div>
              <p className="font-medium">RBI Sachet Portal</p>
              <p className="cs-mono-meta text-[10.5px] text-[#7D8587]">sachet.rbi.org.in</p>
            </div>
            <ExternalLink className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
}
