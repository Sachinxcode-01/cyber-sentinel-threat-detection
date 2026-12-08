import { BANKING_RULES } from '@/core/detection/rules/banking.rules';
import { PHISHING_RULES } from '@/core/detection/rules/phishing.rules';
import { evaluateTextRules } from '@/core/detection/rules/rule-matcher';
import type { DetectionFinding, DetectorContext } from '@/core/detection/types';

export function runPhishingDetector(ctx: DetectorContext): DetectionFinding[] {
  return [
    ...evaluateTextRules(PHISHING_RULES, ctx),
    ...evaluateTextRules(BANKING_RULES, ctx),
  ];
}
