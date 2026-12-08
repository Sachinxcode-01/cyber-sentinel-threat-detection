import type { ExtractedUrlSpan } from '@/core/detection/types';
import { PROCESSING_LIMITS } from '@/core/security/processing-limits';

const MAX_EXTRACTED_URLS = PROCESSING_LIMITS.maxEmbeddedUrls;

// Bounded linear patterns: explicit schemes (including defanged hxxp/hxxps), dangerous schemes,
// www.* links, or bare domains with known path/query/port.
const URL_EXTRACTION_RE =
  /\b(?:(?:https?|hxxps?|ftp):\/\/(?:\[[0-9a-fA-F:.%]+\][^\s<>"'`)\]}]*|[^\s<>"'`)\]}]+)|(?:javascript|data|vbscript|intent|file|blob):[^\s<>"'`]+|www\.[a-z0-9-]+(?:\.[a-z0-9-]+)+(?::\d{1,5})?(?:\/[^\s<>"'`)\]}]*)?|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|in|org|net|io|co|xyz|top|app|gov|edu|info|biz|me|ly|cc|gg|tk|ml|ga|cf|gq|click|buzz|vip|icu|support|work|example)(?::\d{1,5})?(?:\/[^\s<>"'`)\]}]*)?)/gi;

const TRAILING_PUNCT_RE = /[.,;:!?'"]+$/;

/**
 * Extracts bounded URLs and their exact character offsets from the original sanitized text.
 * Never fetches, navigates, or resolves remote hosts.
 */
export function extractUrlsWithSpans(original: string): ExtractedUrlSpan[] {
  const spans: ExtractedUrlSpan[] = [];
  const seen = new Set<string>();
  URL_EXTRACTION_RE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = URL_EXTRACTION_RE.exec(original)) !== null) {
    if (spans.length >= MAX_EXTRACTED_URLS) break;

    let raw = match[0];
    raw = raw.replace(TRAILING_PUNCT_RE, '');
    if (raw.length < 4) continue;

    // Avoid matching email addresses as bare domain URLs when preceded by '@'
    const charBefore = match.index > 0 ? original[match.index - 1] : '';
    if (charBefore === '@' && !/^(https?|hxxps?|javascript|data|vbscript):/i.test(raw)) {
      continue;
    }

    const startIndex = match.index;
    const endIndex = match.index + raw.length;
    const dedupeKey = `${raw.toLowerCase()}@${startIndex}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    spans.push({
      raw,
      startIndex,
      endIndex,
    });
  }

  return spans;
}
