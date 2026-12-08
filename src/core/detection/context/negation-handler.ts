/**
 * Clause- and sentence-level negation & protective-advice detection.
 * Prevents flagging legitimate safety advisories ("Never share your OTP")
 * while ensuring attacks embedded later in the same message are still evaluated.
 */

const NEGATION_PREFIX_RE =
  /\b(?:never|do\s+not|don't|dont|not\s+to|refuse\s+to|should\s+not|shouldn't|will\s+never|won't|never\s+ever)\s+(?:ever\s+)?(?:ask(?:\s+you)?\s+to\s+|request(?:\s+you)?\s+to\s+|tell\s+you\s+to\s+|force\s+you\s+to\s+)?$/i;

const SENTENCE_PROTECTIVE_RE =
  /\b(?:never\s+share|do\s+not\s+share|don't\s+share|(?:banks?|rbi|police|officials?|agencies|support|staff)\s+(?:will\s+)?never\s+(?:ask|call|request|demand|send|conduct)|beware\s+of\s+(?:scams?|phishing|fraud|digital\s+arrest)|no\s+(?:police|agency|government)\s+(?:conducts|places)|report\s+(?:cyber\s+fraud|scams?)\s+(?:at|on|to)\s+(?:1930|cybercrime\.gov\.in)|scam\s+awareness|safety\s+tip)\b/i;

export interface ClauseSpan {
  text: string;
  start: number;
  end: number;
}

/**
 * Extracts the surrounding sentence/clause boundaries in normalized text around `index`.
 */
export function getSurroundingClause(normalized: string, index: number): ClauseSpan {
  let start = 0;
  for (let i = index - 1; i >= 0; i--) {
    const ch = normalized[i];
    if (ch === '.' || ch === '!' || ch === '?' || ch === ';') {
      start = i + 1;
      break;
    }
    if (index - i > 260) {
      start = i;
      break;
    }
  }

  let end = normalized.length;
  for (let i = index; i < normalized.length; i++) {
    const ch = normalized[i];
    if (ch === '.' || ch === '!' || ch === '?' || ch === ';') {
      end = i + 1;
      break;
    }
    if (i - index > 260) {
      end = i;
      break;
    }
  }

  return {
    text: normalized.slice(start, end).trim(),
    start,
    end,
  };
}

/**
 * Returns true if the match at `matchIndex` is locally negated or sits inside a
 * protective-advice clause (e.g. "Never share your OTP with anyone").
 */
export function isMatchNegatedOrProtective(normalized: string, matchIndex: number): boolean {
  const localPrefix = normalized.slice(Math.max(0, matchIndex - 56), matchIndex);
  if (NEGATION_PREFIX_RE.test(localPrefix)) {
    return true;
  }

  const clause = getSurroundingClause(normalized, matchIndex);
  // Check if the clause starts with or is framed as protective guidance without an adversarial pivot ("however", "otherwise")
  if (SENTENCE_PROTECTIVE_RE.test(clause.text)) {
    const prefixInsideClause = normalized.slice(clause.start, matchIndex);
    if (!/\b(?:however|but|instead|unless)\b/i.test(prefixInsideClause)) {
      return true;
    }
  }

  return false;
}
