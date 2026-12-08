import { analyzeMatchIntent } from '@/core/detection/context/intent-analyzer';
import { mapNormalizedRangeToOriginal } from '@/core/detection/normalizer';
import { CREDENTIAL_RULES } from '@/core/detection/rules/credential.rules';
import { evaluateTextRules } from '@/core/detection/rules/rule-matcher';
import type {
  DetectionFinding,
  DetectorContext,
  SensitiveDataIndicator,
} from '@/core/detection/types';
import { maskSensitiveEvidence } from '@/core/security/sensitive-data-redaction';
import { truncateSafely } from '@/core/security/sanitization';

const SENSITIVE_TERM_PATTERNS: Array<{
  kind: SensitiveDataIndicator['kind'];
  ruleId: string;
  pattern: RegExp;
}> = [
  { kind: 'otp', ruleId: 'SENS-OTP', pattern: /\b(?:otp|one[\s-]time\s+password)\b/gi },
  { kind: 'upi-pin', ruleId: 'SENS-UPI-PIN', pattern: /\b(?:upi\s*pin|mpin)\b/gi },
  { kind: 'atm-pin', ruleId: 'SENS-ATM-PIN', pattern: /\b(?:atm\s*pin|debit\s*pin)\b/gi },
  { kind: 'password', ruleId: 'SENS-PASS', pattern: /\b(?:password|passcode|netbanking\s+(?:id|password))\b/gi },
  { kind: 'cvv-card', ruleId: 'SENS-CVV', pattern: /\b(?:cvv|card\s+security\s+code|card\s+details)\b/gi },
  { kind: 'recovery-code', ruleId: 'SENS-RECOV', pattern: /\b(?:recovery\s+(?:code|phrase)|backup\s+codes?|seed\s+phrase|2fa\s+code)\b/gi },
  { kind: 'auth-token', ruleId: 'SENS-TOKEN', pattern: /\b(?:auth(?:entication)?\s+token|session\s+token|bearer\s+token)\b/gi },
  { kind: 'kyc-id', ruleId: 'SENS-KYC', pattern: /\b(?:aadhaar\s+number|pan\s+card\s+number)\b/gi },
];

export interface CredentialTheftOutput {
  findings: DetectionFinding[];
  sensitiveDataIndicators: SensitiveDataIndicator[];
}

export function runCredentialTheftDetector(ctx: DetectorContext): CredentialTheftOutput {
  const findings = evaluateTextRules(CREDENTIAL_RULES, ctx);
  const sensitiveDataIndicators: SensitiveDataIndicator[] = [];
  const seenSpans = new Set<string>();

  for (const item of SENSITIVE_TERM_PATTERNS) {
    const re = new RegExp(item.pattern.source, item.pattern.flags);
    let match: RegExpExecArray | null;
    let hits = 0;

    while ((match = re.exec(ctx.normalized)) !== null) {
      if (hits >= 3) break;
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

      const spanKey = `${item.kind}:${startIndex}-${endIndex}`;
      if (seenSpans.has(spanKey)) continue;
      seenSpans.add(spanKey);

      const intentInfo = analyzeMatchIntent({
        original: ctx.original,
        normalized: ctx.normalized,
        normMatchIndex: normStart,
        normMatchText: match[0],
        origStartIndex: startIndex,
      });

      const contextStart = Math.max(0, startIndex - 24);
      const contextEnd = Math.min(ctx.original.length, endIndex + 32);
      const snippet = truncateSafely(
        maskSensitiveEvidence(ctx.original.slice(contextStart, contextEnd)),
        120,
      );

      let explanation = 'Informational mention of a sensitive credential term without a direct disclosure request.';
      if (intentInfo.intent === 'protective-warning') {
        explanation = 'Protective security guidance advising the reader NOT to share credentials.';
      } else if (intentInfo.intent === 'coercive-demand') {
        explanation = 'Coercive disclosure demand combining an imperative request with urgency or threat.';
      } else if (intentInfo.intent === 'suspicious-request') {
        explanation = 'Direct solicitation asking the recipient to submit, send, or enter credentials.';
      }

      sensitiveDataIndicators.push({
        id: `${item.ruleId}-${hits + 1}-${startIndex}`,
        kind: item.kind,
        intent: intentInfo.intent,
        maskedSnippet: snippet,
        ruleId: item.ruleId,
        explanation,
        startIndex,
        endIndex,
      });
      hits += 1;
    }
  }

  return { findings, sensitiveDataIndicators };
}
