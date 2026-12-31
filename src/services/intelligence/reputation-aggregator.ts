import { PROVIDER_DEFAULTS } from '@/config/intelligence.config';
import type { ReputationProviderId } from '@/core/security/validation';
import { analyzeUrlStructure } from '@/core/url/structural-analyzer';
import type { CacheProvider } from '@/services/cache/cache.interface';
import { createHmacCacheKey } from '@/services/cache/memory-cache';
import type { UpstashCacheAdapter } from '@/services/cache/upstash-cache.adapter';
import type { ProviderRegistry } from '@/services/intelligence/provider-registry';
import type { ReputationResult } from '@/services/intelligence/providers/provider.interface';
import {
  type InMemoryReputationRateLimiter,
  runWithBoundedConcurrency,
} from '@/services/rate-limit/rate-limit.service';

export type AssessmentCoverageStatus = 'complete' | 'partial' | 'local-only' | 'unavailable';

export interface ReputationAggregationOutput {
  assessmentStatus: AssessmentCoverageStatus;
  coverageLabel: string;
  providers: ReputationResult[];
  distinctThreatCategories: string[];
  hasListedThreat: boolean;
  checkedAt: string;
  limitations: string[];
}

export interface AggregateReputationParams {
  rawUrl: string;
  requestedProviders: ReputationProviderId[];
  consent: boolean;
  registry: ProviderRegistry;
  cache: CacheProvider<ReputationResult>;
  distributedCache?: UpstashCacheAdapter<ReputationResult> | null;
  cacheSecret: string;
  rateLimiter: InMemoryReputationRateLimiter;
  timeoutMs: number;
  maxConcurrent: number;
  maxUrlLength: number;
  signal?: AbortSignal;
}

function buildNotCheckedResult(
  providerId: string,
  providerName: string,
  scope: 'url' | 'hash-prefix' | 'domain',
  reason: string,
): ReputationResult {
  return {
    providerId,
    providerName,
    status: 'not-checked',
    threatCategories: [],
    checkedAt: null,
    expiresAt: null,
    scope,
    limitations: [reason],
    statusDetail: reason,
  };
}

