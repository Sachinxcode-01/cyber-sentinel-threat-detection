import { z } from 'zod';
import { AUTH_CONFIG } from '@/config/auth.config';

export const emailChangeSchema = z.object({
  newEmail: z
    .string()
    .trim()
    .min(1, 'Enter your new email address.')
    .max(254, 'Email address is too long.')
    .email('Enter a valid email address.'),
});

export const userPreferencesSchema = z.object({
  preferredLanguage: z.enum(['en', 'hi']),
  reducedMotion: z.boolean(),
  notificationsEnabled: z.boolean(),
  externalReputationConsent: z.boolean(),
});

export const accountDeleteSchema = z.object({
  confirmation: z
    .string()
    .trim()
    .refine((val) => val === AUTH_CONFIG.deleteConfirmationPhrase, {
      message: `Type "${AUTH_CONFIG.deleteConfirmationPhrase}" to confirm permanent deletion.`,
    }),
  password: z.string().max(AUTH_CONFIG.maxPasswordLength).optional(),
});

export type EmailChangeInput = z.infer<typeof emailChangeSchema>;
export type UserPreferencesInput = z.infer<typeof userPreferencesSchema>;
export type AccountDeleteInput = z.infer<typeof accountDeleteSchema>;
