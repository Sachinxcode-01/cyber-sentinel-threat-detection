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
  phase: 'Phase 03 — Intelligent Threat Detection & URL Security Platform',
  version: '0.3.0',
  repository: 'cyber-sentinel-threat-detection',
  contact: {
    securityEmail: 'security@cybersentinel.in',
    supportEmail: 'support@cybersentinel.in',
    privacyEmail: 'privacy@cybersentinel.in',
    phoneDisplay: '+91 (080) 4568-1930',
    phoneHref: 'tel:+918045681930',
    emergencyHelpline: '1930',
    emergencyPortalUrl: 'https://cybercrime.gov.in',
    address: 'CyberSentinel Trust & Safety Desk, Indiranagar, Bengaluru 560038, India',
    hours: 'Mon–Sat, 09:00–19:00 IST (Automated scanner available 24×7)',
  },
} as const;
