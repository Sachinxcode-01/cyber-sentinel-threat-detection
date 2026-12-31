import { getIntelligenceRuntimeConfig, PROVIDER_DEFAULTS } from '@/config/intelligence.config';
import type { ReputationProviderId } from '@/core/security/validation';
import { BoundedMemoryCache } from '@/services/cache/memory-cache';
import { createDistributedCacheFromEnv } from '@/services/cache/upstash-cache.adapter';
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
const globalDistributedCache = createDistributedCacheFromEnv<ReputationResult>();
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

/**
 * Status snapshot for deep-scan and telemetry intelligence providers (zero secrets exposed).
 */
export function getAuxiliaryIntelligenceProviderStatuses(): ProviderStatusMetadata[] {
  const env = getIntelligenceRuntimeConfig();
  const vtEnabled = Boolean(env.fileReputationEnabled && env.virustotalEnabled);
  const vtKey = Boolean(env.virustotalApiKey);
  const mbKey = Boolean(env.malwarebazaarAuthKey);
  const chainKey = Boolean(env.chainabuseApiKey);
  const phishKey = Boolean(env.phishtankApiKey);
  const rdapEnabled = Boolean(env.rdapLookupEnabled ?? true);

  const state = (enabled: boolean, configured: boolean): ProviderStatusMetadata['availabilityState'] => {
    if (!enabled) return 'disabled';
    if (!configured) return 'not-configured';
    return 'configured';
  };

  return [
    {
      providerId: 'virustotal-file',
      providerName: 'VirusTotal File Hash Intelligence',
      enabled: vtEnabled,
      configured: vtEnabled && vtKey,
      availabilityState: state(vtEnabled, vtKey),
      scope: 'hash-prefix',
      lastSuccessfulCheckAt: null,
      attribution: 'VirusTotal API v3 (read-only file hash lookup)',
      commercialNote: 'Non-commercial / academic evaluation; APK binaries are never uploaded.',
      dataSharedSummary: 'Local SHA-256 file fingerprints only.',
    },
    {
      providerId: 'malwarebazaar',
      providerName: 'abuse.ch MalwareBazaar',
      enabled: true,
      configured: mbKey,
      availabilityState: state(true, mbKey),
      scope: 'hash-prefix',
      lastSuccessfulCheckAt: null,
      attribution: 'abuse.ch MalwareBazaar API v1',
      commercialNote: 'Uses configured MalwareBazaar or URLhaus server credentials.',
      dataSharedSummary: 'SHA-256 hashes of suspicious APK/file samples only.',
    },
    {
      providerId: 'chainabuse',
      providerName: 'Chainabuse Crypto Reports',
      enabled: true,
      configured: chainKey,
      availabilityState: state(true, chainKey),
      scope: 'domain',
      lastSuccessfulCheckAt: null,
      attribution: 'Chainabuse API v0',
      commercialNote: 'Checks extracted cryptocurrency addresses against public scam reports.',
      dataSharedSummary: 'Extracted public wallet addresses only (never private keys).',
    },
    {
      providerId: 'phishtank',
      providerName: 'PhishTank',
      enabled: phishKey,
      configured: phishKey,
      availabilityState: state(phishKey, phishKey),
      scope: 'url',
      lastSuccessfulCheckAt: null,
      attribution: 'PhishTank API',
      commercialNote: 'Optional community phishing database lookup (server key required).',
      dataSharedSummary: 'Consented sanitized URL lookup.',
    },
    {
      providerId: 'rdap',
      providerName: 'RDAP Domain Registration',
      enabled: rdapEnabled,
      configured: rdapEnabled,
      availabilityState: rdapEnabled ? 'configured' : 'disabled',
      scope: 'domain',
      lastSuccessfulCheckAt: null,
      attribution: 'ICANN / Registry RDAP endpoints',
      commercialNote: 'Keyless public registration lookup flagging domains under 30 days old.',
      dataSharedSummary: 'Registrable domain name only (skips localhost/private targets).',
    },
  ];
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
    distributedCache: params.cacheOverride ? null : globalDistributedCache,
    cacheSecret: env.cacheHmacSecret,
    rateLimiter,
    timeoutMs: env.requestTimeoutMs,
    maxConcurrent: env.maxConcurrentRequests,
    maxUrlLength: env.maxUrlLength,
    signal: params.signal,
  });
}
