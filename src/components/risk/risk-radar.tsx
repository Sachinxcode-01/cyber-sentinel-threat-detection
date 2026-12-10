'use client';

import { RiskAssessmentRadar } from '@/components/charts/RiskAssessmentRadar';
import type { ScanResult } from '@/core/detection/types';
import type { RadarDimension } from '@/types/dashboard';

export function buildRadarDimensionsForScan(scan: ScanResult): RadarDimension[] {
  const bucket = {
    phishing: 0,
    url: 0,
    authority: 0,
    financial: 0,
    malwareApp: 0,
    socialEng: 0,
  };

  for (const contrib of scan.scoreContributions) {
    const g = contrib.signalGroup;
    if (
      g === 'credential-solicitation' ||
      g === 'account-threat' ||
      g === 'brand-impersonation' ||
      g === 'sender-impersonation' ||
      g === 'reply-to-mismatch' ||
      g === 'authentication-anomaly' ||
      g === 'delivery-scam' ||
      g === 'bec-indicator'
    ) {
      bucket.phishing += contrib.appliedWeight * 2.5;
    } else if (
      g === 'deceptive-domain' ||
      g === 'dangerous-url-scheme' ||
      g === 'suspicious-url-structure' ||
      g === 'shortened-url' ||
      g === 'newly-registered-domain' ||
      (g === 'external-threat-intelligence' && contrib.category !== 'malicious-application')
    ) {
      bucket.url += contrib.appliedWeight * 2.5;
    } else if (g === 'authority-impersonation' || g === 'arrest-threat') {
      bucket.authority += contrib.appliedWeight * 2.5;
    } else if (
      g === 'financial-demand' ||
      g === 'financial-handle-coercion' ||
      g === 'crypto-scam-indicator' ||
      g === 'payment-redirection' ||
      g === 'employment-scam' ||
      g === 'investment-scam' ||
      g === 'unsolicited-lure'
    ) {
      bucket.financial += contrib.appliedWeight * 2.5;
    } else if (
      g === 'apk-installation' ||
      g === 'security-bypass' ||
      g === 'risky-permissions' ||
      g === 'remote-access' ||
      g === 'permission-combo' ||
      g === 'third-party-app-store' ||
      g === 'c2-webhook' ||
      g === 'app-identity-concern' ||
      g === 'apk-static-config' ||
      g === 'attachment-risk' ||
      (g === 'external-threat-intelligence' && contrib.category === 'malicious-application')
    ) {
      bucket.malwareApp += contrib.appliedWeight * 2.2;
    } else {
      // artificial-urgency, coercive-isolation, secrecy-pressure, fear-manipulation,
      // support-impersonation, reward-manipulation, verification-avoidance, trust-exploitation
      bucket.socialEng += contrib.appliedWeight * 2.4;
    }
  }

  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

  return [
    {
      key: 'phishing',
      label: 'Phishing Indicators',
      shortLabel: 'Phishing',
      score: clamp(bucket.phishing),
      description: 'Credential solicitation, OTP lures, and account threats',
    },
    {
      key: 'url',
      label: 'URL Deception',
      shortLabel: 'URL Deception',
      score: clamp(bucket.url),
      description: 'Lookalike domains, Punycode, IP links, and risky schemes',
    },
    {
      key: 'authority',
      label: 'Authority Impersonation',
      shortLabel: 'Authority',
      score: clamp(bucket.authority),
      description: 'Police, CBI, customs, or regulatory arrest claims',
    },
    {
      key: 'financial',
      label: 'Financial Coercion',
      shortLabel: 'Coercion',
      score: clamp(bucket.financial),
      description: 'Transfer demands, escrow deposits, and refund lures',
    },
    {
      key: 'malware-app',
      label: 'Malicious App Indicators',
      shortLabel: 'Malicious App',
      score: clamp(bucket.malwareApp),
      description: 'Sideloaded APK links, dangerous permissions, and remote-access tools',
    },
    {
      key: 'social-eng',
      label: 'Social Engineering',
      shortLabel: 'Social Eng.',
      score: clamp(bucket.socialEng),
      description: 'Urgency, fear, secrecy, and isolation tactics',
    },
  ];
}

export function RiskRadar({ scan }: { scan: ScanResult }) {
  const dimensions = buildRadarDimensionsForScan(scan);
  return (
    <RiskAssessmentRadar
      overallScore={String(scan.riskScore)}
      subtitle="Indicator profile across 6 threat axes"
      dimensions={dimensions}
      isIllustrative={false}
    />
  );
}
