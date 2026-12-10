import type { FaqCategory, FaqItem } from '@/features/landing/types';

export const FAQ_CATEGORIES: readonly FaqCategory[] = [
  'All',
  'General',
  'Threat Detection',
  'Privacy',
  'Account and Access',
  'Emergency Assistance',
];

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: 'what-is-cybersentinel',
    category: 'General',
    question: 'What is CyberSentinel?',
    answer:
      'CyberSentinel is a cybersecurity awareness and threat assessment platform that helps users identify potential warning signs in suspicious messages, URLs, email headers, and application-related information.',
    relatedHref: '/dashboard',
    relatedLabel: 'Explore Operations Center',
  },
  {
    id: 'how-does-it-work',
    category: 'General',
    question: 'How does CyberSentinel work?',
    answer:
      'It examines submitted content using deterministic detection rules, contextual analysis, URL structural parsing, and email header inspection. Optional consent-gated reputation services may provide additional lookup context, and all matched indicators are combined into a deduplicated 0–100 explainable assessment.',
    relatedHref: '/scan',
    relatedLabel: 'Open Unified Scanner',
  },
  {
    id: 'is-it-free',
    category: 'General',
    question: 'Is CyberSentinel free to use?',
    answer:
      'Yes. CyberSentinel is an independent Computer-Based Project (CBP), and its core scanners, awareness guides, and dashboard are accessible without paid subscriptions or pricing tiers.',
  },
  {
    id: 'need-account',
    category: 'Account and Access',
    question: 'Do I need an account?',
    answer:
      'No. Basic supported scanning across all threat categories is available to guests without creating an account. An account is only required for persistent synced scan history (/history), profile management (/profile), and account settings (/settings).',
    relatedHref: '/scan',
    relatedLabel: 'Start Guest Scan',
  },
  {
    id: 'google-oauth',
    category: 'Account and Access',
    question: 'Can I sign in with Google?',
    answer:
      'Yes, when Supabase Google OAuth is configured in the deployment environment, users can sign in or register using Google OAuth PKCE alongside email/password and GitHub OAuth options.',
    relatedHref: '/login',
    relatedLabel: 'Go to Sign In',
  },
  {
    id: 'guarantee-safe',
    category: 'Threat Detection',
    question: 'Can CyberSentinel guarantee that a link is safe?',
    answer:
      'No. A low detected risk score or absence of a threat listing does not guarantee that a link or message is safe. Heuristic rules and blocklists cannot cover every newly registered domain or novel social-engineering tactic.',
    relatedHref: '/scan/url',
    relatedLabel: 'View URL Scanner Limitations',
  },
  {
    id: 'risk-score-meaning',
    category: 'Threat Detection',
    question: 'What does the risk score mean?',
    answer:
      'The 0–100 risk score represents the strength of detected warning indicators using CyberSentinel’s documented scoring weights and deduplication rules (Low 0–19, Caution 20–39, Suspicious 40–59, High 60–79, Critical 80–100). It is an indicator index, not a statistical probability of fraud.',
  },
  {
    id: 'detect-digital-arrest',
    category: 'Threat Detection',
    question: 'Does CyberSentinel detect digital arrest scams?',
    answer:
      'Yes. The Digital Arrest detector flags authority impersonation (e.g., fake police, CBI, TRAI, customs claims), arrest threats, coercive video-call isolation, secrecy pressure, and escrow/UPI transfer demands across English, Hindi, and Hinglish patterns.',
    relatedHref: '/scan/digital-arrest',
    relatedLabel: 'Open Digital Arrest Scanner',
  },
  {
    id: 'detect-malicious-apk',
    category: 'Threat Detection',
    question: 'Can CyberSentinel detect malicious APK files?',
    answer:
      'CyberSentinel inspects locally selected APK files inside your browser (using a Web Worker) to examine AndroidManifest.xml metadata, requested Android permission combinations, declared components, static signing certificate metadata, and local SHA-256 fingerprints—plus optional consent-gated hash-only reputation lookups when configured. It performs static inspection only and never installs, executes, or sandboxes APK binaries.',
    relatedHref: '/scan/application',
    relatedLabel: 'Open Application Risk Checker',
  },
  {
    id: 'open-suspicious-links',
    category: 'Privacy',
    question: 'Does CyberSentinel open suspicious links?',
    answer:
      'No. Submitted URLs are inspected strictly as data using structural parsing and Unicode analysis. They are automatically defanged (hxxps://) as non-clickable text and are never visited, crawled, or rendered by the platform.',
  },
  {
    id: 'messages-stored',
    category: 'Privacy',
    question: 'Are my messages stored?',
    answer:
      'Guest scans run locally and remain strictly in volatile browser memory (Zustand), resetting automatically on page refresh. Raw submissions are not logged in server scan endpoints. Signed-in users can optionally sync redacted scan summaries to their private RLS-protected history and delete them or their entire account at any time.',
    relatedHref: '/privacy',
    relatedLabel: 'Read Privacy Policy',
  },
  {
    id: 'external-services',
    category: 'Privacy',
    question: 'Does CyberSentinel use external services?',
    answer:
      'External reputation lookups (such as Google Safe Browsing v5 4-byte hash prefixes and abuse.ch URLhaus) are disabled by default and run only with explicit per-lookup consent on public HTTP/HTTPS URLs. Optional Supabase services handle authentication and user-owned history for signed-in accounts.',
    relatedHref: '/intelligence',
    relatedLabel: 'View Provider Status',
  },
  {
    id: 'artificial-intelligence',
    category: 'Threat Detection',
    question: 'Does CyberSentinel use artificial intelligence?',
    answer:
      'The core threat detection and risk scoring pipeline is built on deterministic pure-TypeScript rules, contextual heuristics, and structural URL/email inspection—not black-box machine learning. Separately, the optional Cybersecurity Assistant (/assistant) supports consent-gated external AI providers (if configured) with automatic fallback to deterministic local guidance.',
    relatedHref: '/assistant',
    relatedLabel: 'Open Security Assistant',
  },
  {
    id: 'recover-money',
    category: 'Emergency Assistance',
    question: 'Can CyberSentinel recover money lost in a scam?',
    answer:
      'No. CyberSentinel provides threat awareness, indicator analysis, and reporting guidance only—it cannot freeze bank accounts or recover lost funds. Contact your bank immediately and report via official channels such as Helpline 1930 in India.',
    relatedHref: '/emergency',
    relatedLabel: 'View Emergency Steps',
  },
  {
    id: 'suspected-digital-arrest',
    category: 'Emergency Assistance',
    question: 'What should I do if I suspect a digital arrest scam?',
    answer:
      'Disconnect the call or video session immediately, do not transfer money or install screen-sharing apps, inform a trusted family member, preserve screenshots/numbers, and call India Cybercrime Helpline 1930 or report at cybercrime.gov.in.',
    relatedHref: '/emergency',
    relatedLabel: 'Open Emergency Help',
  },
  {
    id: 'mobile-phone-support',
    category: 'General',
    question: 'Can I use CyberSentinel on my phone?',
    answer:
      'Yes. CyberSentinel is built with a responsive layout across desktop, tablet, and mobile viewports (tested down to 360px), providing mobile navigation, accessible touch controls, and a static 2D globe fallback if WebGL is unavailable.',
  },
  {
    id: 'false-positives',
    category: 'Threat Detection',
    question: 'Can a legitimate message be flagged?',
    answer:
      'Yes. Heuristic assessments can produce false positives (for example, urgent legitimate reminders that resemble scam phrasing) as well as false negatives. Although protective-language guards reduce false alerts, always verify independently.',
  },
  {
    id: 'government-website',
    category: 'General',
    question: 'Is CyberSentinel a government website?',
    answer:
      'No. CyberSentinel is an independent academic Computer-Based Project (CBP), not an official government agency or law-enforcement reporting portal.',
  },
  {
    id: 'who-developed',
    category: 'General',
    question: 'Who developed CyberSentinel?',
    answer:
      'CyberSentinel was developed as a Computer-Based Project (CBP) focused on applying modern web engineering, explainable heuristic rules, and privacy-first security architecture to public online fraud awareness.',
  },
  {
    id: 'report-problem',
    category: 'Account and Access',
    question: 'How can I report a problem with CyberSentinel?',
    answer:
      'You can report bugs, false positives, security issues, or accessibility feedback through the validated Contact page or by emailing the security desk listed on the contact and legal pages.',
    relatedHref: '/contact',
    relatedLabel: 'Open Contact Desk',
  },
  {
    id: 'screenshot-analysis',
    category: 'Threat Detection',
    question: 'Can CyberSentinel analyse screenshots?',
    answer:
      'Yes. The Visual Threat Scanner (/scan/image) reads text from locally selected screenshots using browser-local OCR (Tesseract.js), then runs the extracted text through the same centralized detection and scoring engine used for pasted messages. You can review and correct the extracted text, and matched evidence is highlighted on the image where OCR regions map reliably.',
    relatedHref: '/scan/image',
    relatedLabel: 'Open Screenshot Scanner',
  },
  {
    id: 'images-uploaded',
    category: 'Privacy',
    question: 'Are selected images uploaded to a server?',
    answer:
      'No. Screenshot OCR and QR decoding run entirely in your browser. Selected images, extracted text, and camera frames are held only in transient memory, are never transmitted to CyberSentinel servers or third-party APIs, and are released when you clear the assessment. Sanitized report exports exclude raw images and unredacted OCR text by default.',
    relatedHref: '/scan/image',
    relatedLabel: 'See Local-Only Processing',
  },
  {
    id: 'qr-scanning',
    category: 'Threat Detection',
    question: 'Can CyberSentinel scan QR codes?',
    answer:
      'Yes. The QR Security Inspector (/scan/qr) decodes QR codes from locally selected images, pasted images, live camera frames (only after you explicitly start the camera), or manually entered decoded content. Website payloads are checked with the existing structural URL analyzer; payment, Wi-Fi, contact, and deep-link payloads are classified and shown inertly.',
    relatedHref: '/scan/qr',
    relatedLabel: 'Open QR Security Inspector',
  },
  {
    id: 'qr-auto-open',
    category: 'Privacy',
    question: 'Does QR scanning automatically open websites?',
    answer:
      'Never. Decoded payloads are treated as untrusted inert data: CyberSentinel does not open websites, launch apps, initiate payments, send messages, dial numbers, or join Wi-Fi networks from QR content. URLs are shown defanged (hxxps://) and only copied on your explicit action. Dangerous schemes (javascript:, data:, intent:) are flagged.',
  },
  {
    id: 'upi-qr-inspection',
    category: 'Threat Detection',
    question: 'Can CyberSentinel inspect UPI payment QR codes?',
    answer:
      'Yes — defensively. Payment QR payloads are parsed inertly to show the payee address, name, and amount encoded in the code, always labelled as unverified payload data (CyberSentinel cannot verify UPI ownership and never initiates payments or asks for PINs). It also warns about the classic refund scam pattern: you never need to scan a QR code or enter a UPI PIN to receive money.',
    relatedHref: '/scan/qr',
    relatedLabel: 'Inspect a Payment QR Safely',
  },
  {
    id: 'ocr-languages',
    category: 'Threat Detection',
    question: 'Which OCR languages are supported?',
    answer:
      'OCR reads English, Hindi (Devanagari), and Kannada, loaded on demand. Threat-text analysis coverage differs: full for English, partial Hindi/Hinglish patterns, and not yet semantic for Kannada (full multilingual detection arrives in Phase 12). The scanner labels this difference clearly so Kannada screenshots are still reviewed by you in the original language.',
    relatedHref: '/scan/image',
    relatedLabel: 'Try Screenshot OCR',
  },
  {
    id: 'ocr-unreadable',
    category: 'Threat Detection',
    question: 'What happens if text cannot be recognized?',
    answer:
      'CyberSentinel reports an inconclusive result — it never assigns a low risk score just because OCR failed. You can improve the image with manual brightness/contrast/rotation controls, choose the correct OCR language, select a clearer screenshot, or type/correct the text manually and re-run analysis.',
    relatedHref: '/scan/image',
    relatedLabel: 'See Recognition Guidance',
  },
];
