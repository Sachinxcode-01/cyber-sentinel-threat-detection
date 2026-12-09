import { z } from 'zod';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import { sanitizeUserText } from '@/core/security/sanitization';

export const digitalArrestModeSchema = z.enum([
  'message',
  'transcript',
  'questionnaire',
  'combined',
]);

export const questionnaireAnswerSchema = z.enum(['yes', 'no', 'unknown']);

export const digitalArrestInputSchema = z.object({
  mode: digitalArrestModeSchema,
  messageText: z
    .string()
    .transform((v) => sanitizeUserText(v))
    .refine((v) => v.length <= SCANNER_MAX_LENGTH, {
      message: `Message text cannot exceed ${SCANNER_MAX_LENGTH.toLocaleString('en-US')} characters.`,
    })
    .optional(),
  transcriptText: z
    .string()
    .transform((v) => sanitizeUserText(v))
    .refine((v) => v.length <= SCANNER_MAX_LENGTH, {
      message: `Transcript cannot exceed ${SCANNER_MAX_LENGTH.toLocaleString('en-US')} characters.`,
    })
    .optional(),
  questionnaire: z.record(z.string(), questionnaireAnswerSchema).optional(),
});
