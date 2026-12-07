import { getIntelligenceRuntimeConfig, PROVIDER_DEFAULTS } from '@/config/intelligence.config';
import type { ReputationProviderId } from '@/core/security/validation';
import { BoundedMemoryCache } from '@/services/cache/memory-cache';
import type { FetchLike } from '@/services/intelligence/provider-errors';
import { ProviderRegistry } from '@/services/intelligence/provider-registry';
import type {
  ProviderStatusMetadata,
  ReputationResult,
} from '@/services/intelligence/providers/provider.interface';
import {
  aggregateUrlReputation,
  type ReputationAggregationOutput,
} from '@/services/intelligence/reputation-aggregator';
import {
  reputationRateLimitService,
  type InMemoryReputationRateLimiter,
} from '@/services/rate-limit/rate-limit.service';

const globalCache = new BoundedMemoryCache<ReputationResult>(PROVIDER_DEFAULTS.maxCacheEntries);
let runtimeRegistry: ProviderRegistry | null = null;

export function getRuntimeProviderRegistry(): ProviderRegistry {
  if (!runtimeRegistry) {
    runtimeRegistry = new ProviderRegistry(getIntelligenceRuntimeConfig());
  }
  return runtimeRegistry;
}

export function getRuntimeCache(): BoundedMemoryCache<ReputationResult> {
  return globalCache;
}

export function getIntelligenceProviderStatuses(): ProviderStatusMetadata[] {
  return getRuntimeProviderRegistry().getStatusSnapshot(reputationRateLimitService);
}

export async function executeReputationLookup(params: {
  url: string;
  providers: ReputationProviderId[];
  consent: boolean;
  signal?: AbortSignal;
  /** Optional overrides for isolated integration tests */
  registryOverride?: ProviderRegistry;
  cacheOverride?: BoundedMemoryCache<ReputationResult>;
  rateLimiterOverride?: InMemoryReputationRateLimiter;
  fetchImpl?: FetchLike;
}): Promise<ReputationAggregationOutput> {
  const env = getIntelligenceRuntimeConfig();
  const registry =
    params.registryOverride ??
    (params.fetchImpl ? new ProviderRegistry(env, params.fetchImpl) : getRuntimeProviderRegistry());
  const cache = params.cacheOverride ?? globalCache;
  const rateLimiter = params.rateLimiterOverride ?? reputationRateLimitService;

  return aggregateUrlReputation({
    rawUrl: params.url,
    requestedProviders: params.providers,
    consent: params.consent,
    registry,
    cache,
    cacheSecret: env.cacheHmacSecret,
    rateLimiter,
    timeoutMs: env.requestTimeoutMs,
    maxConcurrent: env.maxConcurrentRequests,
    maxUrlLength: env.maxUrlLength,
    signal: params.signal,
  });
}
