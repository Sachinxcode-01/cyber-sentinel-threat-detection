export const SITE_CONFIG = {
  name: 'CyberSentinel',
  tagline: 'Detect. Defend. Empower.',
  description:
    'Intelligent threat assessment for phishing, digital arrest scams, deceptive links and malicious applications.',
  url: (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '') ||
    'https://cyber-sentinel-threat-detection.vercel.app'
  ).replace(/\/+$/, ''),
  edition: 'Cybersecurity Awareness & Threat Assessment Platform',
  version: '0.9.1',
  repository: 'cyber-sentinel-threat-detection',
  contact: {
    securityEmail: 'security@cybersentinel.in',
    supportEmail: 'support@cybersentinel.in',
    privacyEmail: 'privacy@cybersentinel.in',
    emergencyHelpline: '1930',
    emergencyPortalUrl: 'https://cybercrime.gov.in',
    projectAffiliation: 'Independent Academic Computer-Based Project (CBP) · Bengaluru, India',
    hours: 'Automated local threat scanners available 24×7 · Desk reviews Mon–Sat (IST)',
  },
} as const;
