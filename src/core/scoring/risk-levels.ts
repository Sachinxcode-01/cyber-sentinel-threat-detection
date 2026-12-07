import type { RiskLevel } from '@/core/detection/types';

export interface RiskLevelMeta {
  level: RiskLevel;
  label: string;
  shortLabel: string;
  rangeLabel: string;
  summary: string;
}

export const RISK_LEVEL_THRESHOLDS: readonly { min: number; max: number; meta: RiskLevelMeta }[] = [
  {
    min: 0,
    max: 19,
    meta: {
      level: 'low',
      label: 'Low detected risk',
      shortLabel: 'Low Risk',
      rangeLabel: '0–19',
      summary:
        'Few or no scam pattern indicators were detected. Note: a low score is not proof of safety.',
    },
  },
  {
    min: 20,
    max: 39,
    meta: {
      level: 'caution',
      label: 'Caution',
      shortLabel: 'Caution',
      rangeLabel: '20–39',
      summary:
        'Mild warning signals detected. Verify the sender or destination independently before acting.',
    },
  },
  {
    min: 40,
    max: 59,
    meta: {
      level: 'suspicious',
      label: 'Suspicious',
      shortLabel: 'Suspicious',
      rangeLabel: '40–59',
      summary:
        'Multiple threat indicators suggest deceptive intent. Avoid clicking links or sharing information.',
    },
  },
  {
    min: 60,
    max: 79,
    meta: {
      level: 'high',
      label: 'High risk',
      shortLabel: 'High Risk',
      rangeLabel: '60–79',
      summary:
        'Strong combination of scam or impersonation indicators detected. Do not comply with requests.',
    },
  },
  {
    min: 80,
    max: 100,
    meta: {
      level: 'critical',
      label: 'Critical risk',
      shortLabel: 'Critical Risk',
      rangeLabel: '80–100',
      summary:
        'Severe multi-signal threat pattern detected (e.g., coercive digital arrest, credential theft, or sideloading). Stop interaction immediately.',
    },
  },
];

export function classifyRiskScore(score: number): RiskLevel {
  const bounded = Math.max(0, Math.min(100, Math.round(score)));
  for (const entry of RISK_LEVEL_THRESHOLDS) {
    if (bounded >= entry.min && bounded <= entry.max) {
      return entry.meta.level;
    }
  }
  return 'low';
}

export function getRiskLevelMeta(level: RiskLevel): RiskLevelMeta {
  const found = RISK_LEVEL_THRESHOLDS.find((t) => t.meta.level === level);
  return found?.meta ?? RISK_LEVEL_THRESHOLDS[0]!.meta;
}
