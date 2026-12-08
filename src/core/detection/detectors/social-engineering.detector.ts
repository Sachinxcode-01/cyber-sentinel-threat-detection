import { COERCION_RULES } from '@/core/detection/rules/coercion.rules';
import { evaluateTextRules } from '@/core/detection/rules/rule-matcher';
import type {
  DetectionFinding,
  DetectorContext,
  ManipulationDimensionId,
  ManipulationIndicator,
} from '@/core/detection/types';

const SOCIAL_ENGINEERING_RULES = COERCION_RULES.filter(
  (r) => r.category === 'social-engineering',
);

const DIMENSION_META: Record<
  ManipulationDimensionId,
  { label: string; description: string }
> = {
  urgency: {
    label: 'Urgency',
    description: 'Artificial countdowns or immediate-action deadlines discouraging verification.',
  },
  fear: {
    label: 'Fear',
    description: 'Threats of account suspension, legal prosecution, asset seizure, or disconnection.',
  },
  authority: {
    label: 'Authority',
    description: 'Claims of police, regulatory, government, executive, or institutional authority.',
  },
  secrecy: {
    label: 'Secrecy',
    description: 'Instructions to keep communications confidential or hide them from others.',
  },
  'financial-pressure': {
    label: 'Financial Pressure',
    description: 'Urgent demands for deposits, fees, crypto, UPI transfers, or payment redirection.',
  },
  'reward-manipulation': {
    label: 'Reward Manipulation',
    description: 'Unsolicited refunds, cashbacks, guaranteed returns, or easy-income lures.',
  },
  'trust-exploitation': {
    label: 'Trust Exploitation',
    description: 'Exploitation of brand familiarity, customer support, or family/friend identity.',
  },
  'credential-solicitation': {
    label: 'Credential Solicitation',
    description: 'Direct attempts to elicit OTPs, PINs, passwords, CVVs, or recovery codes.',
  },
  isolation: {
    label: 'Isolation',
    description: 'Attempts to keep the target on continuous calls or away from family/advisors.',
  },
  'verification-avoidance': {
    label: 'Verification Avoidance',
    description: 'Discouraging official callbacks, branch visits, or independent checks.',
  },
};

const ALL_DIMENSIONS: readonly ManipulationDimensionId[] = [
  'urgency',
  'fear',
  'authority',
  'secrecy',
  'financial-pressure',
  'reward-manipulation',
  'trust-exploitation',
  'credential-solicitation',
  'isolation',
  'verification-avoidance',
];

function mapFindingToDimensions(f: DetectionFinding): ManipulationDimensionId[] {
  const dims: ManipulationDimensionId[] = [];
  switch (f.signalGroup) {
    case 'artificial-urgency':
      dims.push('urgency');
      break;
    case 'fear-manipulation':
    case 'account-threat':
    case 'arrest-threat':
      dims.push('fear');
      break;
    case 'authority-impersonation':
    case 'bec-indicator':
      dims.push('authority');
      break;
    case 'secrecy-pressure':
      dims.push('secrecy');
      break;
    case 'financial-demand':
    case 'financial-handle-coercion':
    case 'crypto-scam-indicator':
    case 'payment-redirection':
      dims.push('financial-pressure');
      break;
    case 'unsolicited-lure':
    case 'reward-manipulation':
    case 'employment-scam':
    case 'investment-scam':
      dims.push('reward-manipulation');
      break;
    case 'brand-impersonation':
    case 'sender-impersonation':
    case 'support-impersonation':
    case 'trust-exploitation':
    case 'delivery-scam':
      dims.push('trust-exploitation');
      break;
    case 'credential-solicitation':
      dims.push('credential-solicitation');
      break;
    case 'coercive-isolation':
      dims.push('isolation');
      break;
    case 'verification-avoidance':
      dims.push('verification-avoidance');
      break;
    case 'remote-access':
      dims.push('trust-exploitation', 'verification-avoidance');
      break;
    default:
      break;
  }
  return dims;
}

/**
 * Derives structured 10-axis heuristic manipulation indicators strictly from
 * documented detection findings (zero random scores or psychological profiling claims).
 */
export function buildManipulationIndicators(
  findings: DetectionFinding[],
): ManipulationIndicator[] {
  const buckets = new Map<
    ManipulationDimensionId,
    { score: number; evidenceIds: string[]; evidenceSnippets: string[] }
  >();

  for (const dim of ALL_DIMENSIONS) {
    buckets.set(dim, { score: 0, evidenceIds: [], evidenceSnippets: [] });
  }

  for (const finding of findings) {
    const dims = mapFindingToDimensions(finding);
    for (const dim of dims) {
      const bucket = buckets.get(dim);
      if (!bucket) continue;
      bucket.score = Math.min(100, bucket.score + Math.max(20, Math.round(finding.weight * 2.8)));
      bucket.evidenceIds.push(finding.id);
      if (finding.evidence && bucket.evidenceSnippets.length < 3) {
        bucket.evidenceSnippets.push(finding.evidence);
      }
    }
  }

  return ALL_DIMENSIONS.map((dim) => {
    const meta = DIMENSION_META[dim];
    const bucket = buckets.get(dim)!;
    return {
      dimension: dim,
      label: meta.label,
      score: bucket.score,
      description: meta.description,
      evidenceIds: bucket.evidenceIds,
      evidenceSnippets: bucket.evidenceSnippets,
    };
  });
}

export function runSocialEngineeringDetector(ctx: DetectorContext): DetectionFinding[] {
  return evaluateTextRules(SOCIAL_ENGINEERING_RULES, ctx);
}
