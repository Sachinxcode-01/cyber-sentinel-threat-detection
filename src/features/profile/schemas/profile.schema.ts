import { z } from 'zod';

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters.')
    .max(120, 'Display name cannot exceed 120 characters.'),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
