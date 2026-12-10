import { getIntelligenceRuntimeConfig, PROVIDER_DEFAULTS } from '@/config/intelligence.config';
import type { FileReputationResult } from '@/core/application/types';
import { normalizeSha256 } from '@/core/crypto/file-hash';
import { BoundedMemoryCache, createHmacCacheKey } from '@/services/cache/memory-cache';
import type { FetchLike } from '@/services/intelligence/provider-errors';
import { VirusTotalFileProvider } from '@/services/intelligence/providers/virustotal.provider';
import {
  reputationRateLimitService,
  type InMemoryReputationRateLimiter,
} from '@/services/rate-limit/rate-limit.service';

export const ALLOWED_FILE_REPUTATION_PROVIDERS = ['virustotal'] as const;
export type FileReputationProviderId = (typeof ALLOWED_FILE_REPUTATION_PROVIDERS)[number];

const FILE_HASH_CACHE_TTL_MS = 10 * 60 * 1000;
const globalFileCache = new BoundedMemoryCache<FileReputationResult>(
  PROVIDER_DEFAULTS.maxCacheEntries,
);

export function getFileReputationProviderStatus(): {
  fileReputationEnabled: boolean;
  virustotalEnabled: boolean;
  virustotalConfigured: boolean;
} {
  const env = getIntelligenceRuntimeConfig();
  const fileEnabled = Boolean(env.fileReputationEnabled);
  const vtEnabled = Boolean(env.virustotalEnabled);
  const vtConfigured = Boolean(env.virustotalApiKey && env.virustotalApiKey.length > 0);
  return {
    fileReputationEnabled: fileEnabled,
    virustotalEnabled: vtEnabled,
    virustotalConfigured: fileEnabled && vtEnabled && vtConfigured,
  };
}

/**
 * Executes a consent-gated, hash-only file reputation lookup using allowlisted
 * server providers, bounded HMAC caching, and provider rate limiting.
 */
export async function executeFileReputationLookup(params: {
  sha256: string;
  provider: FileReputationProviderId;
  consent: boolean;
  signal?: AbortSignal;
  fetchImpl?: FetchLike;
  cacheOverride?: BoundedMemoryCache<FileReputationResult>;
  rateLimiterOverride?: InMemoryReputationRateLimiter;
}): Promise<FileReputationResult> {
  const normalizedHash = normalizeSha256(params.sha256);
  if (!normalizedHash) {
    return {
      providerId: params.provider,
      providerName: 'VirusTotal File Hash Intelligence',
      status: 'error',
      sha256: params.sha256.trim().slice(0, 64),
      limitations: ['Invalid SHA-256 fingerprint.'],
      statusDetail: 'SHA-256 hash must be exactly 64 hexadecimal characters.',
    };
  }

  if (!params.consent) {
    return {
      providerId: params.provider,
      providerName: 'VirusTotal File Hash Intelligence',
      status: 'not-checked',
      sha256: normalizedHash,
      limitations: [
        'External SHA-256 reputation check was skipped because explicit user consent was not granted.',
      ],
      statusDetail: 'Consent required before querying external file hash intelligence.',
    };
  }

  const env = getIntelligenceRuntimeConfig();
  const cache = params.cacheOverride ?? globalFileCache;
  const rateLimiter = params.rateLimiterOverride ?? reputationRateLimitService;
  const timeoutMs = env.fileReputationTimeoutMs ?? env.requestTimeoutMs;

  if (!env.fileReputationEnabled) {
    return {
      providerId: params.provider,
      providerName: 'VirusTotal File Hash Intelligence',
      status: 'unavailable',
      sha256: normalizedHash,
      limitations: [
        'External file reputation lookups are disabled in server configuration (FILE_REPUTATION_ENABLED=false).',
      ],
      statusDetail: 'File reputation integration is disabled in server configuration.',
    };
  }

  const vt = new VirusTotalFileProvider({
    enabled: Boolean(env.fileReputationEnabled && env.virustotalEnabled),
    apiKey: env.virustotalApiKey ?? '',
    fetchImpl: params.fetchImpl,
  });

  if (!vt.isConfigured()) {
    return vt.lookupSha256(normalizedHash, timeoutMs, params.signal);
  }

  if (rateLimiter.isProviderCoolingDown(vt.id)) {
    return {
      providerId: vt.id,
      providerName: vt.name,
      status: 'rate-limited',
      sha256: normalizedHash,
      limitations: ['VirusTotal is temporarily cooling down after rate limiting.'],
      statusDetail: 'Provider cooldown active after previous rate limit.',
    };
  }

  const cacheKey = createHmacCacheKey(vt.id, normalizedHash, env.cacheHmacSecret);
  const cached = cache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const budget = rateLimiter.checkProviderBudget(vt.id);
  if (!budget.allowed) {
    return {
      providerId: vt.id,
      providerName: vt.name,
      status: 'rate-limited',
      sha256: normalizedHash,
      limitations: ['Server provider request budget reached; try again shortly.'],
      statusDetail: 'Server provider request budget exceeded.',
    };
  }

  const result = await cache.coalesce(cacheKey, () =>
    vt.lookupSha256(normalizedHash, timeoutMs, params.signal),
  );

  if (result.status === 'rate-limited') {
    rateLimiter.setProviderCooldown(vt.id, PROVIDER_DEFAULTS.providerCooldownMs);
  }

  if (result.status === 'report-found' || result.status === 'not-found') {
    cache.set(cacheKey, result, FILE_HASH_CACHE_TTL_MS);
  }

  return result;
}
