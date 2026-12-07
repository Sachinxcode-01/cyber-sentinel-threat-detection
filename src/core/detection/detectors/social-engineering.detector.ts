import { COERCION_RULES } from '@/core/detection/rules/coercion.rules';
import { IMPERSONATION_RULES } from '@/core/detection/rules/impersonation.rules';
import { evaluateTextRules } from '@/core/detection/rules/rule-matcher';
import type { DetectionFinding, DetectorContext } from '@/core/detection/types';

const SOCIAL_ENGINEERING_RULES = COERCION_RULES.filter(
  (r) => r.category === 'social-engineering',
);
const INSTITUTION_FRAMING = IMPERSONATION_RULES.filter(
  (r) => r.category !== 'digital-arrest',
);

export function runSocialEngineeringDetector(ctx: DetectorContext): DetectionFinding[] {
  return [
    ...evaluateTextRules(SOCIAL_ENGINEERING_RULES, ctx),
    ...evaluateTextRules(INSTITUTION_FRAMING, ctx),
  ];
}
