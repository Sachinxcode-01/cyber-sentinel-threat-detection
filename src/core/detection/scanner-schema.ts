import { z } from 'zod';
import { defangPreviewText, sanitizeUserText } from '@/core/security/input-sanitizer';
import type {
  DetectedInputFormat,
  ScannerMode,
  ScannerSubmissionResult,
} from '@/types/scanner';

export const SCANNER_MAX_LENGTH = 2000;
export const SCANNER_MIN_LENGTH = 4;

export const scannerInputSchema = z.object({
  content: z
    .string()
    .transform((val) => sanitizeUserText(val))
    .refine((val) => val.length >= SCANNER_MIN_LENGTH, {
      message: `Enter at least ${SCANNER_MIN_LENGTH} characters of suspicious text, URL, or app details.`,
    })
    .refine((val) => val.length <= SCANNER_MAX_LENGTH, {
      message: `Input cannot exceed ${SCANNER_MAX_LENGTH} characters.`,
    }),
  mode: z.enum(['unified', 'phishing', 'url', 'digital-arrest', 'application']).default('unified'),
});

export type ScannerFormValues = z.infer<typeof scannerInputSchema>;

const URL_LIKE_RE = /^(https?:\/\/|www\.|[a-z0-9-]+\.(com|in|org|net|io|co|xyz|top|app|gov|edu)\b)/i;
const APP_LIKE_RE = /\b(\.apk|\.ipa|package:|com\.[a-z0-9_]+\.[a-z0-9_]+|sha256:|play\.google\.com|app\s*permission)/i;

export function classifyInputFormat(
  cleanInput: string,
  mode: ScannerMode,
): DetectedInputFormat {
  if (mode === 'url') return 'url';
  if (mode === 'application') return 'application-info';
  if (URL_LIKE_RE.test(cleanInput) && !cleanInput.includes(' ')) {
    return 'url';
  }
  if (APP_LIKE_RE.test(cleanInput)) {
    return 'application-info';
  }
  return 'message';
}

/**
 * Validates scanner input locally in Phase 01 without storing submissions,
 * without fetching remote URLs, and without fabricating risk scores.
 */
export function validateScannerSubmission(
  rawContent: string,
  mode: ScannerMode = 'unified',
): { success: true; data: ScannerSubmissionResult } | { success: false; error: string } {
  const parsed = scannerInputSchema.safeParse({ content: rawContent, mode });
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid scanner input.';
    return { success: false, error: firstIssue };
  }

  const clean = parsed.data.content;
  const detectedFormat = classifyInputFormat(clean, mode);

  return {
    success: true,
    data: {
      accepted: true,
      detectedFormat,
      characterCount: clean.length,
      normalizedPreview: defangPreviewText(clean),
      phaseNotice:
        'Input validated locally. Automated threat detection engine is pending implementation in Phase 02 — no risk score generated and no data stored or fetched.',
      checkedAtIso: new Date().toISOString(),
    },
  };
}
