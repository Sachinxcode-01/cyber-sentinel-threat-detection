import { APPLICATION_RULES } from '@/core/detection/rules/application.rules';
import { evaluateTextRules } from '@/core/detection/rules/rule-matcher';
import type { DetectionFinding, DetectorContext } from '@/core/detection/types';

export function runApplicationDetector(ctx: DetectorContext): DetectionFinding[] {
  return evaluateTextRules(APPLICATION_RULES, ctx);
}
