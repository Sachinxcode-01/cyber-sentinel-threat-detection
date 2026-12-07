import { mapNormalizedRangeToOriginal } from '@/core/detection/normalizer';
import type {
  DetectionFinding,
  DetectorContext,
  RiskLevel,
  ThreatCategory,
} from '@/core/detection/types';
import { redactSensitiveText } from '@/core/security/redaction';
import { truncateSafely } from '@/core/security/sanitization';

export interface TextRuleDefinition {
  ruleId: string;
  signalGroup: string;
  category: ThreatCategory;
  title: string;
  description: string;
  severity: RiskLevel;
  weight: number;
  pattern: RegExp;
  /** If true, skip when message is solely protective guidance (e.g. "never share your OTP"). */
  respectProtectiveContext?: boolean;
  /** If true, downgrade/skip when educational/news reporting context is detected. */
  respectEducationalContext?: boolean;
  /** If true, skip individual matches preceded by a local negation (e.g. "never share your OTP"). */
  skipWhenNegated?: boolean;
}

const NEGATION_PREFIX_RE = /\b(?:never|do\s+not|don't|dont|not\s+to|refuse\s+to|avoid)\s+$/i;

const MAX_MATCHES_PER_RULE = 4;

/**
 * Evaluates bounded text rules against normalized text while slicing matched evidence
 * from the unmodified original string using `offsetMap`.
 */
export function evaluateTextRules(
  rules: readonly TextRuleDefinition[],
  ctx: DetectorContext,
): DetectionFinding[] {
  const findings: DetectionFinding[] = [];

  for (const rule of rules) {
    if (rule.respectProtectiveContext && ctx.hasProtectiveGuidance) {
      continue;
    }
    if (rule.respectEducationalContext && ctx.hasEducationalContext) {
      continue;
    }

    const flags = rule.pattern.flags.includes('g')
      ? rule.pattern.flags
      : `${rule.pattern.flags}g`;
    const re = new RegExp(rule.pattern.source, flags);

    let match: RegExpExecArray | null;
    let count = 0;

    while ((match = re.exec(ctx.normalized)) !== null) {
      if (count >= MAX_MATCHES_PER_RULE) break;
      if (match[0].length === 0) {
        re.lastIndex += 1;
        continue;
      }

      if (rule.skipWhenNegated) {
        const prefix = ctx.normalized.slice(Math.max(0, match.index - 20), match.index);
        if (NEGATION_PREFIX_RE.test(prefix)) {
          continue;
        }
      }

      const normStart = match.index;
      const normEnd = normStart + match[0].length;
      const { startIndex, endIndex } = mapNormalizedRangeToOriginal(
        ctx.offsetMap,
        normStart,
        normEnd,
        ctx.original.length,
      );

      const rawSlice = ctx.original.slice(startIndex, endIndex) || match[0];
      const safeEvidence = truncateSafely(redactSensitiveText(rawSlice), 140);

      findings.push({
        id: `${rule.ruleId}-${count + 1}-${startIndex}`,
        ruleId: rule.ruleId,
        signalGroup: rule.signalGroup,
        category: rule.category,
        title: rule.title,
        description: rule.description,
        evidence: safeEvidence,
        severity: rule.severity,
        weight: rule.weight,
        startIndex,
        endIndex,
      });

      count += 1;
    }
  }

  return findings;
}
