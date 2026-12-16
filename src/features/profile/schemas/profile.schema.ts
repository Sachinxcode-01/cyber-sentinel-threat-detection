import { z } from 'zod';
import {
  AVATAR_GENDER_OPTIONS,
  INKFOLK_STYLE_IDS,
} from '@/features/profile/lib/avatar';

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters.')
    .max(120, 'Display name cannot exceed 120 characters.'),
  avatarStyle: z.enum(INKFOLK_STYLE_IDS).optional(),
  avatarGender: z.enum(AVATAR_GENDER_OPTIONS).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
