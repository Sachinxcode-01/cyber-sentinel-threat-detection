/**
 * OCR text normalization for the detection engine (§14 pipeline).
 *
 * OCR output frequently breaks URLs with inserted spaces, hyphenates words
 * across lines, and interleaves UI chrome noise. This normalizer produces a
 * detection-ready string plus an offset map back to the original OCR text so
 * findings can be attributed to regions. It never invents characters: joins
 * only repair whitespace inserted by line wrapping.
 */

export interface NormalizedOcrText {
  text: string;
  /** Maps each normalized index to [start, end) in the original OCR text. */
  offsetMap: Array<[number, number]>;
  notes: string[];
}

function isUrlChar(ch: string): boolean {
  return /[\w.:/?#\[\]@!$&'()*+,;=%-]/.test(ch);
}

export function normalizeOcrText(raw: string): NormalizedOcrText {
  const notes: string[] = [];
  let out = '';
  const offsetMap: Array<[number, number]> = [];

  const push = (ch: string, start: number, end: number) => {
    out += ch;
    offsetMap.push([start, end]);
  };

  let i = 0;
  while (i < raw.length) {
    const ch = raw[i]!;

    // Hyphenated line break: word-\nword → wordword (keep single token)
    if (ch === '-' && raw[i + 1] === '\n') {
      push('-', i, i + 1);
      i += 2;
      while (i < raw.length && (raw[i] === ' ' || raw[i] === '\t')) i++;
      if (out.length > 0 && /[A-Za-z0-9]/.test(out[out.length - 1]!) && i < raw.length && /[A-Za-z0-9]/.test(raw[i]!)) {
        notes.push('Joined a hyphenated line break.');
      }
      continue;
    }

    // URL wrapped across lines: "hxxps://ex ample.com/path" or split dots.
    // When a whitespace run sits between URL-ish characters and the following
    // token looks like URL continuation, drop the whitespace.
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      const startWs = i;
      while (i < raw.length && /\s/.test(raw[i]!)) i++;
      const prev = out[out.length - 1] ?? '';
      const next = raw[i] ?? '';
      const prevIsUrl = isUrlChar(prev);
      const nextIsUrl = isUrlChar(next);
      const context = out.slice(-24).toLowerCase();
      const looksLikeUrl =
        prevIsUrl &&
        nextIsUrl &&
        (context.includes('http') ||
          context.includes('://') ||
          context.includes('.com') ||
          context.includes('.in') ||
          context.includes('.org') ||
          context.includes('.net') ||
          context.includes('.xyz') ||
          /(^|\s)[a-z0-9-]+\.[a-z]{2,}/.test(context) ||
          // Dot-split token: preceding char is '.' and following is alnum
          prev === '.');
      if (looksLikeUrl && next !== '') {
        notes.push('Rejoined a URL that OCR split with whitespace.');
        continue; // drop whitespace
      }
      // Collapse whitespace runs to a single space (or newline preservation limited).
      if (out.length === 0) continue;
      if (prev === '\n') continue;
      push(raw.slice(startWs, i).includes('\n') ? '\n' : ' ', startWs, i);
      continue;
    }

    // Common OCR confusions inside URL-like tokens are left untouched here;
    // the detection engine's normalizer handles homoglyphs. We only repair
    // the classic 'hxxp' defang artifacts back to http for analysis.
    push(ch, i, i + 1);
    i++;
  }

  // Restore defanged schemes OCR'd from screenshots in a length-preserving
  // way (hxxp→http, hxxps→https, h**p→http) so the offset map stays 1:1.
  let restored = out;
  const schemePatterns: Array<[RegExp, string]> = [
    [/hxxps:\/\//gi, 'https://'],
    [/hxxp:\/\//gi, 'http://'],
    [/h\*\*ps:\/\//gi, 'https://'],
    [/h\*\*p:\/\//gi, 'http://'],
  ];
  let schemeRestored = false;
  for (const [pattern, replacement] of schemePatterns) {
    if (pattern.test(restored)) {
      // Length-preserving: pattern and replacement have identical lengths.
      restored = restored.replace(pattern, () => replacement);
      schemeRestored = true;
    }
    pattern.lastIndex = 0;
  }
  if (schemeRestored) {
    notes.push('Restored defanged URL scheme (hxxp) produced during OCR read.');
    return { text: restored, offsetMap, notes: Array.from(new Set(notes)) };
  }

  return { text: out, offsetMap, notes: Array.from(new Set(notes)) };
}

/** Maps a normalized [start,end) span back to original OCR-text indices. */
export function mapSpanToOriginal(
  normalized: NormalizedOcrText,
  start: number,
  end: number,
): { start: number; end: number } {
  const map = normalized.offsetMap;
  if (map.length === 0) return { start, end };
  const s = map[Math.min(start, map.length - 1)]?.[0] ?? start;
  const eEntry = map[Math.min(Math.max(end - 1, 0), map.length - 1)];
  const e = eEntry ? eEntry[1] : end;
  return { start: s, end: Math.max(e, s) };
}
