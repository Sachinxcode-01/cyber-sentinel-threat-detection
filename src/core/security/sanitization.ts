const BIDI_AND_CONTROL_RE =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;

/**
 * Strips invisible control and bidirectional override characters before validation or analysis.
 * Preserves newlines/tabs so character offsets remain consistent for multi-line messages.
 * Submitted content is never executed, auto-fetched, or rendered as raw HTML.
 */
export function sanitizeUserText(raw: string): string {
  return raw.replace(BIDI_AND_CONTROL_RE, '').trim();
}

/**
 * Bounds a string safely for display snippets.
 */
export function truncateSafely(input: string, maxLength = 240): string {
  if (input.length <= maxLength) return input;
  return `${input.slice(0, Math.max(0, maxLength - 1))}…`;
}
