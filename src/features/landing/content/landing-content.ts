import type {
  EngineLayerNode,
  LandingNavItem,
  MethodologyStage,
  PipelineStage,
  PrivacyArchitectureNode,
  ProblemIndicatorExample,
  ProjectObjective,
  RiskBandExplainer,
  ThreatStripItem,
  UsageStep,
} from '@/features/landing/types';
import { RISK_LEVEL_THRESHOLDS } from '@/core/scoring/risk-levels';

export const LANDING_NAV_ITEMS: readonly LandingNavItem[] = [
  { id: 'home', label: 'Home', href: '#hero', sectionId: 'hero' },
  { id: 'features', label: 'Features', href: '#features', sectionId: 'features' },
  { id: 'how-it-works', label: 'How It Works', href: '#how-it-works', sectionId: 'how-it-works' },
  { id: 'threat-detection', label: 'Threat Detection', href: '#threat-categories', sectionId: 'threat-categories' },
  { id: 'technology', label: 'Technology', href: '#technology-stack', sectionId: 'technology-stack' },
  { id: 'awareness', label: 'Awareness', href: '#awareness', sectionId: 'awareness' },
  { id: 'faq', label: 'FAQ', href: '#faq', sectionId: 'faq' },
];

export const THREAT_OVERVIEW_STRIP: readonly ThreatStripItem[] = [
  {
    id: 'phishing',
    title: 'Phishing',
    shortDesc: 'Credential lures, spoofed alerts, and account suspension claims.',
    href: '/scan/phishing',
    category: 'phishing',
  },
  {
    id: 'deceptive-urls',
    title: 'Deceptive URLs',
    shortDesc: 'Lookalike domains, Punycode homographs, and hidden redirects.',
    href: '/scan/url',
    category: 'deceptive-url',
  },
  {
    id: 'digital-arrest',
    title: 'Digital Arrest',
    shortDesc: 'Authority impersonation, fake warrants, and video-call coercion.',
    href: '/scan/digital-arrest',
    category: 'digital-arrest',
  },
  {
    id: 'malicious-apps',
    title: 'Malicious Application Risks',
    shortDesc: 'Unsolicited APK sideloading and high-risk permission requests.',
    href: '/scan/application',
    category: 'malicious-application',
  },
  {
    id: 'financial-fraud',
    title: 'Financial Fraud',
    shortDesc: 'Escrow deposits, QR refund traps, and payment handle coercion.',
    href: '/scan',
    category: 'financial-fraud',
  },
  {
    id: 'social-engineering',
    title: 'Social Engineering',
    shortDesc: 'Artificial deadlines, secrecy pressure, and panic triggers.',
    href: '/scan/phishing',
    category: 'social-engineering',
  },
  {
    id: 'email-threats',
    title: 'Email Threats',
    shortDesc: 'Reply-To divergence, SPF/DKIM/DMARC header notes, and attachments.',
    href: '/scan/email',
    category: 'email',
  },
  {
    id: 'sms-scams',
    title: 'SMS Scams',
    shortDesc: 'KYC alerts, utility disconnection threats, and fake courier fees.',
    href: '/scan/sms',
    category: 'sms',
  },
];

export const PROBLEM_LANDSCAPE_POINTS: readonly string[] = [
  'Fraudulent messages designed to mimic official bank, courier, or utility notices.',
  'Deceptive website links using lookalike spellings, Punycode characters, or URL shorteners.',
  'Government and law-enforcement impersonation claiming fake warrants or "digital arrest."',
  'Pressure-based financial demands requiring immediate UPI, bank, or crypto transfers.',
  'Unsolicited APK installation links sent via chat instead of official app stores.',
  'Direct or disguised requests for OTPs, PINs, passwords, or remote screen sharing.',
  'Difficulty separating genuine security reminders from manipulative scam scripts.',
  'Limited access to plain-language, explainable security guidance for everyday citizens.',
];

