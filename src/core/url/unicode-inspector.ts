import type { UnicodeConfusableMatch, UnicodeInspectionResult } from '@/core/url/types';

// RFC 3492 Punycode constants
const BASE = 36;
const TMIN = 1;
const TMAX = 26;
const SKEW = 38;
const DAMP = 700;
const INITIAL_BIAS = 72;
const INITIAL_N = 128;

function decodeDigit(cp: number): number {
  if (cp - 48 < 10) return cp - 22; // 0-9 -> 26-35
  if (cp - 65 < 26) return cp - 65; // A-Z -> 0-25
  if (cp - 97 < 26) return cp - 97; // a-z -> 0-25
  return BASE;
}

function adaptBias(delta: number, numPoints: number, firstTime: boolean): number {
  let d = firstTime ? Math.floor(delta / DAMP) : delta >> 1;
  d += Math.floor(d / numPoints);
  let k = 0;
  while (d > ((BASE - TMIN) * TMAX) >> 1) {
    d = Math.floor(d / (BASE - TMIN));
    k += BASE;
  }
  return k + Math.floor(((BASE - TMIN + 1) * d) / (d + SKEW));
}

export function decodePunycodeLabel(label: string): string {
  const lower = label.toLowerCase();
  if (!lower.startsWith('xn--')) return label;
  const input = lower.slice(4);
  const delim = input.lastIndexOf('-');
  const output: number[] = [];

  if (delim > 0) {
    for (let j = 0; j < delim; j++) {
      output.push(input.charCodeAt(j));
    }
  }

  let n = INITIAL_N;
  let i = 0;
  let bias = INITIAL_BIAS;
  let idx = delim > 0 ? delim + 1 : 0;

  while (idx < input.length) {
    const oldi = i;
    let w = 1;
    for (let k = BASE; ; k += BASE) {
      if (idx >= input.length) return label; // malformed punycode fallback
      const digit = decodeDigit(input.charCodeAt(idx++));
      if (digit >= BASE) return label;
      i += digit * w;
      const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
      if (digit < t) break;
      w *= BASE - t;
    }
    const outLen = output.length + 1;
    bias = adaptBias(i - oldi, outLen, oldi === 0);
    n += Math.floor(i / outLen);
    i %= outLen;
    output.splice(i, 0, n);
    i += 1;
  }

  try {
    return String.fromCodePoint(...output);
  } catch {
    return label;
  }
}

export function decodeHostnameToUnicode(asciiHostname: string): string {
  if (!asciiHostname) return asciiHostname;
  return asciiHostname
    .split('.')
    .map((lbl) => (lbl.toLowerCase().startsWith('xn--') ? decodePunycodeLabel(lbl) : lbl))
    .join('.');
}

