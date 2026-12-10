import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { isConfiguredEnvValue, normalizeEnvValue } from '@/config/env-utils';

const optionalSecretSchema = z
  .string()
  .optional()
  .transform((v) => (isConfiguredEnvValue(v) ? normalizeEnvValue(v) : ''));

const booleanFlagSchema = z
  .string()
  .optional()
  .transform((val) => val?.trim().toLowerCase() === 'true');

const defaultTrueBooleanFlagSchema = z
  .string()
  .optional()
  .transform((val) => {
    if (val === undefined || !val.trim()) return true;
    return val.trim().toLowerCase() === 'true';
  });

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
  THREAT_FEEDS_LIVE_ENABLED: defaultTrueBooleanFlagSchema,
  RDAP_LOOKUP_ENABLED: defaultTrueBooleanFlagSchema,
  GOOGLE_SAFE_BROWSING_ENABLED: booleanFlagSchema,
  GOOGLE_SAFE_BROWSING_API_KEY: optionalSecretSchema,
  GOOGLE_SAFE_BROWSING_KEY: optionalSecretSchema,
  URLHAUS_ENABLED: booleanFlagSchema,
  URLHAUS_AUTH_KEY: optionalSecretSchema,
  MALWAREBAZAAR_AUTH_KEY: optionalSecretSchema,
  FILE_REPUTATION_ENABLED: booleanFlagSchema,
  VIRUSTOTAL_ENABLED: booleanFlagSchema,
  VIRUSTOTAL_API_KEY: optionalSecretSchema,
  APK_MAX_FILE_SIZE_MB: boundedIntSchema(50, 1, 100),
  APK_PROCESSING_TIMEOUT_MS: boundedIntSchema(15000, 2000, 60000),
  FILE_REPUTATION_TIMEOUT_MS: boundedIntSchema(8000, 1000, 20000),
  PHISHTANK_API_KEY: optionalSecretSchema,
  ALIENVAULT_OTX_API_KEY: optionalSecretSchema,
  CHAINABUSE_API_KEY: optionalSecretSchema,
  REPUTATION_REQUEST_TIMEOUT_MS: boundedIntSchema(8000, 1000, 20000),
  REPUTATION_MAX_URL_LENGTH: boundedIntSchema(4096, 256, 16384),
  REPUTATION_MAX_CONCURRENT_REQUESTS: boundedIntSchema(2, 1, 5),
  REPUTATION_CACHE_HMAC_SECRET: optionalSecretSchema,
});

export interface ServerIntelligenceEnv {
  threatIntelligenceEnabled: boolean;
  threatFeedsLiveEnabled?: boolean;
  rdapLookupEnabled?: boolean;
  googleSafeBrowsingEnabled: boolean;
  googleSafeBrowsingApiKey: string;
  urlhausEnabled: boolean;
  urlhausAuthKey: string;
  malwarebazaarAuthKey?: string;
  fileReputationEnabled?: boolean;
  virustotalEnabled?: boolean;
  virustotalApiKey?: string;
  apkMaxFileSizeMb?: number;
  apkProcessingTimeoutMs?: number;
  fileReputationTimeoutMs?: number;
  phishtankApiKey?: string;
  alienvaultOtxApiKey?: string;
  chainabuseApiKey?: string;
  requestTimeoutMs: number;
  maxUrlLength: number;
  maxConcurrentRequests: number;
  cacheHmacSecret: string;
}

const EPHEMERAL_CACHE_SECRET = randomBytes(32).toString('hex');

export function loadServerEnvironment(
  envSource: Record<string, string | undefined> = process.env,
): ServerIntelligenceEnv {
  if (typeof window !== 'undefined') {
    throw new Error('environment.server.ts must never be imported in browser bundles.');
  }
  const parsed = serverEnvSchema.safeParse(envSource);
  if (!parsed.success) {
    return {
      threatIntelligenceEnabled: false,
      threatFeedsLiveEnabled: true,
      rdapLookupEnabled: true,
      googleSafeBrowsingEnabled: false,
      googleSafeBrowsingApiKey: '',
      urlhausEnabled: false,
      urlhausAuthKey: '',
      malwarebazaarAuthKey: '',
      fileReputationEnabled: false,
      virustotalEnabled: false,
      virustotalApiKey: '',
      apkMaxFileSizeMb: 50,
      apkProcessingTimeoutMs: 15000,
      fileReputationTimeoutMs: 8000,
      phishtankApiKey: '',
      alienvaultOtxApiKey: '',
      chainabuseApiKey: '',
      requestTimeoutMs: 8000,
      maxUrlLength: 4096,
      maxConcurrentRequests: 2,
      cacheHmacSecret: EPHEMERAL_CACHE_SECRET,
    };
  }

  return {
    threatIntelligenceEnabled: parsed.data.THREAT_INTELLIGENCE_ENABLED,
    threatFeedsLiveEnabled: parsed.data.THREAT_FEEDS_LIVE_ENABLED,
    rdapLookupEnabled: parsed.data.RDAP_LOOKUP_ENABLED,
    googleSafeBrowsingEnabled: parsed.data.GOOGLE_SAFE_BROWSING_ENABLED,
    googleSafeBrowsingApiKey:
      parsed.data.GOOGLE_SAFE_BROWSING_API_KEY || parsed.data.GOOGLE_SAFE_BROWSING_KEY,
    urlhausEnabled: parsed.data.URLHAUS_ENABLED,
    urlhausAuthKey: parsed.data.URLHAUS_AUTH_KEY,
    malwarebazaarAuthKey: parsed.data.MALWAREBAZAAR_AUTH_KEY || parsed.data.URLHAUS_AUTH_KEY,
    fileReputationEnabled: parsed.data.FILE_REPUTATION_ENABLED,
    virustotalEnabled: parsed.data.VIRUSTOTAL_ENABLED,
    virustotalApiKey: parsed.data.VIRUSTOTAL_API_KEY,
    apkMaxFileSizeMb: parsed.data.APK_MAX_FILE_SIZE_MB,
    apkProcessingTimeoutMs: parsed.data.APK_PROCESSING_TIMEOUT_MS,
    fileReputationTimeoutMs: parsed.data.FILE_REPUTATION_TIMEOUT_MS,
    phishtankApiKey: parsed.data.PHISHTANK_API_KEY,
    alienvaultOtxApiKey: parsed.data.ALIENVAULT_OTX_API_KEY,
    chainabuseApiKey: parsed.data.CHAINABUSE_API_KEY,
    requestTimeoutMs: parsed.data.REPUTATION_REQUEST_TIMEOUT_MS,
    maxUrlLength: parsed.data.REPUTATION_MAX_URL_LENGTH,
    maxConcurrentRequests: parsed.data.REPUTATION_MAX_CONCURRENT_REQUESTS,
    cacheHmacSecret: parsed.data.REPUTATION_CACHE_HMAC_SECRET || EPHEMERAL_CACHE_SECRET,
  };
}

