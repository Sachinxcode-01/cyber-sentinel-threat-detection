import { z } from 'zod';
import { ASSISTANT_LIMITS } from '@/config/assistant.config';

export const assistantMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z
    .string()
    .trim()
    .min(1, 'Message cannot be empty.')
    .max(
      ASSISTANT_LIMITS.maxMessageLength,
      `Message cannot exceed ${ASSISTANT_LIMITS.maxMessageLength} characters.`,
    ),
});

export const assistantScanContextSchema = z
  .object({
    riskScore: z.number().int().min(0).max(100),
    riskLevel: z.enum(['low', 'caution', 'suspicious', 'high', 'critical']),
    categories: z.array(z.string().max(48)).max(8),
    findingsCount: z.number().int().min(0).max(200),
  })
  .optional();

export const assistantRequestSchema = z
  .object({
    messages: z
      .array(assistantMessageSchema)
      .min(1, 'Enter a security question to continue.')
      .max(
        ASSISTANT_LIMITS.maxMessagesPerRequest,
        `Conversation history is capped at ${ASSISTANT_LIMITS.maxMessagesPerRequest} turns per request.`,
      ),
    preferredProvider: z
      .enum(['auto', 'gemini', 'openai', 'openrouter', 'ollama', 'local'])
      .optional()
      .default('auto'),
    consent: z.boolean().optional().default(false),
    scanContext: assistantScanContextSchema,
  })
  .refine((data) => data.messages[data.messages.length - 1]?.role === 'user', {
    path: ['messages'],
    message: 'The latest message must come from the user.',
  });

export type AssistantRequest = z.infer<typeof assistantRequestSchema>;
export type AssistantChatMessage = z.infer<typeof assistantMessageSchema>;
