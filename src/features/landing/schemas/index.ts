import { z } from 'zod';
import { SCANNER_MAX_LENGTH, SCANNER_MIN_LENGTH } from '@/core/security/input-validation';

export const landingDemoInputSchema = z.object({
  content: z
    .string()
    .trim()
    .min(
      SCANNER_MIN_LENGTH,
      `Enter at least ${SCANNER_MIN_LENGTH} characters to run a local assessment.`,
    )
    .max(
      SCANNER_MAX_LENGTH,
      `Demo input cannot exceed ${SCANNER_MAX_LENGTH.toLocaleString('en-US')} characters.`,
    ),
  mode: z
    .enum(['unified', 'phishing', 'email', 'sms', 'whatsapp', 'url', 'digital-arrest', 'application'])
    .default('unified'),
});

export const faqFilterSchema = z.object({
  category: z.enum([
    'All',
    'General',
    'Threat Detection',
    'Privacy',
    'Account and Access',
    'Emergency Assistance',
  ]),
  query: z.string().max(100),
});

export type LandingDemoInput = z.infer<typeof landingDemoInputSchema>;
export type FaqFilterInput = z.infer<typeof faqFilterSchema>;
