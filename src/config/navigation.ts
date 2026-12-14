export type NavGroup = 'workspace' | 'scanners' | 'protection' | 'personal' | 'account';

export interface NavItem {
  id: string;
  label: string;
  href: string;
  description: string;
  iconName:
    | 'LayoutGrid'
    | 'ScanSearch'
    | 'MailWarning'
    | 'MailCheck'
    | 'Smartphone'
    | 'MessageSquareWarning'
    | 'Link2'
    | 'ShieldAlert'
    | 'AppWindow'
    | 'Globe'
    | 'BarChart3'
    | 'History'
    | 'BookOpenCheck'
    | 'Sparkles'
    | 'PhoneCall'
    | 'Scale'
    | 'Settings'
    | 'UserRound';
  group: NavGroup;
  requiresAuth?: boolean;
  shortcut?: string;
}

export const NAV_GROUP_LABELS: Record<NavGroup, string> = {
  workspace: 'Workspace',
  scanners: 'Threat Scanners',
  protection: 'Protection',
  personal: 'Personal Workspace',
  account: 'Account & Legal',
};

export const WORKSPACE_NAV_ITEMS: readonly NavItem[] = [
  // WORKSPACE
  {
    id: 'overview',
    label: 'Overview',
    href: '/dashboard',
    description: 'Cyber Security Operations Center with 3D globe, metrics, and compact scanner',
    iconName: 'LayoutGrid',
    group: 'workspace',
    shortcut: '1',
  },
  {
    id: 'unified-scanner',
    label: 'Unified Scanner',
    href: '/scan',
    description: 'Auto-classifying multi-category threat scanner with simple and advanced modes',
    iconName: 'ScanSearch',
    group: 'workspace',
    shortcut: '2',
  },
  {
    id: 'threat-intelligence',
    label: 'Threat Intelligence',
    href: '/intelligence',
    description: 'Provider configuration status, consented lookups, and signal caps',
    iconName: 'Globe',
    group: 'workspace',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    href: '/analytics',
    description: 'Session scan trends, severity breakdown, and threat distribution',
    iconName: 'BarChart3',
    group: 'workspace',
  },

  // THREAT SCANNERS
  {
    id: 'phishing-detection',
    label: 'Phishing Security',
    href: '/scan/phishing',
    description: 'Multi-channel credential lure, impersonation, and manipulation inspector',
    iconName: 'MailWarning',
    group: 'scanners',
  },
  {
    id: 'url-scanner',
    label: 'URL Security',
    href: '/scan/url',
    description: 'Zero-fetch URL anatomy, Punycode homograph, and brand similarity inspector',
    iconName: 'Link2',
    group: 'scanners',
  },
  {
    id: 'email-security',
    label: 'Email Security',
    href: '/scan/email',
    description: 'RFC 5322 headers, Reply-To mismatch, and reported SPF/DKIM/DMARC check',
    iconName: 'MailCheck',
    group: 'scanners',
  },
  {
    id: 'sms-fraud',
    label: 'SMS Fraud Detector',
    href: '/scan/sms',
    description: 'KYC, electricity, FASTag, delivery, and UPI smishing detection',
    iconName: 'Smartphone',
    group: 'scanners',
  },
  {
    id: 'whatsapp-security',
    label: 'WhatsApp & Messaging',
    href: '/scan/whatsapp',
    description: 'Task/job scams, VIP investment groups, and remote-support chat lures',
    iconName: 'MessageSquareWarning',
    group: 'scanners',
  },
  {
    id: 'digital-arrest',
    label: 'Digital Arrest',
    href: '/scan/digital-arrest',
    description: 'Authority impersonation, video isolation, and guided risk questionnaire',
    iconName: 'ShieldAlert',
    group: 'scanners',
  },
  {
    id: 'app-risk-checker',
    label: 'Application Security',
    href: '/scan/application',
    description: 'Local APK static & AXML inspection, permission combos, and SHA-256 checks',
    iconName: 'AppWindow',
    group: 'scanners',
  },

  // PROTECTION
  {
    id: 'ai-assistant',
    label: 'Security Assistant',
    href: '/assistant',
    description: 'Step-by-step triage with automatic secret redaction and local fallback',
    iconName: 'Sparkles',
    group: 'protection',
  },
  {
    id: 'awareness-centre',
    label: 'Awareness Centre',
    href: '/awareness',
    description: 'Structured defensive guides across 8 digital safety topics',
    iconName: 'BookOpenCheck',
    group: 'protection',
  },
  {
    id: 'emergency-help',
    label: 'Emergency Help',
    href: '/emergency',
    description: 'Immediate containment checklists and official 1930 / cybercrime.gov.in links',
    iconName: 'PhoneCall',
    group: 'protection',
  },

  // PERSONAL WORKSPACE
  {
    id: 'scan-history',
    label: 'Scan History',
    href: '/history',
    description: 'Session assessments and opt-in RLS-protected cloud scan summaries',
    iconName: 'History',
    group: 'personal',
  },

  // ACCOUNT & LEGAL
  {
    id: 'profile',
    label: 'Profile',
    href: '/profile',
    description: 'Authenticated identity summary and connected providers',
    iconName: 'UserRound',
    group: 'account',
    requiresAuth: true,
  },
  {
    id: 'legal-compliance',
    label: 'Legal & Privacy',
    href: '/legal',
    description: 'Privacy architecture, terms, cookie preferences, and compliance controls',
    iconName: 'Scale',
    group: 'account',
  },
  {
    id: 'settings',
    label: 'Settings',
    href: '/settings',
    description: 'Account, security, privacy, and workspace preferences',
    iconName: 'Settings',
    group: 'account',
  },
] as const;

export interface CommandPaletteItem {
  label: string;
  href: string;
  description: string;
  section: string;
  requiresAuth?: boolean;
}

export const COMMAND_PALETTE_ITEMS: readonly CommandPaletteItem[] = [
  ...WORKSPACE_NAV_ITEMS.map((item) => ({
    label: item.label,
    href: item.href,
    description: item.description,
    section: NAV_GROUP_LABELS[item.group],
    requiresAuth: item.requiresAuth,
  })),
  {
    label: 'Permission Intelligence Explorer',
    href: '/scan/application/permissions',
    description: 'Search Android Manifest permissions and security considerations',
    section: 'Threat Scanners',
  },
  {
    label: 'APK Metadata Comparison',
    href: '/scan/application/compare',
    description: 'Compare two APK manifests, permissions, and certificates locally',
    section: 'Threat Scanners',
  },
  {
    label: 'Contact & Project Support',
    href: '/contact',
    description: 'Report scam campaigns, false positives, or privacy inquiries',
    section: 'Account & Legal',
  },
  {
    label: 'Privacy Policy',
    href: '/privacy',
    description: 'How CyberSentinel processes data locally and protects user privacy',
    section: 'Account & Legal',
  },
];
