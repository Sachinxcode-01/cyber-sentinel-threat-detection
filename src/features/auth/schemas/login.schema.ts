import { z } from 'zod';
import { AUTH_CONFIG } from '@/config/auth.config';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email address.')
    .max(254, 'Email address is too long.')
    .email('Enter a valid email address.'),
  password: z
    .string()
    .min(1, 'Enter your password.')
    .max(AUTH_CONFIG.maxPasswordLength, 'Password exceeds maximum allowed length.'),
  next: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