export async function aggregateUrlReputation(
  params: AggregateReputationParams,
): Promise<ReputationAggregationOutput> {
  const checkedAt = new Date().toISOString();
  const structural = analyzeUrlStructure(params.rawUrl);
  const uniqueProviderIds = Array.from(new Set(params.requestedProviders));

  const limitations = new Set<string>([
    'External reputation results reflect provider list status at lookup time and do not guarantee future safety.',
    'A no-match result means no threat record was returned by that provider; it is never proof that a URL is safe.',
    'Provider errors or unconfigured states are never treated as threat evidence or safe confirmation.',
  ]);

  // 1. Enforce explicit user consent
  if (!params.consent) {
    const declinedResults = uniqueProviderIds.map((id) => {
      const p = params.registry.getProvider(id);
      return buildNotCheckedResult(
        id,
        p?.name ?? id,
        p?.scope ?? 'url',
        'External lookup declined — user consent was not granted. Local analysis remains available.',
      );
    });
    return {
      assessmentStatus: 'local-only',
      coverageLabel: 'Local analysis only (external lookup declined)',
      providers: declinedResults,
      distinctThreatCategories: [],
      hasListedThreat: false,
      checkedAt,
      limitations: Array.from(limitations),
    };
  }

  // 2. Enforce SSRF / Sensitive URL / Length policy before any cache or network call
  if (
    !structural.eligibility.eligible ||
    params.rawUrl.length > params.maxUrlLength
  ) {
    const policyReason =
      params.rawUrl.length > params.maxUrlLength
        ? `URL exceeds maximum length (${params.maxUrlLength} characters) for external lookup.`
        : structural.eligibility.reason;

    const blockedResults = uniqueProviderIds.map((id) => {
      const p = params.registry.getProvider(id);
      return buildNotCheckedResult(id, p?.name ?? id, p?.scope ?? 'url', policyReason);
    });
    limitations.add(policyReason);

    return {
      assessmentStatus: 'local-only',
      coverageLabel: 'Local analysis only (URL ineligible for external transmission)',
      providers: blockedResults,
      distinctThreatCategories: [],
      hasListedThreat: false,
      checkedAt,
      limitations: Array.from(limitations),
    };
  }

  // 3. Global feature flag off -> honest local-only status
  if (!params.registry.isThreatIntelligenceEnabled()) {
    const disabledResults = uniqueProviderIds.map((id) => {
      const p = params.registry.getProvider(id);
      return {
        providerId: id,
        providerName: p?.name ?? id,
        status: 'unavailable' as const,
        threatCategories: [],
        checkedAt: null,
        expiresAt: null,
        scope: p?.scope ?? ('url' as const),
        limitations: ['External threat intelligence lookups are disabled in server configuration.'],
        statusDetail: 'THREAT_INTELLIGENCE_ENABLED is set to false.',
      };
    });
    return {
      assessmentStatus: 'local-only',
      coverageLabel: 'Local analysis only (external intelligence disabled)',
      providers: disabledResults,
      distinctThreatCategories: [],
      hasListedThreat: false,
      checkedAt,
      limitations: Array.from(limitations),
    };
  }

  const normalizedUrl = structural.parsed.normalizedInput;

  // 4. Execute each requested provider independently with bounded concurrency & HMAC cache
  const tasks = uniqueProviderIds.map((providerId) => async (): Promise<ReputationResult> => {
    const provider = params.registry.getProvider(providerId);
    if (!provider) {
      return buildNotCheckedResult(providerId, providerId, 'url', 'Unsupported provider identifier.');
    }

    if (!provider.isEnabled() || !provider.isConfigured()) {
      return {
        providerId: provider.id,
        providerName: provider.name,
        status: 'unavailable',
        threatCategories: [],
        checkedAt: null,
        expiresAt: null,
        scope: provider.scope,
        limitations: [
          provider.isEnabled()
            ? `${provider.name} credentials are not configured on the server.`
            : `${provider.name} is disabled in server configuration.`,
        ],
        statusDetail: provider.isEnabled()
          ? 'Provider not configured (missing server credentials).'
          : 'Provider disabled.',
      };
    }

    if (params.rateLimiter.isProviderCoolingDown(provider.id)) {
      return {
        providerId: provider.id,
        providerName: provider.name,
        status: 'rate-limited',
        threatCategories: [],
        checkedAt: null,
        expiresAt: null,
        scope: provider.scope,
        limitations: [`${provider.name} is temporarily cooling down after rate limiting.`],
        statusDetail: 'Provider cooldown active after previous rate limit.',
      };
    }

    const cacheKey = createHmacCacheKey(provider.id, normalizedUrl, params.cacheSecret);
    const cached = params.cache.get(cacheKey);
    if (cached) {
      // Double-check expiration timestamp strictly
      if (!cached.expiresAt || Date.parse(cached.expiresAt) > Date.now()) {
        return {
          ...cached,
          cached: true,
        };
      }
      params.cache.delete(cacheKey);
    }

    if (params.distributedCache) {
      const remoteCached = await params.distributedCache.get(cacheKey);
      if (remoteCached && (!remoteCached.expiresAt || Date.parse(remoteCached.expiresAt) > Date.now())) {
        const ttlMs = remoteCached.expiresAt ? Date.parse(remoteCached.expiresAt) - Date.now() : 60_000;
        if (ttlMs > 0) {
          params.cache.set(cacheKey, remoteCached, ttlMs);
        }
        return {
          ...remoteCached,
          cached: true,
        };
      }
    }

    const budget = params.rateLimiter.checkProviderBudget(provider.id);
    if (!budget.allowed) {
      return {
        providerId: provider.id,
        providerName: provider.name,
        status: 'rate-limited',
        threatCategories: [],
        checkedAt: null,
        expiresAt: null,
        scope: provider.scope,
        limitations: [`Global request budget reached for ${provider.name}.`],
        statusDetail: 'Server provider request budget exceeded; try again shortly.',
      };
    }

    const result = await params.cache.coalesce(cacheKey, () =>
      provider.lookup({ normalizedUrl, timeoutMs: params.timeoutMs }, params.signal),
    );

    if (result.status === 'rate-limited') {
      params.rateLimiter.setProviderCooldown(provider.id, PROVIDER_DEFAULTS.providerCooldownMs);
    }

    if (result.status === 'listed' || result.status === 'no-match') {
      if (result.checkedAt) {
        params.registry.recordSuccessfulLookup(provider.id, result.checkedAt);
      }
      if (result.expiresAt) {
        const ttlMs = Date.parse(result.expiresAt) - Date.now();
        if (ttlMs > 0) {
          params.cache.set(cacheKey, result, ttlMs);
          if (params.distributedCache) {
            void params.distributedCache.set(cacheKey, result, ttlMs);
          }
        }
      }
    }

    return result;
  });

  const settled = await runWithBoundedConcurrency(tasks, params.maxConcurrent);
  const results: ReputationResult[] = settled.map((item, idx) => {
    const id = uniqueProviderIds[idx] ?? 'unknown';
    if (item.status === 'fulfilled') {
      return item.value;
    }
    const p = params.registry.getProvider(id as ReputationProviderId);
    return {
      providerId: id,
      providerName: p?.name ?? id,
      status: 'error',
      threatCategories: [],
      checkedAt: null,
      expiresAt: null,
      scope: p?.scope ?? 'url',
      limitations: ['Provider check failed unexpectedly.'],
      statusDetail: 'Unexpected error executing provider adapter.',
    };
  });

  const completedCount = results.filter(
    (r) => r.status === 'listed' || r.status === 'no-match',
  ).length;
  const totalCount = results.length;

  let assessmentStatus: AssessmentCoverageStatus;
  let coverageLabel: string;
  if (totalCount > 0 && completedCount === totalCount) {
    assessmentStatus = 'complete';
    coverageLabel = 'Full external reputation coverage (selected providers completed)';
  } else if (completedCount > 0) {
    assessmentStatus = 'partial';
    coverageLabel = `Partial external reputation coverage (${completedCount}/${totalCount} providers completed)`;
  } else if (results.some((r) => r.status === 'rate-limited' || r.status === 'error')) {
    assessmentStatus = 'unavailable';
    coverageLabel = 'External reputation unavailable (local analysis completed)';
  } else {
    assessmentStatus = 'local-only';
    coverageLabel = 'Local analysis only (no external providers configured)';
  }

  const threatCategories = new Set<string>();
  let hasListedThreat = false;
  for (const r of results) {
    if (r.status === 'listed') {
      hasListedThreat = true;
      for (const cat of r.threatCategories) {
        threatCategories.add(cat);
      }
    }
  }

  return {
    assessmentStatus,
    coverageLabel,
    providers: results,
    distinctThreatCategories: Array.from(threatCategories),
    hasListedThreat,
    checkedAt,
    limitations: Array.from(limitations),
  };
}
