import type { NormalizedTextResult } from '@/core/detection/types';

const ZERO_WIDTH_RE = /[\u200B-\u200D\uFEFF\u00AD\u034F\u061C\u180E]/;

/**
 * Common visually deceptive homoglyph characters (Cyrillic, Greek, fullwidth)
 * mapped to ASCII equivalents for normalized rule matching only.
 * Original input is always preserved separately.
 */
const CONFUSABLE_MAP: Record<string, string> = {
  // Cyrillic
  '\u0430': 'a', '\u0410': 'a',
  '\u0432': 'b', '\u0412': 'b',
  '\u0441': 'c', '\u0421': 'c',
  '\u0435': 'e', '\u0415': 'e',
  '\u0456': 'i', '\u0406': 'i',
  '\u0458': 'j', '\u0408': 'j',
  '\u043A': 'k', '\u041A': 'k',
  '\u043C': 'm', '\u041C': 'm',
  '\u043D': 'h', '\u041D': 'h',
  '\u043E': 'o', '\u041E': 'o',
  '\u0440': 'p', '\u0420': 'p',
  '\u0455': 's', '\u0405': 's',
  '\u0442': 't', '\u0422': 't',
  '\u0445': 'x', '\u0425': 'x',
  '\u0443': 'y', '\u0423': 'y',
  // Greek
  '\u03B1': 'a', '\u0391': 'a',
  '\u03B2': 'b', '\u0392': 'b',
  '\u03B5': 'e', '\u0395': 'e',
  '\u03B9': 'i', '\u0399': 'i',
  '\u03BA': 'k', '\u039A': 'k',
  '\u03BF': 'o', '\u039F': 'o',
  '\u03C1': 'p', '\u03A1': 'p',
  '\u03C4': 't', '\u03A4': 't',
};

function mapConfusableChar(ch: string): string {
  if (ch in CONFUSABLE_MAP) {
    return CONFUSABLE_MAP[ch] ?? ch;
  }
  const nfkc = ch.normalize('NFKC');
  // Strip combining diacritical marks after NFD decomposition for spoofed accents
  const stripped = nfkc.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return stripped.toLowerCase();
}

/**
 * Safely normalizes text for deterministic rule evaluation while maintaining
 * an exact character-level offset map back to the unmodified `original` string.
 * Never executes or interprets HTML/scripts and operates in bounded O(N) time.
 */
export function normalizeTextForDetection(original: string): NormalizedTextResult {
  const chars: string[] = [];
  const offsetMap: Array<[number, number]> = [];
  let lastWasSpace = false;
  let i = 0;

  while (i < original.length) {
    const code = original.codePointAt(i) ?? 0;
    const step = code > 0xffff ? 2 : 1;
    const rawChar = original.slice(i, i + step);
    const spanStart = i;
    const spanEnd = i + step;

    // Skip zero-width/invisible obfuscation characters while preserving original indices
    if (ZERO_WIDTH_RE.test(rawChar)) {
      i = spanEnd;
      continue;
    }

    // Safely neutralize simple HTML-like tags (<tag ...>) as a single space separator
    if (rawChar === '<') {
      const closeIdx = original.indexOf('>', i + 1);
      if (closeIdx !== -1 && closeIdx - i <= 80 && /^[a-zA-Z/!]/.test(original[i + 1] ?? '')) {
        if (!lastWasSpace && chars.length > 0) {
          chars.push(' ');
          offsetMap.push([i, closeIdx + 1]);
          lastWasSpace = true;
        }
        i = closeIdx + 1;
        continue;
      }
    }

    // Collapse repeated whitespace and line breaks into a single space
    if (/\s/.test(rawChar)) {
      if (!lastWasSpace && chars.length > 0) {
        chars.push(' ');
        offsetMap.push([spanStart, spanEnd]);
        lastWasSpace = true;
      }
      i = spanEnd;
      continue;
    }

    lastWasSpace = false;
    const mapped = mapConfusableChar(rawChar);
    for (let k = 0; k < mapped.length; k++) {
      const mChar = mapped[k];
      if (!mChar) continue;
      chars.push(mChar);
      offsetMap.push([spanStart, spanEnd]);
    }

    i = spanEnd;
  }

  // Trim trailing collapsed space if present
  if (chars.length > 0 && chars[chars.length - 1] === ' ') {
    chars.pop();
    offsetMap.pop();
  }

  return {
    original,
    normalized: chars.join(''),
    offsetMap,
  };
}

/**
 * Resolves a [normStart, normEnd) slice in normalized text back to [origStart, origEnd)
 * in the original text for safe evidence highlighting.
 */
export function mapNormalizedRangeToOriginal(
  offsetMap: Array<[number, number]>,
  normStart: number,
  normEnd: number,
  originalLength: number,
): { startIndex: number; endIndex: number } {
  if (offsetMap.length === 0 || normStart < 0 || normEnd <= normStart) {
    return { startIndex: 0, endIndex: 0 };
  }
  const safeStartIdx = Math.min(normStart, offsetMap.length - 1);
  const safeEndIdx = Math.min(Math.max(normStart, normEnd - 1), offsetMap.length - 1);
  const startPair = offsetMap[safeStartIdx];
  const endPair = offsetMap[safeEndIdx];
  const startIndex = startPair ? startPair[0] : 0;
  const endIndex = endPair ? Math.min(originalLength, endPair[1]) : originalLength;
  return { startIndex, endIndex };
}