export const PROBLEM_COMPARISON_EXAMPLES: readonly ProblemIndicatorExample[] = [
  {
    id: 'cmp-kyc',
    channel: 'SMS / Banking Notice',
    ordinaryCue: 'Official reminder advising you to update KYC inside the verified bank app or branch.',
    suspiciousCue: 'Urgent 2-hour disconnection warning linking to a lookalike `.xyz` domain asking for OTP.',
    whyItMatters: 'Artificial deadlines combined with off-brand URLs and OTP requests signal credential harvesting.',
  },
  {
    id: 'cmp-authority',
    channel: 'Voice / Video Call & Chat',
    ordinaryCue: 'Written official notice served through verifiable statutory channels without secret transfers.',
    suspiciousCue: 'Caller claims CBI/TRAI/Customs case, demands secrecy, and insists on a "verification deposit."',
    whyItMatters: 'No legitimate authority conducts arrests over video calls or demands escrow transfers.',
  },
  {
    id: 'cmp-app',
    channel: 'Messaging / Support',
    ordinaryCue: 'Support directed through official Play Store / App Store listings without screen control.',
    suspiciousCue: 'Pushes a direct `.apk` download link and asks to enable Accessibility or remote-access tools.',
    whyItMatters: 'Sideloaded APKs and remote-access apps can intercept SMS OTPs and banking sessions.',
  },
];

export const PROJECT_OBJECTIVES: readonly ProjectObjective[] = [
  {
    id: 'detect',
    number: '01',
    title: 'Detect',
    summary: 'Identify suspicious patterns and potential warning indicators in submitted content.',
    detail:
      'Runs deterministic text rules, URL structural parsing, and email metadata inspection locally across 40+ weighted signal groups without automatically visiting links.',
    href: '/scan',
    ctaLabel: 'Open Unified Scanner',
  },
  {
    id: 'understand',
    number: '02',
    title: 'Understand',
    summary: 'Explain why particular messages, URLs, or application-related information may be risky.',
    detail:
      'Breaks down each matched indicator, highlights redacted evidence safely in plain text, and explains context modifiers such as protective advice detection.',
    href: '/scan/url',
    ctaLabel: 'Inspect URL Anatomy',
  },
  {
    id: 'protect',
    number: '03',
    title: 'Protect',
    summary: 'Provide practical recommendations and direct users toward appropriate official resources.',
    detail:
      'Generates prioritized safety actions based on detected categories and surfaces verified helpline and reporting paths such as India 1930 and cybercrime.gov.in.',
    href: '/emergency',
    ctaLabel: 'View Safety & Emergency Guide',
  },
];

export const PIPELINE_STAGES: readonly PipelineStage[] = [
  {
    id: 'submission',
    stepNumber: '01',
    title: 'User Submission',
    groupLabel: 'Submit',
    summary: 'Paste suspicious text, email headers, messaging alerts, or a website URL.',
    technicalDetail: 'Input enters transient client state or POST /api/scan with zero persistent raw payload logging.',
    modulePath: 'src/components/scanner/ThreatScannerBar.tsx',
  },
  {
    id: 'validation',
    stepNumber: '02',
    title: 'Input Validation',
    groupLabel: 'Submit',
    summary: 'Enforce length boundaries, control-character hygiene, and schema constraints.',
    technicalDetail: 'Zod schemas and processing limits reject malformed, empty, or oversized inputs cleanly.',
    modulePath: 'src/core/security/input-validation.ts',
  },
  {
    id: 'classification',
    stepNumber: '03',
    title: 'Content Classification',
    groupLabel: 'Understand',
    summary: 'Identify whether the input is a URL, email, SMS, chat message, or APK prompt.',
    technicalDetail: 'Normalizes Unicode text with offset maps and checks protective or educational context.',
    modulePath: 'src/core/detection/classifier.ts',
  },
  {
    id: 'detection',
    stepNumber: '04',
    title: 'Threat Detection',
    groupLabel: 'Analyse',
    summary: 'Evaluate phishing, digital arrest, smishing, app-risk, and social engineering rules.',
    technicalDetail: 'Specialized pure-TypeScript detectors match structured rules and extract financial/coercion IoCs.',
    modulePath: 'src/core/detection/engine.ts',
  },
  {
    id: 'url-context',
    stepNumber: '05',
    title: 'URL & Contextual Analysis',
    groupLabel: 'Analyse',
    summary: 'Inspect domain authority, IP representations, Punycode homographs, and email headers.',
    technicalDetail: 'Uses WHATWG URL + tldts parsing, UTS #39 homograph heuristics, and safe non-clickable defanging.',
    modulePath: 'src/core/url/structural-analyzer.ts',
  },
  {
    id: 'reputation',
    stepNumber: '06',
    title: 'Optional Reputation Intelligence',
    groupLabel: 'Analyse',
    summary: 'Run external reputation checks only when explicitly consented by the user.',
    technicalDetail: 'POST /api/reputation enforces SSRF/private-IP blocking, sensitive query filtering, and HMAC caching.',
    modulePath: 'src/services/intelligence/reputation-aggregator.ts',
  },
  {
    id: 'aggregation',
    stepNumber: '07',
    title: 'Evidence Aggregation',
    groupLabel: 'Assess',
    summary: 'Group findings by signal family and cap duplicate triggers.',
    technicalDetail: 'Deduplication prevents repeated keywords from artificially inflating the final indicator score.',
    modulePath: 'src/core/scoring/deduplication.ts',
  },
  {
    id: 'scoring',
    stepNumber: '08',
    title: 'Risk Scoring',
    groupLabel: 'Assess',
    summary: 'Compute a bounded 0–100 indicator score and classify risk level.',
    technicalDetail: 'Applies centralized SIGNAL_WEIGHTS and contextual modifiers mapped to 5 risk bands.',
    modulePath: 'src/core/scoring/scoring-engine.ts',
  },
  {
    id: 'report',
    stepNumber: '09',
    title: 'Explainable Report',
    groupLabel: 'Explain',
    summary: 'Present risk gauge, vector radar, coverage status, and plain-English findings.',
    technicalDetail: 'Renders sanitized, redacted evidence snippets without dangerouslySetInnerHTML.',
    modulePath: 'src/features/scan-report/components/scan-report-view.tsx',
  },
  {
    id: 'recommendations',
    stepNumber: '10',
    title: 'Safety Recommendations',
    groupLabel: 'Act',
    summary: 'Provide prioritized protective steps and official reporting options.',
    technicalDetail: 'Matches detected threat categories to immediate, high-priority, and recommended safety guidance.',
    modulePath: 'src/core/scoring/recommendations.ts',
  },
];