// Curated UTS #39 confusable characters commonly seen in phishing/homograph domains
const UTS39_CONFUSABLE_CHARS: Record<string, { ascii: string; script: string }> = {
  // Cyrillic
  '\u0430': { ascii: 'a', script: 'Cyrillic' },
  '\u0410': { ascii: 'A', script: 'Cyrillic' },
  '\u0432': { ascii: 'b', script: 'Cyrillic' },
  '\u0412': { ascii: 'B', script: 'Cyrillic' },
  '\u0441': { ascii: 'c', script: 'Cyrillic' },
  '\u0421': { ascii: 'C', script: 'Cyrillic' },
  '\u0435': { ascii: 'e', script: 'Cyrillic' },
  '\u0415': { ascii: 'E', script: 'Cyrillic' },
  '\u0455': { ascii: 's', script: 'Cyrillic' },
  '\u0405': { ascii: 'S', script: 'Cyrillic' },
  '\u0456': { ascii: 'i', script: 'Cyrillic' },
  '\u0406': { ascii: 'I', script: 'Cyrillic' },
  '\u0458': { ascii: 'j', script: 'Cyrillic' },
  '\u0408': { ascii: 'J', script: 'Cyrillic' },
  '\u043A': { ascii: 'k', script: 'Cyrillic' },
  '\u041A': { ascii: 'K', script: 'Cyrillic' },
  '\u043C': { ascii: 'm', script: 'Cyrillic' },
  '\u041C': { ascii: 'M', script: 'Cyrillic' },
  '\u043D': { ascii: 'h', script: 'Cyrillic' },
  '\u041D': { ascii: 'H', script: 'Cyrillic' },
  '\u043E': { ascii: 'o', script: 'Cyrillic' },
  '\u041E': { ascii: 'O', script: 'Cyrillic' },
  '\u0440': { ascii: 'p', script: 'Cyrillic' },
  '\u0420': { ascii: 'P', script: 'Cyrillic' },
  '\u0442': { ascii: 't', script: 'Cyrillic' },
  '\u0422': { ascii: 'T', script: 'Cyrillic' },
  '\u0443': { ascii: 'y', script: 'Cyrillic' },
  '\u0423': { ascii: 'Y', script: 'Cyrillic' },
  '\u0445': { ascii: 'x', script: 'Cyrillic' },
  '\u0425': { ascii: 'X', script: 'Cyrillic' },
  '\u04BB': { ascii: 'h', script: 'Cyrillic' },
  '\u0501': { ascii: 'd', script: 'Cyrillic' },
  '\u051B': { ascii: 'q', script: 'Cyrillic' },
  '\u051D': { ascii: 'w', script: 'Cyrillic' },
  // Greek
  '\u03B1': { ascii: 'a', script: 'Greek' },
  '\u0391': { ascii: 'A', script: 'Greek' },
  '\u03B2': { ascii: 'b', script: 'Greek' },
  '\u0392': { ascii: 'B', script: 'Greek' },
  '\u03B5': { ascii: 'e', script: 'Greek' },
  '\u0395': { ascii: 'E', script: 'Greek' },
  '\u03B9': { ascii: 'i', script: 'Greek' },
  '\u0399': { ascii: 'I', script: 'Greek' },
  '\u03BA': { ascii: 'k', script: 'Greek' },
  '\u039A': { ascii: 'K', script: 'Greek' },
  '\u03BD': { ascii: 'v', script: 'Greek' },
  '\u03BF': { ascii: 'o', script: 'Greek' },
  '\u039F': { ascii: 'O', script: 'Greek' },
  '\u03C1': { ascii: 'p', script: 'Greek' },
  '\u03A1': { ascii: 'P', script: 'Greek' },
  '\u03C4': { ascii: 't', script: 'Greek' },
  '\u03A4': { ascii: 'T', script: 'Greek' },
  '\u03C5': { ascii: 'u', script: 'Greek' },
  '\u03C7': { ascii: 'x', script: 'Greek' },
  // Latin Extended / IPA lookalikes
  '\u0131': { ascii: 'i', script: 'Latin-Extended' }, // dotless i
  '\u0261': { ascii: 'g', script: 'Latin-Extended' },
  '\u1D04': { ascii: 'c', script: 'Latin-Extended' },
  '\u026A': { ascii: 'i', script: 'Latin-Extended' },
  '\uFF21': { ascii: 'A', script: 'Fullwidth' },
  '\uFF41': { ascii: 'a', script: 'Fullwidth' },
  '\uFF45': { ascii: 'e', script: 'Fullwidth' },
  '\uFF49': { ascii: 'i', script: 'Fullwidth' },
  '\uFF4F': { ascii: 'o', script: 'Fullwidth' },
};

const INVISIBLE_CHAR_RE = /[\u200B-\u200D\uFEFF\u00AD\u034F\u061C\u180E]/;
const BIDI_CHAR_RE = /[\u202A-\u202E\u2066-\u2069]/;

function detectCharScript(cp: number): string {
  if ((cp >= 0x0041 && cp <= 0x005a) || (cp >= 0x0061 && cp <= 0x007a)) return 'Latin';
  if ((cp >= 0x00c0 && cp <= 0x024f) || (cp >= 0x1e00 && cp <= 0x1eff)) return 'Latin';
  if (cp >= 0x0400 && cp <= 0x052f) return 'Cyrillic';
  if (cp >= 0x0370 && cp <= 0x03ff) return 'Greek';
  if (cp >= 0x0600 && cp <= 0x06ff) return 'Arabic';
  if (cp >= 0x0900 && cp <= 0x097f) return 'Devanagari';
  if (cp >= 0x4e00 && cp <= 0x9fff) return 'Han';
  if (cp >= 0x3040 && cp <= 0x30ff) return 'Kana';
  if (cp >= 0x0030 && cp <= 0x0039) return 'Common';
  if (cp === 0x002d || cp === 0x002e || cp === 0x005f) return 'Common';
  if (cp >= 0xff00 && cp <= 0xffef) return 'Fullwidth';
  return 'Other';
}

