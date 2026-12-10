import type { BentoFeatureItem, ThreatCategoryTab } from '@/features/landing/types';

export const BENTO_FEATURES: readonly BentoFeatureItem[] = [
  {
    id: 'phishing-detection',
    title: 'Phishing Detection',
    subtitle:
      'Contextual message analysis that flags credential solicitation, spoofed brand framing, and artificial urgency while highlighting matched evidence.',
    href: '/scan/phishing',
    ctaLabel: 'Open Phishing Scanner',
    status: 'operational',
    span: 'wide',
    highlights: [
      'Contextual message analysis',
      'Credential & OTP solicitation warnings',
      'Protective-language false-positive guard',
      'Safe plain-text evidence highlighting',
    ],
    visualType: 'phishing',
  },
  {
    id: 'screenshot-scanner',
    title: 'Screenshot Security Scanner',
    subtitle:
      'Select a suspicious-message screenshot and let browser-local OCR extract its text for the same explainable detection used across CyberSentinel — with evidence highlighted on the image.',
    href: '/scan/image',
    ctaLabel: 'Open Visual Threat Scanner',
    status: 'operational',
    span: 'standard',
    highlights: [
      'Browser-local OCR (English, Hindi, Kannada)',
      'Text correction before analysis',
      'Evidence bounding boxes on the image',
      'Multi-screenshot incident analysis',
    ],
    visualType: 'screenshot',
  },
  {
    id: 'qr-security',
    title: 'QR Security Inspector',
    subtitle:
      'Decode QR codes from images or your camera and inspect what they encode — websites, UPI payment instructions, Wi-Fi, contacts — before opening or paying anything.',
    href: '/scan/qr',
    ctaLabel: 'Open QR Security Inspector',
    status: 'operational',
    span: 'standard',
    highlights: [
      'Image and live-camera QR decoding',
      'UPI payee/amount inspection (unverified framing)',
      'Dangerous-scheme and deep-link flagging',
      'Payloads stay inert — never auto-opened',
    ],
    visualType: 'qr-security',
  },
  {
    id: 'url-security',
    title: 'URL Security',
    subtitle:
      'Zero-fetch structural link inspection covering registrable domain boundaries, obfuscated IPs, Punycode homographs, and optional reputation checks.',
    href: '/scan/url',
    ctaLabel: 'Inspect a URL',
    status: 'operational',
    span: 'tall',
    highlights: [
      'Interactive URL anatomy breakdown',
      'Deceptive subdomain & lookalike checks',
      'UTS #39 Unicode / Punycode inspection',
      'Consent-gated reputation lookup',
    ],
    visualType: 'url',
  },
  {
    id: 'digital-arrest',
    title: 'Digital Arrest Protection',
    subtitle:
      'Detects fake police, CBI, TRAI, or customs impersonation, coercive video-call isolation demands, and escrow payment pressure.',
    href: '/scan/digital-arrest',
    ctaLabel: 'Check Digital Arrest Risk',
    status: 'operational',
    span: 'standard',
    highlights: [
      'Authority impersonation indicators',
      'Financial & secrecy coercion detection',
      'Claimed agency & case ID extraction',
      'Immediate 1930 emergency guidance',
    ],
    visualType: 'digital-arrest',
  },
  {
    id: 'application-risk',
    title: 'Application Security Inspector',
    subtitle:
      'Inspects local APK static metadata (AndroidManifest.xml, permissions, components, certificate metadata, SHA-256), installation links, and optional hash reputation without executing binaries.',
    href: '/scan/application',
    ctaLabel: 'Open App Security Inspector',
    status: 'operational',
    span: 'standard',
    highlights: [
      'Browser-local APK static & AXML inspection',
      'Android permission intelligence & combos',
      'Certificate metadata & local SHA-256 digest',
      'Optional consented hash-only VirusTotal lookup',
    ],
    visualType: 'application',
  },
  {
    id: 'email-security',
    title: 'Email Security',
    subtitle:
      'Parses RFC 5322 email headers safely to surface sender/Reply-To mismatches, reported SPF/DKIM/DMARC statuses, and risky attachment metadata.',
    href: '/scan/email',
    ctaLabel: 'Open Email Scanner',
    status: 'operational',
    span: 'standard',
    highlights: [
      'Sender display-name vs. domain inspection',
      'Reply-To / Return-Path divergence checks',
      'Reported SPF/DKIM/DMARC provenance note',
      'Attachment extension & MIME mismatch cues',
    ],
    visualType: 'email',
  },
  {
    id: 'sms-messaging',
    title: 'SMS & Messaging Security',
    subtitle:
      'Purpose-built scanners for Indian-context smishing (KYC, electricity, FASTag, courier) and WhatsApp task, investment, or family-emergency scams.',
    href: '/scan/sms',
    ctaLabel: 'Open SMS & WhatsApp Scanners',
    status: 'operational',
    span: 'standard',
    highlights: [
      'SMS sender ID & utility-cut threat cues',
      'WhatsApp task & VIP investment lures',
      'UPI / crypto handle coercion detection',
      'Social engineering dimension breakdown',
    ],
    visualType: 'messaging',
  },
  {
    id: 'threat-intelligence',
    title: 'Threat Intelligence',
    subtitle:
      'Transparently reports local rules status alongside optional, consent-gated Google Safe Browsing v5 (hash-prefix) and abuse.ch URLhaus providers.',
    href: '/intelligence',
    ctaLabel: 'View Provider Status',
    status: 'configurable',
    span: 'standard',
    highlights: [
      'Local Rules Engine always active',
      'Optional external lookups disabled by default',
      'Clear non-commercial & fair-use disclosures',
      'Explicit coverage & limitation reporting',
    ],
    visualType: 'intelligence',
  },
  {
    id: 'explainable-risk',
    title: 'Explainable Risk Assessment',
    subtitle:
      'Combines deduplicated evidence into a 0–100 indicator index, 6-axis threat radar, plain-English explanations, and prioritized safety actions.',
    href: '/scan',
    ctaLabel: 'Explore Explainable Reports',
    status: 'operational',
    span: 'standard',
    highlights: [
      'Deduplicated signal-group contributions',
      'Interactive 0–100 gauge & 6-axis radar',
      'Prioritized safety recommendations',
      'Sanitized JSON & PDF report exports',
    ],
    visualType: 'explainable',
  },
];

