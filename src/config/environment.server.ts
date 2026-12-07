import { randomBytes } from 'node:crypto';
import { z } from 'zod';

const booleanFlagSchema = z
  .string()
  .optional()
  .transform((val) => val?.trim().toLowerCase() === 'true');

const boundedIntSchema = (fallback: number, min: number, max: number) =>
  z
    .string()
    .optional()
    .transform((val) => {
      if (!val || !val.trim()) return fallback;
      const parsed = Number.parseInt(val.trim(), 10);
      if (!Number.isFinite(parsed)) return fallback;
      return Math.max(min, Math.min(max, parsed));
    });

const serverEnvSchema = z.object({
  THREAT_INTELLIGENCE_ENABLED: booleanFlagSchema,
  GOOGLE_SAFE_BROWSING_ENABLED: booleanFlagSchema,
  GOOGLE_SAFE_BROWSING_API_KEY: z
    .string()
    .optional()
    .transform((v) => v?.trim() ?? ''),
  URLHAUS_ENABLED: booleanFlagSchema,
  URLHAUS_AUTH_KEY: z
    .string()
    .optional()
    .transform((v) => v?.trim() ?? ''),
  REPUTATION_REQUEST_TIMEOUT_MS: boundedIntSchema(8000, 1000, 20000),
  REPUTATION_MAX_URL_LENGTH: boundedIntSchema(4096, 256, 16384),
  REPUTATION_MAX_CONCURRENT_REQUESTS: boundedIntSchema(2, 1, 5),
  REPUTATION_CACHE_HMAC_SECRET: z
    .string()
    .optional()
    .transform((v) => v?.trim() ?? ''),
});

export interface ServerIntelligenceEnv {
  threatIntelligenceEnabled: boolean;
  googleSafeBrowsingEnabled: boolean;
  googleSafeBrowsingApiKey: string;
  urlhausEnabled: boolean;
  urlhausAuthKey: string;
  requestTimeoutMs: number;
  maxUrlLength: number;
  maxConcurrentRequests: number;
  cacheHmacSecret: string;
}

const EPHEMERAL_CACHE_SECRET = randomBytes(32).toString('hex');

export function loadServerEnvironment(
  envSource: Record<string, string | undefined> = process.env,
): ServerIntelligenceEnv {
  const parsed = serverEnvSchema.safeParse(envSource);
  if (!parsed.success) {
    return {
      threatIntelligenceEnabled: false,
      googleSafeBrowsingEnabled: false,
      googleSafeBrowsingApiKey: '',
      urlhausEnabled: false,
      urlhausAuthKey: '',
      requestTimeoutMs: 8000,
      maxUrlLength: 4096,
      maxConcurrentRequests: 2,
      cacheHmacSecret: EPHEMERAL_CACHE_SECRET,
    };
  }

  return {
    threatIntelligenceEnabled: parsed.data.THREAT_INTELLIGENCE_ENABLED,
    googleSafeBrowsingEnabled: parsed.data.GOOGLE_SAFE_BROWSING_ENABLED,
    googleSafeBrowsingApiKey: parsed.data.GOOGLE_SAFE_BROWSING_API_KEY,
    urlhausEnabled: parsed.data.URLHAUS_ENABLED,
    urlhausAuthKey: parsed.data.URLHAUS_AUTH_KEY,
    requestTimeoutMs: parsed.data.REPUTATION_REQUEST_TIMEOUT_MS,
    maxUrlLength: parsed.data.REPUTATION_MAX_URL_LENGTH,
    maxConcurrentRequests: parsed.data.REPUTATION_MAX_CONCURRENT_REQUESTS,
    cacheHmacSecret: parsed.data.REPUTATION_CACHE_HMAC_SECRET || EPHEMERAL_CACHE_SECRET,
  };
}
