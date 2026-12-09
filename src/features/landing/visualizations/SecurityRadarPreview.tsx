'use client';

import { RiskAssessmentRadar } from '@/components/charts/RiskAssessmentRadar';
import type { RadarDimension } from '@/types/dashboard';

interface SecurityRadarPreviewProps {
  overallScore: string;
  subtitle: string;
  isIllustrative: boolean;
  vectorProfile: {
    phishing: number;
    urlDeception: number;
    authorityCoercion: number;
    maliciousApp: number;
    socialEngineering: number;
  };
}

export function SecurityRadarPreview({
  overallScore,
  subtitle,
  isIllustrative,
  vectorProfile,
}: SecurityRadarPreviewProps) {
  const dimensions: RadarDimension[] = [
    {
      key: 'phishing',
      label: 'Phishing Indicators',
      shortLabel: 'Phishing',
      score: vectorProfile.phishing,
      description: 'Credential solicitation & spoofed banking alerts',
    },
    {
      key: 'url',
      label: 'URL Deception',
      shortLabel: 'URL Deception',
      score: vectorProfile.urlDeception,
      description: 'Lookalike domains, Punycode & hidden redirects',
    },
    {
      key: 'authority',
      label: 'Authority Impersonation',
      shortLabel: 'Authority',
      score: vectorProfile.authorityCoercion,
      description: 'Fake police, CBI, TRAI, or customs coercion',
    },
    {
      key: 'financial',
      label: 'Financial Coercion',
      shortLabel: 'Coercion',
      score: Math.round((vectorProfile.authorityCoercion + vectorProfile.socialEngineering) / 2),
      description: 'Urgent transfer, escrow, or UPI PIN pressure',
    },
    {
      key: 'malware-app',
      label: 'Malicious App Indicators',
      shortLabel: 'Malicious App',
      score: vectorProfile.maliciousApp,
      description: 'Sideloaded APK links & risky permissions',
    },
    {
      key: 'social-eng',
      label: 'Social Engineering',
      shortLabel: 'Social Eng.',
      score: vectorProfile.socialEngineering,
      description: 'Urgency, fear, secrecy & isolation manipulation',
    },
  ];

  return (
    <RiskAssessmentRadar
      overallScore={overallScore}
      subtitle={subtitle}
      dimensions={dimensions}
      isIllustrative={isIllustrative}
    />
  );
}
