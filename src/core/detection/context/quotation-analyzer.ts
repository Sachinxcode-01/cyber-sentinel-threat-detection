import { getSurroundingClause } from '@/core/detection/context/negation-handler';

const REPORTED_OR_EDUCATIONAL_CLAUSE_RE =
  /\b(?:news\s+report|awareness\s+article|according\s+to\s+(?:police|experts|reports)|research\s+shows|awareness\s+campaign|how\s+to\s+(?:recognize|spot|identify|avoid)|example\s+of\s+(?:a\s+)?(?:scam|phishing)|scammers?\s+(?:often|typically|usually|commonly)\s+(?:claim|pretend|impersonate|use|ask|tell|say|send)|fraudsters?\s+(?:often|typically|usually)\s+(?:send|ask|claim)|victims?\s+(?:are|were)\s+(?:told|asked|pressured)\s+to|quoted\s+message|for\s+educational\s+purposes)\b/i;

const QUOTED_LINE_PREFIX_RE = /^\s*(?:>|"|'|“|‘|sample:|example:|reported\s+message:)/i;
const INLINE_QUOTED_EXAMPLE_RE =
  /\b(?:awareness|article|scammers?|fraudsters?|example|sample|reported)\b[^"\n“]{0,60}(?:>|"|“)/i;

/**
 * Determines whether a match at `matchIndex` appears inside quoted, reported,
 * or educational/news-analysis text rather than a direct actionable request.
 */
export function isQuotedOrEducationalMatch(
  original: string,
  normalized: string,
  normMatchIndex: number,
  origStartIndex: number,
): boolean {
  const clause = getSurroundingClause(normalized, normMatchIndex);
  if (REPORTED_OR_EDUCATIONAL_CLAUSE_RE.test(clause.text)) {
    return true;
  }

  // Check if the original line starts with email/markdown quote '>' or example prefix
  const lineStart = original.lastIndexOf('\n', Math.max(0, origStartIndex - 1)) + 1;
  const linePrefix = original.slice(lineStart, origStartIndex);
  if (QUOTED_LINE_PREFIX_RE.test(linePrefix) || INLINE_QUOTED_EXAMPLE_RE.test(linePrefix)) {
    return true;
  }

  // Check if enclosed in quotation marks within the same short line
  const lineEndRaw = original.indexOf('\n', origStartIndex);
  const lineEnd = lineEndRaw === -1 ? original.length : lineEndRaw;
  const line = original.slice(lineStart, lineEnd);
  if (
    /^["“][^"”]{4,240}["”]$/.test(line.trim()) &&
    /\b(?:example|awareness|article|scammers?\s+(?:say|send|write))\b/i.test(original)
  ) {
    return true;
  }

  return false;
}
