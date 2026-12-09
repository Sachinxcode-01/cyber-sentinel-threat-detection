import { z } from 'zod';
import { PROCESSING_LIMITS } from '@/core/security/processing-limits';
import { sanitizeUserText } from '@/core/security/sanitization';
import type {
  CommunicationChannel,
  InputTypePreference,
  ScannerMode,
} from '@/core/detection/types';

export const SCANNER_MAX_LENGTH = PROCESSING_LIMITS.maxTextChars;
export const SCANNER_MIN_LENGTH = PROCESSING_LIMITS.minTextChars;

export const scannerModeSchema = z.enum([
  'unified',
  'phishing',
  'email',
  'sms',
  'whatsapp',
  'url',
  'digital-arrest',
  'application',
]);

export const communicationChannelSchema = z.enum([
  'email',
  'sms',
  'whatsapp',
  'notification',
  'general-text',
  'unknown',
]);

export const inputTypePreferenceSchema = z.enum(['auto', 'text', 'url', 'apk', 'mixed']);

export const apiInputTypeSchema = z.enum(['text', 'url', 'apk', 'mixed']);

const sanitizedScanContent = z
  .string()
  .transform((val) => sanitizeUserText(val))
  .refine((val) => val.length > 0, {
    message: 'Please enter a suspicious message, URL, or application detail to scan.',
  })
  .refine((val) => val.length >= SCANNER_MIN_LENGTH, {
    message: `Enter at least ${SCANNER_MIN_LENGTH} characters of suspicious text, URL, or app details.`,
  })
  .refine((val) => val.length <= SCANNER_MAX_LENGTH, {
    message: `Input cannot exceed ${SCANNER_MAX_LENGTH.toLocaleString('en-US')} characters.`,
  });

export const scannerInputSchema = z.object({
  content: sanitizedScanContent,
  mode: scannerModeSchema.default('unified'),
  inputType: inputTypePreferenceSchema.default('auto'),
});

export const apiScanRequestSchema = z.object({
  content: sanitizedScanContent,
  inputType: z.union([apiInputTypeSchema, z.literal('auto')]).optional().default('auto'),
  mode: scannerModeSchema.optional().default('unified'),
  channel: communicationChannelSchema.optional(),
  consentExternalIntel: z.boolean().optional().default(false),
});

export interface ValidatedScanRequest {
  content: string;
  mode: ScannerMode;
  inputType: InputTypePreference;
  channel?: CommunicationChannel;
}

export function validateScanInput(
  rawContent: string,
  mode: ScannerMode = 'unified',
  inputType: InputTypePreference = 'auto',
): { success: true; data: ValidatedScanRequest } | { success: false; error: string } {
  const parsed = scannerInputSchema.safeParse({
    content: rawContent,
    mode,
    inputType,
  });
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid scanner input.';
    return { success: false, error: firstIssue };
  }
  return { success: true, data: parsed.data };
}
