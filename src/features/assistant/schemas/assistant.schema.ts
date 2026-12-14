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

export const assistantContextScopeSchema = z
  .enum([
    'current-page',
    'current-assessment',
    'saved-reports',
    'scan-history',
    'personal-analytics',
    'general',
  ])
  .optional()
  .default('current-page');

export const assistantPageContextSchema = z
  .object({
    pathname: z.string().trim().max(120),
    pageTitle: z.string().trim().max(120),
    section: z.string().trim().max(80).optional(),
    summary: z.string().trim().max(300).optional(),
  })
  .optional();

export const assistantScanContextSchema = z
  .object({
    scanId: z.string().trim().max(64).optional(),
    inputType: z.enum(['text', 'url', 'apk', 'mixed']).optional(),
    riskScore: z.number().int().min(0).max(100),
    riskLevel: z.enum(['low', 'caution', 'suspicious', 'high', 'critical']),
    categories: z.array(z.string().max(48)).max(8),
    findingsCount: z.number().int().min(0).max(200),
    topIndicators: z.array(z.string().max(180)).max(6).optional(),
    defangedUrls: z.array(z.string().max(240)).max(6).optional(),
  })
  .optional();

export const assistantHistorySummaryItemSchema = z.object({
  scanId: z.string().trim().max(64),
  inputType: z.string().trim().max(24),
  riskScore: z.number().min(0).max(100),
  riskLevel: z.string().trim().max(24),
  categories: z.array(z.string().max(48)).max(6),
  preview: z.string().trim().max(240),
});

export const assistantAnalyticsSummarySchema = z
  .object({
    totalScans: z.number().int().min(0).max(10000),
    highRiskCount: z.number().int().min(0).max(10000),
    averageRiskScore: z.number().min(0).max(100),
    dataMode: z.enum(['live', 'sample']),
  })
  .optional();

export const assistantAttachmentSchema = z.object({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(140),
  kind: z.enum(['image', 'document']),
  mimeType: z.enum([
    'image/png',
    'image/jpeg',
    'image/webp',
    'text/plain',
    'text/csv',
    'text/markdown',
    'application/json',
    'message/rfc822',
  ]),
  sizeBytes: z.number().int().min(0).max(5 * 1024 * 1024),
  textExcerpt: z.string().max(ASSISTANT_LIMITS.maxTextAttachmentLength).optional(),
  imageDataUrl: z
    .string()
    .max(ASSISTANT_LIMITS.maxImageAttachmentDataUrlLength)
    .refine(
      (v) => /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v),
      'Unsupported or malformed image attachment payload.',
    )
    .optional(),
});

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
    preferredModel: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9._:/-]{1,80}$/, 'Invalid model identifier.')
      .optional(),
    consent: z.boolean().optional().default(false),
    stream: z.boolean().optional().default(false),
    temporaryChat: z.boolean().optional().default(false),
    contextScope: assistantContextScopeSchema,
    pageContext: assistantPageContextSchema,
    scanContext: assistantScanContextSchema,
    historySummaries: z.array(assistantHistorySummaryItemSchema).max(10).optional(),
    analyticsSummary: assistantAnalyticsSummarySchema,
    attachments: z
      .array(assistantAttachmentSchema)
      .max(ASSISTANT_LIMITS.maxAttachmentsPerRequest)
      .optional(),
  })
  .refine((data) => data.messages[data.messages.length - 1]?.role === 'user', {
    path: ['messages'],
    message: 'The latest message must come from the user.',
  });

export type AssistantRequest = z.infer<typeof assistantRequestSchema>;
export type AssistantChatMessage = z.infer<typeof assistantMessageSchema>;
export type AssistantContextScope = z.infer<typeof assistantContextScopeSchema>;
export type AssistantPageContext = z.infer<typeof assistantPageContextSchema>;
export type AssistantScanContext = z.infer<typeof assistantScanContextSchema>;
export type AssistantAttachmentInput = z.infer<typeof assistantAttachmentSchema>;
