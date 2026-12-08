import { z } from 'zod';

export const CONTACT_CATEGORIES = [
  { value: 'scam-report', label: 'Report a Scam or Suspicious Campaign' },
  { value: 'false-positive', label: 'Flag a Scanner False Positive / Feedback' },
  { value: 'privacy-request', label: 'Privacy & Data Rights Inquiry' },
  { value: 'general-support', label: 'General Support & Accessibility' },
] as const;

export const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your full name (at least 2 characters).')
    .max(80, 'Name cannot exceed 80 characters.'),
  email: z
    .string()
    .trim()
    .min(1, 'Please enter a valid email address.')
    .email('Enter a valid email address (for example, name@example.com).')
    .max(120, 'Email address is too long.'),
  category: z.enum(['scam-report', 'false-positive', 'privacy-request', 'general-support'], {
    error: 'Please select an inquiry category.',
  }),
  subject: z
    .string()
    .trim()
    .min(4, 'Subject must be at least 4 characters.')
    .max(120, 'Subject cannot exceed 120 characters.'),
  message: z
    .string()
    .trim()
    .min(15, 'Please provide at least 15 characters describing your inquiry.')
    .max(2000, 'Message cannot exceed 2,000 characters.'),
  consent: z.boolean().refine((val) => val === true, {
    message: 'You must acknowledge the Privacy Policy and Terms before submitting.',
  }),
  website: z.string().max(0).optional(),
});

export type ContactFormValues = z.infer<typeof contactFormSchema>;
