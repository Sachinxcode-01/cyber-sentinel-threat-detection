import { COERCION_RULES } from '@/core/detection/rules/coercion.rules';
import { IMPERSONATION_RULES } from '@/core/detection/rules/impersonation.rules';
import { evaluateTextRules } from '@/core/detection/rules/rule-matcher';
import type { DetectionFinding, DetectorContext } from '@/core/detection/types';

const DIGITAL_ARREST_COERCION = COERCION_RULES.filter(
  (r) => r.category === 'digital-arrest',
);
const AUTHORITY_IMPERSONATION = IMPERSONATION_RULES.filter(
  (r) => r.category === 'digital-arrest',
);

export function runDigitalArrestDetector(ctx: DetectorContext): DetectionFinding[] {
  return [
    ...evaluateTextRules(AUTHORITY_IMPERSONATION, ctx),
    ...evaluateTextRules(DIGITAL_ARREST_COERCION, ctx),
  ];
}
