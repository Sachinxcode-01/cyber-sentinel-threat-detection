import {
  satisfiesRuleContext,
  shouldSkipMatchByContext,
} from '@/core/detection/context/context-matcher';
import { mapNormalizedRangeToOriginal } from '@/core/detection/normalizer';
import type {
  CommunicationChannel,
  CommunicationThreatCategory,
  DetectionFinding,
  DetectorContext,
  RiskLevel,
  ThreatCategory,
} from '@/core/detection/types';
import { maskSensitiveEvidence } from '@/core/security/sensitive-data-redaction';
import { truncateSafely } from '@/core/security/sanitization';

export interface TextRuleDefinition {
  ruleId: string;
  version?: string;
  signalGroup: string;
  category: ThreatCategory;
  communicationCategory?: CommunicationThreatCategory;
  channels?: readonly CommunicationChannel[];
  title: string;
  description: string;
  severity: RiskLevel;
  weight: number;
  pattern: RegExp;
  requiredContext?: readonly string[];
  exclusionContext?: readonly string[];
  recommendationIds?: readonly string[];
  /** If true, skip when message is solely protective guidance (e.g. "never share your OTP"). */
  respectProtectiveContext?: boolean;
  /** If true, downgrade/skip when educational/news reporting context is detected. */
  respectEducationalContext?: boolean;
  /** If true, skip individual matches preceded by a local negation (e.g. "never share your OTP"). */
  skipWhenNegated?: boolean;
}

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
    if (
      !satisfiesRuleContext(ctx, {
        channels: rule.channels,
        requiredContext: rule.requiredContext,
        exclusionContext: rule.exclusionContext,
      })
    ) {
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

      const normStart = match.index;
      const normEnd = normStart + match[0].length;
      const { startIndex, endIndex } = mapNormalizedRangeToOriginal(
        ctx.offsetMap,
        normStart,
        normEnd,
        ctx.original.length,
      );

      if (
        shouldSkipMatchByContext({
          ctx,
          options: {
            respectProtectiveContext: rule.respectProtectiveContext,
            respectEducationalContext: rule.respectEducationalContext,
            skipWhenNegated: rule.skipWhenNegated,
          },
          normMatchIndex: normStart,
          origStartIndex: startIndex,
        })
      ) {
        continue;
      }

      const rawSlice = ctx.original.slice(startIndex, endIndex) || match[0];
      const safeEvidence = truncateSafely(maskSensitiveEvidence(rawSlice), 140);

      findings.push({
        id: `${rule.ruleId}-${count + 1}-${startIndex}`,
        ruleId: rule.ruleId,
        ruleVersion: rule.version ?? '2026.12.0-phase04',
        signalGroup: rule.signalGroup,
        category: rule.category,
        communicationCategory: rule.communicationCategory,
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
