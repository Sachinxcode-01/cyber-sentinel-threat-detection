const BIDI_AND_CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;

/**
 * Strips invisible control and bidirectional override characters before display or validation.
 * Submitted content is never executed, auto-fetched, or rendered as raw HTML.
 */
export function sanitizeUserText(raw: string): string {
  return raw.replace(BIDI_AND_CONTROL_RE, '').trim();
}

/**
 * Validates that an external reference link uses only safe HTTPS/HTTP schemes.
 * Never opens or probes user-submitted suspicious URLs.
 */
export function isSafeExternalHttpUrl(candidate: string): boolean {
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Produces a defanged preview string for potentially deceptive URLs so they are
 * never accidentally rendered as clickable hyperlinks in Phase 01 notices.
 */
export function defangPreviewText(input: string, maxLength = 120): string {
  const clean = sanitizeUserText(input);
  const clipped = clean.length > maxLength ? `${clean.slice(0, maxLength)}…` : clean;
  return clipped.replace(/https?:\/\//gi, (match) =>
    match.toLowerCase().startsWith('https') ? 'hxxps://' : 'hxxp://',
  );
}
