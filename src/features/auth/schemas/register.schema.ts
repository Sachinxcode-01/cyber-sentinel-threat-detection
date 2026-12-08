import { z } from 'zod';
import { AUTH_CONFIG } from '@/config/auth.config';

export const passwordPolicySchema = z
  .string()
  .min(
    AUTH_CONFIG.minPasswordLength,
    `Password must be at least ${AUTH_CONFIG.minPasswordLength} characters long.`,
  )
  .max(
    AUTH_CONFIG.maxPasswordLength,
    `Password cannot exceed ${AUTH_CONFIG.maxPasswordLength} characters.`,
  )
  .refine((val) => val.trim().length > 0, {
    message: 'Password cannot consist solely of whitespace.',
  });

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Enter your full name (at least 2 characters).')
      .max(120, 'Name cannot exceed 120 characters.'),
    email: z
      .string()
      .trim()
      .min(1, 'Enter your email address.')
      .max(254, 'Email address is too long.')
      .email('Enter a valid email address.'),
    password: passwordPolicySchema,
    confirmPassword: z.string().min(1, 'Confirm your password.'),
    acceptedTerms: z.literal(true, {
      error: 'Acknowledge the Privacy Policy and Terms & Conditions to create an account.',
    }),
    next: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export type RegisterInput = z.infer<typeof registerSchema>;
