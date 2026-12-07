import { classifyInputType } from '@/core/detection/classifier';
import { extractUrlsWithSpans } from '@/core/detection/url-extractor';
import type { ScannerMode } from '@/core/detection/types';
import {
  SCANNER_MAX_LENGTH,
  SCANNER_MIN_LENGTH,
  scannerInputSchema,
  validateScanInput,
} from '@/core/security/input-validation';
import { defangPreviewText } from '@/core/security/safe-url';
import type { DetectedInputFormat, ScannerSubmissionResult } from '@/types/scanner';

export { SCANNER_MAX_LENGTH, SCANNER_MIN_LENGTH, scannerInputSchema };
export type ScannerFormValues = {
  content: string;
  mode: ScannerMode;
};

export function classifyInputFormat(
  cleanInput: string,
  mode: ScannerMode,
): DetectedInputFormat {
  const urls = extractUrlsWithSpans(cleanInput);
  const inputType = classifyInputType(cleanInput, urls, 'auto', mode);
  if (inputType === 'url') return 'url';
  if (mode === 'application' || /\b(\.apk|\.ipa|BIND_ACCESSIBILITY_SERVICE|READ_SMS)\b/i.test(cleanInput)) {
    return 'application-info';
  }
  return 'message';
}

export function validateScannerSubmission(
  rawContent: string,
  mode: ScannerMode = 'unified',
): { success: true; data: ScannerSubmissionResult } | { success: false; error: string } {
  const outcome = validateScanInput(rawContent, mode, 'auto');
  if (!outcome.success) {
    return outcome;
  }

  const clean = outcome.data.content;
  const detectedFormat = classifyInputFormat(clean, mode);

  return {
    success: true,
    data: {
      accepted: true,
      detectedFormat,
      characterCount: clean.length,
      normalizedPreview: defangPreviewText(clean),
      checkedAtIso: new Date().toISOString(),
    },
  };
}