export const ENGINE_ARCHITECTURE_LAYERS: readonly EngineLayerNode[] = [
  {
    id: 'input-layer',
    layer: 'Layer 01 · Input & Classification',
    title: 'Input Validation & Content Classification',
    classification: 'Contextual Heuristics',
    summary:
      'Normalizes text, builds character offset maps, extracts URLs without fetching, and detects communication channel and protective-language context.',
    technicalNotes: [
      'Rejects oversized payloads and strips unsafe control characters.',
      'Detects protective advisories (e.g., "Never share your OTP") to reduce false positives.',
    ],
    sourceFiles: ['src/core/detection/normalizer.ts', 'src/core/detection/classifier.ts'],
  },
  {
    id: 'text-engine',
    layer: 'Layer 02A · Text Engine',
    title: 'Phishing, Digital Arrest, Smishing & Social Engineering Rules',
    classification: 'Deterministic Rules',
    summary:
      'Evaluates versioned rule sets across banking phishing, credential harvesting, authority impersonation, coercive isolation, and task/investment lures.',
    technicalNotes: [
      'Pure TypeScript pattern rules with required/exclusion context checks.',
      'Extracts masked UPI handles, IFSC/bank patterns, phone numbers, and claimed agencies.',
    ],
    sourceFiles: ['src/core/detection/rules/registry.ts', 'src/core/detection/detectors/digital-arrest.detector.ts'],
  },
  {
    id: 'url-engine',
    layer: 'Layer 02B · URL Engine',
    title: 'Structural Domain, IP, Punycode & Brand Inspection',
    classification: 'Deterministic Rules',
    summary:
      'Parses URLs via WHATWG + tldts, identifies decimal/hex/octal IP hosts, checks UTS #39 confusable scripts, and compares domains against trusted brand catalogs.',
    technicalNotes: [
      'Never visits, crawls, or resolves submitted suspicious URLs automatically.',
      'Masks sensitive query tokens (otp, token, password, aadhaar) as [REDACTED].',
    ],
    sourceFiles: ['src/core/detection/detectors/url.detector.ts', 'src/core/url/unicode-inspector.ts'],
  },
  {
    id: 'app-indicators',
    layer: 'Layer 02C · App & Email Metadata',
    title: 'APK Lure Indicators & Email Header Inspection',
    classification: 'Deterministic Rules',
    summary:
      'Inspects pasted APK sideloading instructions, risky Android permission combinations, remote-access lures, and RFC 5322 email sender/auth headers.',
    technicalNotes: [
      'Inspects metadata and reported SPF/DKIM/DMARC headers only; does not execute binaries or perform live DNS checks.',
      'Optional SHA-256 MalwareBazaar hash lookup available in deep-scan server path when configured.',
    ],
    sourceFiles: ['src/core/detection/detectors/application.detector.ts', 'src/core/email/authentication-analyzer.ts'],
  },
  {
    id: 'contextual-analysis',
    layer: 'Layer 03 · Context & Redaction',
    title: 'Contextual Negation, Quotation & Sensitive Data Guard',
    classification: 'Contextual Heuristics',
    summary:
      'Distinguishes reported speech, educational articles, and protective guidance from active coercive demands while redacting sensitive tokens.',
    technicalNotes: [
      'Checks negation and quotation boundaries around flagged terms.',
      'Classifies sensitive credential mentions into informational vs. coercive intent.',
    ],
    sourceFiles: ['src/core/detection/context/negation-handler.ts', 'src/core/security/redaction.ts'],
  },
  {
    id: 'threat-intel',
    layer: 'Layer 04 · Optional External Intelligence',
    title: 'Consent-Gated Reputation Providers (GSB v5 & URLhaus)',
    classification: 'Optional External Intel',
    summary:
      'Disabled by default. When enabled and explicitly approved per lookup, queries configured providers using SSRF-filtered, non-sensitive public HTTP/HTTPS URLs.',
    technicalNotes: [
      'Google Safe Browsing v5 sends 4-byte SHA-256 hash prefixes only.',
      'abuse.ch URLhaus receives sanitized public URLs with private/local IP exclusion.',
      'AI Security Assistant (/assistant) supports optional configured LLM guidance only with explicit consent, falling back to deterministic local rules.',
    ],
    sourceFiles: ['src/services/intelligence/provider-registry.ts', 'src/services/assistant/assistant.service.ts'],
  },
  {
    id: 'scoring-output',
    layer: 'Layer 05 · Aggregation & Explainability',
    title: 'Deduplicated Risk Scoring & Actionable Recommendations',
    classification: 'Scoring & Output',
    summary:
      'Caps repeated signal-group triggers, computes a 0–100 indicator score, builds 6-axis vector profiles, and attaches prioritized safety actions.',
    technicalNotes: [
      'Centralized thresholds in src/core/scoring/risk-levels.ts (0–19, 20–39, 40–59, 60–79, 80–100).',
      'Explains assessment coverage and explicit detection limitations on every report.',
    ],
    sourceFiles: ['src/core/scoring/scoring-engine.ts', 'src/core/scoring/recommendations.ts'],
  },
];

