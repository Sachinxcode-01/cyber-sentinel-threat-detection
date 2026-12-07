import type { RiskLevel, SafetyRecommendation, ThreatCategory } from '@/core/detection/types';

export const SAFETY_RECOMMENDATION_CATALOG: Record<string, SafetyRecommendation> = {
  'verify-official-channel': {
    id: 'rec-verify-channel',
    priority: 'recommended',
    title: 'Verify claims independently through official channels',
    description:
      'If a message references a bank, courier, utility, or government office, contact the organization using a verified number from its official website or the back of your card—not numbers inside the message.',
    actionType: 'verify-channel',
    relatedCategories: ['phishing', 'digital-arrest', 'social-engineering', 'unknown'],
  },
  'avoid-suspicious-links': {
    id: 'rec-avoid-links',
    priority: 'high',
    title: 'Do not open unverified or deceptive links',
    description:
      'Avoid tapping links in unexpected messages, especially lookalike domains, IP links, or shortened URLs paired with urgent warnings. Manually type the official website address in your browser.',
    actionType: 'link-safety',
    relatedCategories: ['deceptive-url', 'phishing'],
  },
  'protect-credentials': {
    id: 'rec-protect-creds',
    priority: 'immediate',
    title: 'Never share OTPs, PINs, passwords, or CVV details',
    description:
      'Legitimate banks, payment apps, and support teams never ask you to read back an OTP, UPI PIN, ATM PIN, or password to cancel a transaction or update KYC.',
    actionType: 'credential-protection',
    relatedCategories: ['phishing', 'financial-fraud'],
  },
  'stop-suspicious-payments': {
    id: 'rec-payment-safety',
    priority: 'immediate',
    title: 'Refuse urgent transfers, escrow deposits, or "verification" payments',
    description:
      'Do not transfer money, scan QR codes to "receive" refunds, or pay security deposits under threat of account freeze, parcel seizure, or legal action.',
    actionType: 'payment-safety',
    relatedCategories: ['financial-fraud', 'digital-arrest', 'phishing'],
  },
  'digital-arrest-emergency': {
    id: 'rec-digital-arrest',
    priority: 'immediate',
    title: 'End any coercive video call — "Digital Arrest" is a scam',
    description:
      'No police unit, CBI, ED, customs, or court conducts arrests over WhatsApp/Skype video calls or demands bail/verification transfers. Hang up immediately, inform a trusted family member, and dial 1930 (India) or your local cybercrime helpline.',
    actionType: 'emergency-support',
    relatedCategories: ['digital-arrest'],
  },
  'avoid-apk-sideloading': {
    id: 'rec-apk-hygiene',
    priority: 'immediate',
    title: 'Do not install APK files or disable device security protections',
    description:
      'Never install apps sent via chat links or enable "Install unknown apps" / Play Protect overrides. Only download banking and utility apps from official app stores, and deny Accessibility or SMS permissions to unverified apps.',
    actionType: 'app-hygiene',
    relatedCategories: ['malicious-application'],
  },
  'end-remote-access': {
    id: 'rec-remote-access',
    priority: 'immediate',
    title: 'Close screen-sharing and remote-access tools immediately',
    description:
      'Uninstall or disconnect AnyDesk, TeamViewer, QuickSupport, or other screen-sharing apps if a caller asked you to open them for KYC, refunds, or verification.',
    actionType: 'remote-access',
    relatedCategories: ['malicious-application', 'digital-arrest', 'social-engineering'],
  },
  'low-risk-caution': {
    id: 'rec-low-risk-caution',
    priority: 'recommended',
    title: 'Treat a low heuristic score as an initial check, not proof of safety',
    description:
      'Automated pattern checks cannot verify live website reputation or sender identity. Always verify unexpected requests for money, logins, or personal documents directly.',
    actionType: 'verify-channel',
    relatedCategories: ['unknown'],
  },
};

export function getCatalogRecommendationsForCategories(
  categories: ThreatCategory[],
  riskLevel: RiskLevel,
  flags: {
    hasUrl: boolean;
    hasRemoteAccess: boolean;
    hasApk: boolean;
    hasCredentialAsk: boolean;
    hasFinancialDemand: boolean;
  },
): SafetyRecommendation[] {
  const picked = new Map<string, SafetyRecommendation>();
  const add = (key: string) => {
    const item = SAFETY_RECOMMENDATION_CATALOG[key];
    if (item) picked.set(item.id, item);
  };

  if (categories.includes('digital-arrest')) {
    add('digital-arrest-emergency');
    add('stop-suspicious-payments');
  }
  if (flags.hasRemoteAccess) {
    add('end-remote-access');
  }
  if (flags.hasApk || categories.includes('malicious-application')) {
    add('avoid-apk-sideloading');
  }
  if (flags.hasCredentialAsk || categories.includes('phishing')) {
    add('protect-credentials');
  }
  if (flags.hasFinancialDemand || categories.includes('financial-fraud')) {
    add('stop-suspicious-payments');
  }
  if (flags.hasUrl || categories.includes('deceptive-url')) {
    add('avoid-suspicious-links');
  }

  if (picked.size === 0 || riskLevel === 'low') {
    add('verify-official-channel');
    if (riskLevel === 'low') {
      add('low-risk-caution');
    }
  } else {
    add('verify-official-channel');
  }

  const priorityOrder: Record<SafetyRecommendation['priority'], number> = {
    immediate: 0,
    high: 1,
    recommended: 2,
  };

  return Array.from(picked.values()).sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority],
  );
}
