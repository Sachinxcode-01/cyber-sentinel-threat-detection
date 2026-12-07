import { evaluateTextRules } from '@/core/detection/rules/rule-matcher';
import { PHISHING_RULES } from '@/core/detection/rules/phishing.rules';
import type { DetectionFinding, DetectorContext } from '@/core/detection/types';

export function runPhishingDetector(ctx: DetectorContext): DetectionFinding[] {
  return evaluateTextRules(PHISHING_RULES, ctx);
}