const NEXT_ACTION_BY_LEVEL: Record<string, string> = {
  low: 'Continue normal caution: verify unexpected requests independently, as low indicator scores do not guarantee safety.',
  caution: 'Pause before clicking or replying. Confirm the sender domain or organization through an official app or published phone number.',
  suspicious: 'Avoid clicking links, downloading attachments, or sharing personal data. Run dedicated URL or header inspection if needed.',
  high: 'Do not comply with instructions, transfer funds, or share OTPs/PINs. Verify through an independent trusted contact.',
  critical: 'Stop interaction immediately, disconnect any coercive call or screen-share, and consult Emergency Assistance (1930 / cybercrime.gov.in) if exposed.',
};

const LIMITATION_BY_LEVEL: Record<string, string> = {
  low: 'Absence of matched local rules does not prove a newly registered domain or novel social-engineering message is legitimate.',
  caution: 'Mild structural or wording cues can appear in legitimate marketing or automated notifications.',
  suspicious: 'Heuristic signal combinations indicate elevated warning signs rather than a confirmed legal determination.',
  high: 'Strong multi-indicator overlap may still require external verification for edge-case automated enterprise notices.',
  critical: 'Even at critical indicator levels, CyberSentinel reports heuristic findings and safety guidance—not an official law-enforcement verdict.',
};

