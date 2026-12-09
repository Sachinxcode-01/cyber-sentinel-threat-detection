import { z } from 'zod';
import type { InputType, RiskLevel, ScanResult, ThreatCategory } from '@/core/detection/types';
import { redactSensitiveText } from '@/core/security/redaction';
import { defangPreviewText } from '@/core/security/safe-url';

export const inputTypeSchema = z.enum(['text', 'url', 'apk', 'mixed']);
export const riskLevelSchema = z.enum(['low', 'caution', 'suspicious', 'high', 'critical']);
export const threatCategorySchema = z.enum([
  'phishing',
  'deceptive-url',
  'digital-arrest',
  'malicious-application',
  'financial-fraud',
  'social-engineering',
  'unknown',
]);

export const persistScanRequestSchema = z.object({
  scanId: z.string().trim().min(1).max(128),
  engineVersion: z.string().trim().min(1).max(64).optional(),
  rulesVersion: z.string().trim().min(1).max(64).optional(),
  inputType: inputTypeSchema,
  riskScore: z.number().int().min(0).max(100),
  riskLevel: riskLevelSchema,
  categories: z.array(threatCategorySchema).max(12),
  findingsCount: z.number().int().min(0).max(200),
  analyzedContentPreview: z.string().trim().min(1).max(1000),
  extractedUrls: z.array(z.string().max(512)).max(25).optional().default([]),
  explanations: z.array(z.string().max(400)).max(20).optional().default([]),
  analyzedAt: z.string().datetime({ offset: true }).optional(),
});

export type PersistScanRequest = z.infer<typeof persistScanRequestSchema>;

export interface ScanHistoryRecord {
  id: string;
  scanId: string;
  inputType: InputType;
  riskScore: number;
  riskLevel: RiskLevel;
  categories: ThreatCategory[];
  findingsCount: number;
  analyzedContentPreview: string;
  summaryPayload: {
    engineVersion?: string;
    rulesVersion?: string;
    extractedUrls?: string[];
    explanations?: string[];
  };
  analyzedAt: string;
}

export function sanitizePreviewForStorage(rawPreview: string): string {
  const redacted = redactSensitiveText(rawPreview);
  const defanged = defangPreviewText(redacted, 500);
  return defanged.trim().slice(0, 500) || '[REDACTED]';
}

export function buildPersistScanPayload(result: ScanResult): PersistScanRequest {
  return {
    scanId: result.scanId,
    engineVersion: result.engineVersion,
    rulesVersion: result.rulesVersion,
    inputType: result.inputType,
    riskScore: Math.round(result.riskScore),
    riskLevel: result.riskLevel,
    categories: result.categories,
    findingsCount: result.findings.length,
    analyzedContentPreview: sanitizePreviewForStorage(result.analyzedContentPreview),
    extractedUrls: result.extractedUrls.slice(0, 25).map((u) => defangPreviewText(redactSensitiveText(u), 512)),
    explanations: (result.explanations ?? []).slice(0, 20).map((e) => redactSensitiveText(e).slice(0, 400)),
    analyzedAt: result.analyzedAt,
  };
}
