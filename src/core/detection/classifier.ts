import type {
  ExtractedUrlSpan,
  InputType,
  InputTypePreference,
  ScannerMode,
} from '@/core/detection/types';
import {
  EDUCATIONAL_CONTEXT_PHRASES,
  PROTECTIVE_GUIDANCE_PHRASES,
} from '@/data/scam-keywords';

export function classifyInputType(
  original: string,
  extractedUrls: ExtractedUrlSpan[],
  preference: InputTypePreference = 'auto',
  mode: ScannerMode = 'unified',
): InputType {
  if (preference !== 'auto') {
    return preference;
  }

  const trimmed = original.trim();
  if (extractedUrls.length === 0) {
    return mode === 'url' ? 'url' : 'text';
  }

  // If the submission consists solely (or >85%) of URL(s) with no surrounding prose
  const totalUrlChars = extractedUrls.reduce((sum, u) => sum + u.raw.length, 0);
  if (extractedUrls.length === 1 && totalUrlChars >= trimmed.length * 0.85 && !/\s/.test(trimmed)) {
    return 'url';
  }

  if (extractedUrls.length > 0 && totalUrlChars < trimmed.length * 0.85) {
    return 'mixed';
  }

  return mode === 'url' ? 'url' : 'mixed';
}

export function detectProtectiveGuidance(normalized: string): boolean {
  return PROTECTIVE_GUIDANCE_PHRASES.some((re) => re.test(normalized));
}

export function detectEducationalContext(normalized: string): boolean {
  return EDUCATIONAL_CONTEXT_PHRASES.some((re) => re.test(normalized));
}