export const RISK_BAND_EXPLAINERS: readonly RiskBandExplainer[] = RISK_LEVEL_THRESHOLDS.map(
  (entry) => ({
    level: entry.meta.level,
    label: entry.meta.label,
    rangeLabel: entry.meta.rangeLabel,
    sampleScore: Math.round((entry.min + entry.max) / 2),
    summary: entry.meta.summary,
    nextAction: NEXT_ACTION_BY_LEVEL[entry.meta.level] ?? '',
    limitationNote: LIMITATION_BY_LEVEL[entry.meta.level] ?? '',
  }),
);

export const USAGE_GUIDE_STEPS: readonly UsageStep[] = [
  {
    id: 'open',
    stepNumber: 'Step 01',
    title: 'Open CyberSentinel',
    summary: 'Access the platform from a desktop, laptop, tablet, or mobile browser.',
    detail:
      'Guest access lets you start scanning immediately without creating an account or installing browser extensions.',
    previewType: 'open',
    routeHref: '/dashboard',
    routeLabel: 'Open Operations Center',
  },
  {
    id: 'choose',
    stepNumber: 'Step 02',
    title: 'Choose a scanner',
    summary: 'Select a specialized workspace or use the Unified Scanner.',
    detail:
      'Pick dedicated views for Phishing, Email Headers, SMS, WhatsApp, URLs, Digital Arrest, or Application Risk, or let Unified mode auto-classify your input.',
    previewType: 'select',
    routeHref: '/scan',
    routeLabel: 'Open Unified Scanner',
  },
  {
    id: 'submit',
    stepNumber: 'Step 03',
    title: 'Submit suspicious content',
    summary: 'Paste the suspicious message, website URL, email headers, or app prompt.',
    detail:
      'Inputs are validated locally, URLs are defanged automatically, and sensitive tokens like OTPs or Aadhaar numbers are masked in previews.',
    previewType: 'submit',
    routeHref: '/scan/url',
    routeLabel: 'Try URL Scanner',
  },
  {
    id: 'review',
    stepNumber: 'Step 04',
    title: 'Review the analysis',
    summary: 'Examine the 0–100 risk score, detected warning signs, and assessment coverage.',
    detail:
      'Inspect highlighted evidence, 6-axis radar breakdowns, URL anatomy segments, and explicit detection limitations.',
    previewType: 'review',
    routeHref: '/analytics',
    routeLabel: 'View Session Analytics',
  },
  {
    id: 'act',
    stepNumber: 'Step 05',
    title: 'Take appropriate action',
    summary: 'Follow prioritized safety recommendations and verify claims independently.',
    detail:
      'Use official phone numbers, avoid sideloading APKs, or access immediate containment checklists and India Helpline 1930 resources.',
    previewType: 'act',
    routeHref: '/emergency',
    routeLabel: 'Open Emergency Help',
  },
  {
    id: 'manage',
    stepNumber: 'Step 06',
    title: 'Manage your assessments',
    summary: 'Signed-in users can review synced scan summaries and privacy preferences.',
    detail:
      'Authenticated accounts support Row-Level-Security-isolated history (/history), profile controls, and permanent account deletion (/settings/account).',
    previewType: 'manage',
    routeHref: '/history',
    routeLabel: 'Open Scan History',
  },
];

