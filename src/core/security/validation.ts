import { z } from 'zod';
import { sanitizeUserText } from '@/core/security/sanitization';
import { DEFAULT_MAX_REPUTATION_URL_LENGTH } from '@/core/security/url-policy';

export const REPUTATION_PROVIDER_IDS = [
  'google-safe-browsing',
  'urlhaus',
  'virustotal',
  'alienvault-otx',
] as const;
export type ReputationProviderId = (typeof REPUTATION_PROVIDER_IDS)[number];

export const REPUTATION_MAX_URL_LENGTH = DEFAULT_MAX_REPUTATION_URL_LENGTH;

export const urlInputSchema = z
  .string()
  .transform((val) => sanitizeUserText(val).trim())
  .refine((val) => val.length >= 4, {
    message: 'Enter a valid URL (at least 4 characters).',
  })
  .refine((val) => val.length <= REPUTATION_MAX_URL_LENGTH, {
    message: `URL cannot exceed ${REPUTATION_MAX_URL_LENGTH.toLocaleString('en-US')} characters.`,
  })
  .refine((val) => !/\s/.test(val), {
    message: 'URL cannot contain spaces or line breaks. Use the Unified Scanner for multi-word messages.',
  });

export const reputationRequestSchema = z.object({
  url: urlInputSchema,
  providers: z
    .array(z.enum(REPUTATION_PROVIDER_IDS))
    .min(1, 'Select at least one threat intelligence provider.')
    .max(REPUTATION_PROVIDER_IDS.length)
    .optional()
    .default(['google-safe-browsing', 'urlhaus']),
  consent: z.boolean().refine((val) => val === true, {
    message: 'Explicit user consent is required before external threat intelligence lookups.',
  }),
});

export type ValidatedReputationRequest = z.infer<typeof reputationRequestSchema>;
