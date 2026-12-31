import { sanitizeUserText, truncateSafely } from '@/core/security/sanitization';
import { defangPreviewText, defangUrl } from '@/core/security/safe-url';

/**
 * Converts HTML email content into inert plain text without DOM execution,
 * script evaluation, remote image loading, tracking pixel requests, or remote fonts.
 * Uses linear bounded scanning (no nested catastrophic regexes).
 */
export function htmlToSafePlainText(rawHtml: string): string {
  if (!rawHtml) return '';

  // Remove <script>, <style>, <noscript>, <head> blocks via linear lowercase search
  let cleaned = rawHtml;
  for (const tag of ['script', 'style', 'noscript', 'head']) {
    let lower = cleaned.toLowerCase();
    let safety = 0;
    while (safety < 100) {
      safety += 1;
      const openIdx = lower.indexOf(`<${tag}`);
      if (openIdx === -1) break;
      const closeTag = `</${tag}>`;
      const closeIdx = lower.indexOf(closeTag, openIdx);
      if (closeIdx === -1) {
        cleaned = cleaned.slice(0, openIdx);
        break;
      }
      cleaned = `${cleaned.slice(0, openIdx)} ${cleaned.slice(closeIdx + closeTag.length)}`;
      lower = cleaned.toLowerCase();
    }
  }

  // Preserve line breaks for block-level tags before stripping tags
  cleaned = cleaned
    .replace(/<(?:br|\/p|\/div|\/tr|\/li|\/h[1-6])\b[^>]{0,120}>/gi, '\n')
    .replace(/<a\b[^>]{0,400}href\s*=\s*["']([^"']{1,500})["'][^>]{0,200}>/gi, (_m, href: string) => {
      const trimmedHref = href.trim();
      if (/^(?:https?|hxxps?|ftp|javascript|data):/i.test(trimmedHref)) {
        return ` [link: ${defangUrl(trimmedHref)}] `;
      }
      return ' ';
    });

  // Strip remaining HTML tags safely via bounded character scan
  const out: string[] = [];
  let inTag = false;
  let tagLen = 0;
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i]!;
    if (ch === '<') {
      inTag = true;
      tagLen = 0;
      continue;
    }
    if (inTag) {
      tagLen += 1;
      if (ch === '>' || tagLen > 512) {
        inTag = false;
        out.push(' ');
      }
      continue;
    }
    out.push(ch);
  }

  const decoded = out
    .join('')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n');

  return sanitizeUserText(decoded);
}

/**
 * Produces inert, non-clickable plain text safe for React text rendering.
 */
export function toSafeInertPreview(rawText: string, maxLength = 240): string {
  return truncateSafely(defangPreviewText(sanitizeUserText(rawText), maxLength), maxLength);
}