export const PRIVACY_ARCHITECTURE_NODES: readonly PrivacyArchitectureNode[] = [
  {
    id: 'user-device',
    title: 'User Device (Browser Session)',
    zone: 'device',
    summary: 'Primary detection, URL parsing, and session state execute locally in your browser.',
    controls: [
      'Pure-TypeScript rule matching and URL anatomy inspection run client-side by default.',
      'Active scan results live in volatile Zustand memory (session-scan.store.ts) and clear on refresh.',
      'Cookie consent (cs_cookie_consent) defaults to essential-only until you opt in.',
    ],
    dataBoundary: 'Raw submitted text stays in transient browser memory unless you explicitly trigger an optional server action.',
  },
  {
    id: 'redaction-guard',
    title: 'Sensitive Data Protection & Guards',
    zone: 'device',
    summary: 'Automatic masking and defanging prevent accidental exposure or link activation.',
    controls: [
      'URLs are rendered defanged (hxxps://) as non-clickable text—never auto-opened or crawled.',
      'Sensitive tokens (otp, password, token, aadhaar, pan, upi) are masked as [REDACTED].',
      'User text is rendered strictly as React text nodes without dangerouslySetInnerHTML.',
    ],
    dataBoundary: 'Telemetry and optional analytics never transmit message bodies, private URLs, OTPs, or credentials.',
  },
  {
    id: 'optional-reputation',
    title: 'Optional Reputation Providers (/api/reputation)',
    zone: 'server-optional',
    summary: 'External threat feeds run only after explicit per-lookup user consent.',
    controls: [
      'Blocks private, loopback, and internal IPs (SSRF protection) and URLs with sensitive query keys.',
      'Google Safe Browsing v5 transmits 4-byte SHA-256 hash prefixes; URLhaus receives sanitized public URLs.',
      'Server-side cache keys use keyed HMAC-SHA256 digests with short TTL expiration.',
    ],
    dataBoundary: 'Full email bodies and SMS messages are never sent to external reputation endpoints.',
  },
  {
    id: 'supabase-account',
    title: 'Supabase Account Services (Authenticated Only)',
    zone: 'supabase',
    summary: 'Optional sign-in provides user-isolated history and account lifecycle controls.',
    controls: [
      'Supports Email/Password and Google/GitHub OAuth PKCE via @supabase/ssr.',
      'PostgreSQL Row Level Security (RLS) isolates synced scan summaries per authenticated user ID.',
      'Supports one-click session clearing, GDPR JSON export, and permanent account deletion (/api/account/delete).',
    ],
    dataBoundary: 'Guests can run local scans without authentication; synced summaries apply redaction before storage.',
  },
];

export const METHODOLOGY_STAGES: readonly MethodologyStage[] = [
  {
    id: 'm1',
    phase: '01 · Discovery',
    title: 'Problem Identification & Threat Taxonomy',
    summary: 'Cataloged high-impact citizen-facing digital scams across phishing, deceptive links, digital arrest coercion, and malicious APK lures.',
    implementationNote: 'Defined canonical ThreatCategory and CommunicationThreatCategory taxonomies in src/core/detection/types.ts.',
  },
  {
    id: 'm2',
    phase: '02 · Rule Engineering',
    title: 'Deterministic Rules & Contextual Guards',
    summary: 'Authored modular rule groups paired with negation, quotation, and protective-language exclusions to reduce false alerts on educational text.',
    implementationNote: 'Versioned rule registry (2026.12.0-phase04) validated at startup for duplicate IDs.',
  },
  {
    id: 'm3',
    phase: '03 · Structural Analysis',
    title: 'URL Anatomy & Email Header Inspection',
    summary: 'Built pure-TypeScript parsers for registrable domains, obfuscated IP formats, Punycode/Unicode homographs, and RFC 5322 email headers.',
    implementationNote: 'Zero-fetch architecture guarantees submitted destinations are never contacted during inspection.',
  },
  {
    id: 'm4',
    phase: '04 · Scoring',
    title: 'Deduplicated Evidence & Explainable Scoring',
    summary: 'Grouped findings with per-category caps and contextual bonuses mapped to transparent 0–100 thresholds.',
    implementationNote: 'Scoring engine 4.0.0-phase04 outputs per-signal contributions and plain-English explanations.',
  },
  {
    id: 'm5',
    phase: '05 · Verification',
    title: 'Synthetic Evaluation & Security Regression Testing',
    summary: 'Benchmarked on isolated synthetic fixtures and audited across XSS, SSRF, open-redirect, CSRF, and RLS boundaries.',
    implementationNote: 'Continuous Vitest + Playwright verification suite prevents rule regressions and false-positive spikes.',
  },
];

export const SYNTHETIC_EVALUATION_METRICS = {
  evaluationDate: '2026-12-08',
  engineVersion: '4.0.0-phase04',
  rulesVersion: '2026.12.0-phase04',
  datasetSize: 24,
  threatSamples: 12,
  benignSamples: 12,
  precision: '1.0000',
  recall: '0.9167',
  f1Score: '0.9565',
  falsePositiveRate: '0.0000',
  falseNegativeRate: '0.0833',
  thresholdRule: 'riskScore >= 40 (Suspicious or higher)',
  datasetScopeNote:
    'Measured on a 24-sample synthetic Phase 04 development evaluation dataset using reserved .example domains and RFC 5737 test IPs. Does not represent real-world detection accuracy.',
} as const;