export function skeletonizeLabel(label: string): string {
  let out = '';
  for (const ch of label) {
    const conf = UTS39_CONFUSABLE_CHARS[ch];
    if (conf) {
      out += conf.ascii.toLowerCase();
    } else {
      const stripped = ch
        .normalize('NFKC')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      out += stripped;
    }
  }
  return out;
}

/**
 * Defensive Unicode & IDN homograph inspection aligned with Unicode UTS #39 concepts.
 * Supports legitimate single-script IDNs without marking all non-ASCII domains malicious.
 */
export function inspectUnicodeHostname(
  asciiHostname: string,
  rawHostnameInput?: string,
): UnicodeInspectionResult {
  const unicodeHostname = decodeHostnameToUnicode(asciiHostname);
  const rawInput = rawHostnameInput ?? unicodeHostname;
  const isPunycode = asciiHostname.toLowerCase().includes('xn--');
  const hasNonAscii = /[^\x00-\x7F]/.test(unicodeHostname) || /[^\x00-\x7F]/.test(rawInput);

  const hasInvisibleChars = INVISIBLE_CHAR_RE.test(rawInput) || INVISIBLE_CHAR_RE.test(unicodeHostname);
  const hasBidiChars = BIDI_CHAR_RE.test(rawInput) || BIDI_CHAR_RE.test(unicodeHostname);

  const scriptsSet = new Set<string>();
  const mixedScriptLabels: string[] = [];
  const confusableMatches: UnicodeConfusableMatch[] = [];
  const seenConfusable = new Set<string>();

  const labels = unicodeHostname.split('.').filter(Boolean);
  for (const label of labels) {
    const labelScripts = new Set<string>();
    for (const ch of label) {
      const cp = ch.codePointAt(0);
      if (cp === undefined) continue;
      const script = detectCharScript(cp);
      if (script !== 'Common') {
        scriptsSet.add(script);
        labelScripts.add(script);
      }

      const conf = UTS39_CONFUSABLE_CHARS[ch];
      if (conf) {
        const key = `${label}:${ch}`;
        if (!seenConfusable.has(key)) {
          seenConfusable.add(key);
          confusableMatches.push({
            character: ch,
            codePoint: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
            script: conf.script,
            lookalikeAscii: conf.ascii,
            label,
          });
        }
      }
    }

    if (labelScripts.size > 1) {
      mixedScriptLabels.push(label);
    }
  }

  const hasMixedScriptLabels = mixedScriptLabels.length > 0;
  const warnings: string[] = [];

  if (hasBidiChars) {
    warnings.push('Bidirectional control characters detected in hostname');
  }
  if (hasInvisibleChars) {
    warnings.push('Zero-width or invisible characters detected in hostname');
  }
  if (hasMixedScriptLabels) {
    warnings.push(
      `Mixed-script domain label detected (${mixedScriptLabels.join(', ')}) — high homograph risk`,
    );
  }
  if (confusableMatches.length > 0) {
    warnings.push(
      `Visually confusable characters detected (${confusableMatches
        .slice(0, 4)
        .map((m) => `${m.character} (${m.codePoint}) ≈ '${m.lookalikeAscii}'`)
        .join(', ')})`,
    );
  }
  if (isPunycode && !hasMixedScriptLabels && confusableMatches.length === 0) {
    warnings.push(
      'Internationalized Domain Name (Punycode xn--) — verify script matches expected organization',
    );
  }

  let explanation: string | null = null;
  if (hasMixedScriptLabels || confusableMatches.length > 0 || hasBidiChars || hasInvisibleChars) {
    explanation =
      'Hostname mixes scripts or uses characters visually similar to Latin letters, which can disguise an unrelated domain as a trusted brand.';
  } else if (isPunycode) {
    explanation =
      'Hostname uses Punycode IDN encoding. Legitimate multilingual domains use IDNs, so verify the decoded label carefully without assuming malice.';
  }

  return {
    asciiHostname,
    unicodeHostname,
    isPunycode,
    hasNonAscii,
    scriptsDetected: Array.from(scriptsSet),
    hasMixedScriptLabels,
    mixedScriptLabels,
    hasInvisibleChars,
    hasBidiChars,
    confusableMatches,
    warnings,
    explanation,
  };
}
