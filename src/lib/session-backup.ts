import { z } from 'zod';
import { sanitizePreviewForStorage } from '@/lib/supabase/history-schema';
import type {
  CookiePreferences,
  MarketingConsentState,
} from '@/stores/compliance-store';
import type { SessionScanEntry } from '@/stores/session-scan.store';
import type {
  DataMode,
  RegionFilter,
  ScanCategoryFilter,
  TimeRangeFilter,
} from '@/types/dashboard';

export const sessionBackupSchema = z.object({
  schemaVersion: z.literal(1),
  exportedAt: z.string().max(40),
  workspace: z.object({
    dataMode: z.enum(['live', 'sample', 'empty']),
    region: z.enum(['Global', 'Asia Pacific', 'India', 'North America', 'Europe']),
    category: z.enum([
      'All Categories',
      'Phishing',
      'Deceptive URLs',
      'Digital Arrest',
      'Malicious Apps',
    ]),
    timeRange: z.enum(['Last 24 Hours', 'Last 7 Days', 'Last 30 Days']),
  }),
  consent: z.object({
    cookiePreferences: z.object({
      essential: z.literal(true),
      preferences: z.boolean(),
      diagnostics: z.boolean(),
    }),
    marketingConsent: z.object({
      optedIn: z.boolean(),
      securityAdvisories: z.boolean(),
      productUpdates: z.boolean(),
      researchBulletins: z.boolean(),
    }),
  }),
  sanitizedScans: z
    .array(
      z.object({
        scanId: z.string().max(64),
        riskLevel: z.enum(['low', 'caution', 'suspicious', 'high', 'critical']),
        riskScore: z.number().min(0).max(100),
        inputType: z.string().max(32),
        categories: z.array(z.string().max(48)).max(12),
        analyzedAt: z.string().max(40),
        analyzedContentPreview: z.string().max(240),
      }),
    )
    .max(50),
});

export type SessionBackupPayload = z.infer<typeof sessionBackupSchema>;

export function buildSessionBackupPayload(params: {
  workspace: {
    dataMode: DataMode;
    region: RegionFilter;
    category: ScanCategoryFilter;
    timeRange: TimeRangeFilter;
  };
  consent: {
    cookiePreferences: CookiePreferences;
    marketingConsent: MarketingConsentState;
  };
  scans: SessionScanEntry[];
}): SessionBackupPayload {
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    workspace: params.workspace,
    consent: {
      cookiePreferences: {
        essential: true,
        preferences: Boolean(params.consent.cookiePreferences.preferences),
        diagnostics: Boolean(params.consent.cookiePreferences.diagnostics),
      },
      marketingConsent: { ...params.consent.marketingConsent },
    },
    sanitizedScans: params.scans.map(({ result }) => ({
      scanId: result.scanId,
      riskLevel: result.riskLevel,
      riskScore: result.riskScore,
      inputType: result.inputType,
      categories: result.categories,
      analyzedAt: result.analyzedAt,
      analyzedContentPreview: sanitizePreviewForStorage(result.analyzedContentPreview).slice(0, 200),
    })),
  };
}

export function parseSessionBackupJson(
  rawJson: string,
): { ok: true; data: SessionBackupPayload } | { ok: false; error: string } {
  if (rawJson.length > 512 * 1024) {
    return { ok: false, error: 'Backup file exceeds the 512 KB maximum size.' };
  }
  try {
    const parsed: unknown = JSON.parse(rawJson);
    const validated = sessionBackupSchema.safeParse(parsed);
    if (!validated.success) {
      return { ok: false, error: 'Invalid CyberSentinel backup schema.' };
    }
    return { ok: true, data: validated.data };
  } catch {
    return { ok: false, error: 'Backup file is not valid JSON.' };
  }
}
