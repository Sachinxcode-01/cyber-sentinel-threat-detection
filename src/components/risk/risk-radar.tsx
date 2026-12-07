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
    if (
      contrib.signalGroup === 'credential-solicitation' ||
      contrib.signalGroup === 'account-threat' ||
      contrib.signalGroup === 'brand-impersonation'
    ) {
      bucket.phishing += contrib.appliedWeight * 3;
    } else if (
      contrib.signalGroup === 'deceptive-domain' ||
      contrib.signalGroup === 'dangerous-url-scheme' ||
      contrib.signalGroup === 'suspicious-url-structure' ||
      contrib.signalGroup === 'shortened-url' ||
      contrib.signalGroup === 'external-threat-intelligence'
    ) {
      bucket.url += contrib.appliedWeight * 3;
    } else if (
      contrib.signalGroup === 'authority-impersonation' ||
      contrib.signalGroup === 'arrest-threat'
    ) {
      bucket.authority += contrib.appliedWeight * 2.5;
    } else if (
      contrib.signalGroup === 'financial-demand' ||
      contrib.signalGroup === 'unsolicited-lure'
    ) {
      bucket.financial += contrib.appliedWeight * 3.5;
    } else if (
      contrib.signalGroup === 'apk-installation' ||
      contrib.signalGroup === 'security-bypass' ||
      contrib.signalGroup === 'risky-permissions' ||
      contrib.signalGroup === 'remote-access'
    ) {
      bucket.malwareApp += contrib.appliedWeight * 2.5;
    } else {
      bucket.socialEng += contrib.appliedWeight * 3.5;
    }
  }

  // Coercive isolation and fear/secrecy also elevate social engineering axis
  for (const finding of scan.findings) {
    if (
      finding.signalGroup === 'coercive-isolation' ||
      finding.signalGroup === 'secrecy-pressure' ||
      finding.signalGroup === 'fear-manipulation' ||
      finding.signalGroup === 'artificial-urgency'
    ) {
      bucket.socialEng += 18;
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
