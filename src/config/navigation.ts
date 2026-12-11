export type NavGroup = 'core' | 'detection' | 'insights' | 'utility';

export interface NavItem {
  id: string;
  label: string;
  href: string;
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
    | 'ImageScan'
    | 'QrCode'
    | 'FolderOpen'
    | 'TrendingUp'
    | 'ShieldCheck';
  group: NavGroup;
  shortcut?: string;
}

export const WORKSPACE_NAV_ITEMS: readonly NavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    href: '/dashboard',
    iconName: 'LayoutGrid',
    group: 'core',
    shortcut: '1',
  },
  {
    id: 'unified-scanner',
    label: 'Unified Scanner',
    href: '/scan',
    iconName: 'ScanSearch',
    group: 'core',
    shortcut: '2',
  },
  {
    id: 'phishing-detection',
    label: 'Phishing Detection',
    href: '/scan/phishing',
    iconName: 'MailWarning',
    group: 'detection',
  },
  {
    id: 'email-security',
    label: 'Email Security',
    href: '/scan/email',
    iconName: 'MailCheck',
    group: 'detection',
  },
  {
    id: 'sms-fraud',
    label: 'SMS Fraud Detector',
    href: '/scan/sms',
    iconName: 'Smartphone',
    group: 'detection',
  },
  {
    id: 'whatsapp-security',
    label: 'WhatsApp & Messaging',
    href: '/scan/whatsapp',
    iconName: 'MessageSquareWarning',
    group: 'detection',
  },
  {
    id: 'url-scanner',
    label: 'URL Scanner',
    href: '/scan/url',
    iconName: 'Link2',
    group: 'detection',
  },
  {
    id: 'digital-arrest',
    label: 'Digital Arrest Detection',
    href: '/scan/digital-arrest',
    iconName: 'ShieldAlert',
    group: 'detection',
  },
  {
    id: 'app-risk-checker',
    label: 'Application Risk Checker',
    href: '/scan/application',
    iconName: 'AppWindow',
    group: 'detection',
  },
  {
    id: 'screenshot-scanner',
    label: 'Screenshot Scanner',
    href: '/scan/image',
    iconName: 'ImageScan',
    group: 'detection',
  },
  {
    id: 'qr-inspector',
    label: 'QR Security Inspector',
    href: '/scan/qr',
    iconName: 'QrCode',
    group: 'detection',
  },
  {
    id: 'threat-intelligence',
    label: 'Threat Intelligence',
    href: '/intelligence',
    iconName: 'Globe',
    group: 'insights',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    href: '/analytics',
    iconName: 'BarChart3',
    group: 'insights',
  },
  {
    id: 'scan-history',
    label: 'Scan History',
    href: '/history',
    iconName: 'History',
    group: 'insights',
  },
  {
    id: 'personal-analytics',
    label: 'Personal Analytics',
    href: '/personal-analytics',
    iconName: 'TrendingUp',
    group: 'insights',
  },
  {
    id: 'collections',
    label: 'Threat Collections',
    href: '/collections',
    iconName: 'FolderOpen',
    group: 'insights',
  },
  {
    id: 'awareness-centre',
    label: 'Awareness Centre',
    href: '/awareness',
    iconName: 'BookOpenCheck',
    group: 'insights',
  },
  {
    id: 'emergency-help',
    label: 'Emergency Help',
    href: '/emergency',
    iconName: 'PhoneCall',
    group: 'insights',
  },
  {
    id: 'ai-assistant',
    label: 'AI Security Assistant',
    href: '/assistant',
    iconName: 'Sparkles',
    group: 'utility',
  },
  {
    id: 'legal-compliance',
    label: 'Legal & Compliance',
    href: '/legal',
    iconName: 'Scale',
    group: 'utility',
  },
  {
    id: 'settings',
    label: 'Settings',
    href: '/settings',
    iconName: 'Settings',
    group: 'utility',
  },
] as const;
