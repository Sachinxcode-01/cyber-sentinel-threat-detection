/**
 * OCR language registry (§12).
 *
 * Separates OCR-reading languages from threat-analysis languages:
 * - OCR languages: eng, hin, kan (Tesseract traineddata).
 * - Threat-analysis language coverage in the existing engine is primarily
 *   English plus limited Hindi/Hinglish patterns (Phase 12 adds full
 *   multilingual semantic detection).
 */

export type OcrLanguageCode = 'eng' | 'hin' | 'kan';

export interface OcrLanguageInfo {
  code: OcrLanguageCode;
  label: string;
  nativeLabel: string;
  script: string;
  /** Whether the cybersecurity detection engine understands this language. */
  detectionSupport: 'full' | 'partial' | 'unsupported';
  detectionNote: string;
}

export const OCR_LANGUAGES: readonly OcrLanguageInfo[] = [
  {
    code: 'eng',
    label: 'English',
    nativeLabel: 'English',
    script: 'Latin',
    detectionSupport: 'full',
    detectionNote: 'Full threat-pattern coverage in the Phase 02–07 detection engine.',
  },
  {
    code: 'hin',
    label: 'Hindi (Devanagari)',
    nativeLabel: 'हिन्दी',
    script: 'Devanagari',
    detectionSupport: 'partial',
    detectionNote:
      'Limited Hindi/Hinglish coercion patterns are supported. Full Hindi semantic scam detection arrives in Phase 12.',
  },
  {
    code: 'kan',
    label: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    script: 'Kannada',
    detectionSupport: 'unsupported',
    detectionNote:
      'OCR can read Kannada text, but the threat engine does not yet analyze Kannada semantics. Review extracted text manually (Phase 12).',
  },
] as const;

export function getOcrLanguage(code: string): OcrLanguageInfo | null {
  return OCR_LANGUAGES.find((l) => l.code === code) ?? null;
}

export function normalizeOcrLanguages(value: unknown): OcrLanguageCode[] {
  if (Array.isArray(value)) {
    const out: OcrLanguageCode[] = [];
    for (const v of value) {
      if (v === 'eng' || v === 'hin' || v === 'kan') out.push(v);
    }
    return out.length > 0 ? out : ['eng'];
  }
  if (typeof value === 'string') {
    const parts = value.split(/[+,\s]+/).filter(Boolean);
    return normalizeOcrLanguages(parts);
  }
  return ['eng'];
}
