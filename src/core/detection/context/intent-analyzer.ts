import { isMatchNegatedOrProtective } from '@/core/detection/context/negation-handler';
import { isQuotedOrEducationalMatch } from '@/core/detection/context/quotation-analyzer';
import type { SensitiveDataIntent } from '@/core/detection/types';

export interface ClauseIntentAnalysis {
  intent: SensitiveDataIntent;
  hasImperativeVerb: boolean;
  hasCoercivePressure: boolean;
  hasProtectiveFraming: boolean;
  hasEducationalFraming: boolean;
}

const IMPERATIVE_SOLICITATION_RE =
  /\b(?:send|share|enter|provide|verify|submit|confirm|tell|forward|type|reply(?:\s+with)?|update|click|upload|give|disclose|reveal|transfer|pay|deposit|install|download|scan)\b/i;

const COERCIVE_PRESSURE_RE =
  /\b(?:immediately|urgent(?:ly)?|within\s+\d+\s+(?:minutes?|hours?)|right\s+now|tonight|otherwise|or\s+else|arrest|warrant|block(?:ed)?|suspend(?:ed)?|frozen|disconnected|penalty|fine|legal\s+action|turant|giraftari)\b/i;

export function analyzeMatchIntent(params: {
  original: string;
  normalized: string;
  normMatchIndex: number;
  normMatchText: string;
  origStartIndex: number;
}): ClauseIntentAnalysis {
  const { original, normalized, normMatchIndex, normMatchText, origStartIndex } = params;
  const protective = isMatchNegatedOrProtective(normalized, normMatchIndex);
  const educational = isQuotedOrEducationalMatch(original, normalized, normMatchIndex, origStartIndex);

  if (protective) {
    return {
      intent: 'protective-warning',
      hasImperativeVerb: false,
      hasCoercivePressure: false,
      hasProtectiveFraming: true,
      hasEducationalFraming: educational,
    };
  }

  if (educational) {
    return {
      intent: 'informational',
      hasImperativeVerb: false,
      hasCoercivePressure: false,
      hasProtectiveFraming: false,
      hasEducationalFraming: true,
    };
  }

  const windowStart = Math.max(0, normMatchIndex - 48);
  const windowEnd = Math.min(normalized.length, normMatchIndex + normMatchText.length + 64);
  const localWindow = normalized.slice(windowStart, windowEnd);

  const hasImperativeVerb = IMPERATIVE_SOLICITATION_RE.test(localWindow);
  const hasCoercivePressure = COERCIVE_PRESSURE_RE.test(localWindow) || COERCIVE_PRESSURE_RE.test(normalized);

  if (hasImperativeVerb && hasCoercivePressure) {
    return {
      intent: 'coercive-demand',
      hasImperativeVerb: true,
      hasCoercivePressure: true,
      hasProtectiveFraming: false,
      hasEducationalFraming: false,
    };
  }

  if (hasImperativeVerb) {
    return {
      intent: 'suspicious-request',
      hasImperativeVerb: true,
      hasCoercivePressure: false,
      hasProtectiveFraming: false,
      hasEducationalFraming: false,
    };
  }

  return {
    intent: 'informational',
    hasImperativeVerb: false,
    hasCoercivePressure,
    hasProtectiveFraming: false,
    hasEducationalFraming: false,
  };
}