export const THREAT_CATEGORY_TABS: readonly ThreatCategoryTab[] = [
  {
    id: 'phishing',
    label: 'Phishing',
    scannerHref: '/scan/phishing',
    scannerLabel: 'Launch Phishing Scanner',
    meaning:
      'Deceptive emails, messages, or fake login pages crafted to trick recipients into revealing OTPs, passwords, PINs, or banking credentials.',
    whyItMatters:
      'A single leaked OTP or credential can allow unauthorized account access, SIM/UPI fraud, or identity compromise within minutes.',
    warningSigns: [
      'Claims your bank account, KYC, or card will be blocked within hours.',
      'Links to domains that look similar to a trusted brand but use extra hyphens or unusual TLDs.',
      'Requests to enter or read back an OTP, password, CVV, or UPI PIN.',
    ],
    capabilities: [
      'Detects credential solicitation, account-suspension threats, and brand impersonation cues.',
      'Distinguishes protective warnings ("Never share your OTP") from active phishing attempts.',
      'Inspects email Reply-To mismatches and reported SPF/DKIM/DMARC headers when provided.',
    ],
    protectiveActions: [
      'Never open login links from unexpected alerts; type the official address manually.',
      'Verify account notices directly inside your bank’s official mobile app.',
      'Enable hardware or authenticator-based two-factor authentication where supported.',
    ],
    vectorProfile: {
      phishing: 92,
      urlDeception: 78,
      authorityCoercion: 25,
      maliciousApp: 15,
      socialEngineering: 80,
    },
  },
  {
    id: 'digital-arrest',
    label: 'Digital Arrest',
    scannerHref: '/scan/digital-arrest',
    scannerLabel: 'Launch Digital Arrest Scanner',
    meaning:
      'Fraudulent coercion schemes where scammers pose as police, CBI, TRAI, customs, or narcotics officials and claim the victim faces an immediate arrest warrant unless they stay on a video call and transfer money.',
    whyItMatters:
      'Attackers combine fear of legal trouble, isolation from family, and fabricated "verification deposits" to pressure victims—especially seniors and students—into high-value transfers.',
    warningSigns: [
      'Claims your Aadhaar, SIM card, or a courier parcel is linked to money laundering or contraband.',
      'Orders you to stay on Skype/WhatsApp video surveillance and tell no one ("keep this confidential").',
      'Demands funds be sent to a "court escrow" or "RBI verification account" to clear charges.',
    ],
    capabilities: [
      'Detects authority impersonation, arrest threats, coercive isolation, and secrecy pressure.',
      'Extracts claimed agency names, case numbers, phone numbers, and UPI handles for evidence review.',
      'Supports English, Hindi, and Hinglish coercion phrases common in reported cases.',
    ],
    protectiveActions: [
      'Disconnect the call immediately—no Indian law-enforcement agency conducts "digital arrests."',
      'Never transfer money to prove innocence or install remote screen-sharing tools.',
      'Contact a trusted family member and dial 1930 or report at cybercrime.gov.in if targeted.',
    ],
    vectorProfile: {
      phishing: 35,
      urlDeception: 20,
      authorityCoercion: 96,
      maliciousApp: 25,
      socialEngineering: 94,
    },
  },
  {
    id: 'malicious-apps',
    label: 'Malicious Applications',
    scannerHref: '/scan/application',
    scannerLabel: 'Launch Application Risk Checker',
    meaning:
      'Distribution of unverified APK installers or remote-access applications designed to capture SMS OTPs, overlay fake banking screens, or take control of a mobile device.',
    whyItMatters:
      'Granting Accessibility Service or SMS permissions to a sideloaded app can bypass two-factor SMS verification without the user noticing.',
    warningSigns: [
      'Direct `.apk` download links shared over WhatsApp, Telegram, or SMS.',
      'Instructions to disable Play Protect or enable "Install unknown apps."',
      'Requests to install AnyDesk, TeamViewer, or QuickSupport for KYC, refunds, or courier delivery.',
    ],
    capabilities: [
      'Inspects locally selected APK archives in a Web Worker for AndroidManifest.xml metadata, declared permissions, components, and static certificate metadata.',
      'Computes deterministic SHA-256 file fingerprints locally and supports optional, consent-gated VirusTotal hash-only lookups without uploading APK binaries.',
      'Flags sideloading URLs, third-party APK mirrors, permission combinations, and remote-access lures (static inspection only—never executes APKs).',
    ],
    protectiveActions: [
      'Install banking, government, and utility apps exclusively from official Google Play / Apple App Store listings.',
      'Revoke "Install unknown apps" and Accessibility permissions for unfamiliar apps.',
      'Disconnect Wi-Fi/mobile data and seek device cleanup support if a suspicious APK was already installed.',
    ],
    vectorProfile: {
      phishing: 40,
      urlDeception: 65,
      authorityCoercion: 20,
      maliciousApp: 95,
      socialEngineering: 70,
    },
  },
  {
    id: 'deceptive-urls',
    label: 'Deceptive URLs',
    scannerHref: '/scan/url',
    scannerLabel: 'Launch URL Security Scanner',
    meaning:
      'Web links engineered to disguise their true destination through typosquatting, misleading subdomains, IP-literal hosts, Unicode lookalike characters, or URL shorteners.',
    whyItMatters:
      'Users often read the leftmost brand word in a link (`bank-verify.example-host.xyz`) rather than the true registrable domain right before the first slash.',
    warningSigns: [
      'Misspelled brand names (e.g., `paypa1`, `sb1-kyc`) or trusted names placed in a subdomain.',
      'Raw IP addresses, `@` embedded credential tricks, or Punycode (`xn--`) domains.',
      'Unfamiliar shortened links paired with urgent payment or login prompts.',
    ],
    capabilities: [
      'Parses protocol, subdomain, registrable domain (`tldts`), port, path, and redacted query parameters.',
      'Inspects canonical IPv4/IPv6 obfuscations (decimal, hex, octal) and mixed-script Unicode homographs.',
      'Defangs links (`hxxps://`) and never visits or fetches the submitted destination.',
    ],
    protectiveActions: [
      'Inspect the highlighted registrable domain inside URL Anatomy before trusting a link.',
      'Avoid entering credentials on pages reached through shortened or unverified links.',
      'Use optional consent-gated reputation checks when assessing public HTTP/HTTPS links.',
    ],
    vectorProfile: {
      phishing: 74,
      urlDeception: 96,
      authorityCoercion: 15,
      maliciousApp: 38,
      socialEngineering: 55,
    },
  },
  {
    id: 'financial-fraud',
    label: 'Financial Fraud',
    scannerHref: '/scan',
    scannerLabel: 'Scan Payment Request',
    meaning:
      'Scams designed to extract direct payments through fake cashback/refund QR codes, part-time task prepayments, invoice diversion, or bogus customs clearance fees.',
    whyItMatters:
      'Instant UPI, bank transfers, and cryptocurrency transactions are typically difficult or impossible to reverse once authorized.',
    warningSigns: [
      'Being asked to enter a UPI PIN or scan a QR code in order to "receive" a refund or prize.',
      'Work-from-home task offers requiring small "registration" or "upgrade" deposits.',
      'Sudden emails claiming a vendor or payroll bank account changed at the last minute.',
    ],
    capabilities: [
      'Detects financial-handle coercion, crypto wallet demands, refund lures, and invoice redirection.',
      'Extracts masked UPI handles, IFSC/bank identifiers, and crypto address indicators.',
      'Surfaces clear reminders that receiving money never requires entering a UPI PIN.',
    ],
    protectiveActions: [
      'Never enter your PIN or authorize a collect request to receive money.',
      'Confirm any invoice or bank-detail change using a previously known phone number.',
      'Report unauthorized transactions immediately to your bank and dial 1930 (India) within the golden hour.',
    ],
    vectorProfile: {
      phishing: 60,
      urlDeception: 52,
      authorityCoercion: 45,
      maliciousApp: 20,
      socialEngineering: 88,
    },
  },
  {
    id: 'social-engineering',
    label: 'Social Engineering',
    scannerHref: '/scan/phishing',
    scannerLabel: 'Inspect Manipulation Cues',
    meaning:
      'Psychological manipulation tactics—fear, false urgency, secrecy, authority, or greed—used to bypass critical thinking and rush the victim into acting.',
    whyItMatters:
      'Technical controls cannot protect a user who is pressured into willingly handing over an OTP, installing remote access, or approving a transfer.',
    warningSigns: [
      'Countdown threats ("within 30 minutes", "tonight at 9:30 PM") designed to stop verification.',
      'Requests to keep the conversation secret from family, colleagues, or bank staff.',
      'Unrealistic investment or job guarantees paired with social proof in closed chat groups.',
    ],
    capabilities: [
      'Maps matched indicators across manipulation dimensions: urgency, fear, authority, secrecy, and financial pressure.',
      'Provides plain-English explanations of why each phrase is designed to trigger panic or compliance.',
      'Links every detected manipulation pattern to concrete verification habits.',
    ],
    protectiveActions: [
      'Take a deliberate 5-minute pause whenever a message demands secrecy or immediate action.',
      'Talk to a trusted colleague, friend, or family member before complying.',
      'Verify any claimed emergency via a separate, known phone number.',
    ],
    vectorProfile: {
      phishing: 65,
      urlDeception: 40,
      authorityCoercion: 72,
      maliciousApp: 30,
      socialEngineering: 95,
    },
  },
];
