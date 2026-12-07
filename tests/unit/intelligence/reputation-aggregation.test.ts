import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import type { ServerIntelligenceEnv } from '@/config/environment.server';
import { buildHostSuffixPathPrefixExpressions } from '@/core/url/canonicalization';
import { BoundedMemoryCache, createHmacCacheKey } from '@/services/cache/memory-cache';
import type { FetchLike } from '@/services/intelligence/provider-errors';
import { ProviderRegistry } from '@/services/intelligence/provider-registry';
import type { ReputationResult } from '@/services/intelligence/providers/provider.interface';
import { aggregateUrlReputation } from '@/services/intelligence/reputation-aggregator';
import { InMemoryReputationRateLimiter } from '@/services/rate-limit/rate-limit.service';
import gsbNoMatchFixture from '../../fixtures/provider-responses/google-safe-browsing-no-match.json';
import urlhausListedFixture from '../../fixtures/provider-responses/urlhaus-listed.json';
import urlhausNoResultsFixture from '../../fixtures/provider-responses/urlhaus-no-results.json';

const TEST_ENV: ServerIntelligenceEnv = {
  threatIntelligenceEnabled: true,
  googleSafeBrowsingEnabled: true,
  googleSafeBrowsingApiKey: 'test-gsb-key',
  urlhausEnabled: true,
  urlhausAuthKey: 'test-urlhaus-key',
  requestTimeoutMs: 4000,
  maxUrlLength: 4096,
  maxConcurrentRequests: 2,
  cacheHmacSecret: 'test-hmac-secret-key',
};

describe('reputation aggregation, caching, and provider failure resilience', () => {
  it('returns local-only when user declines consent without making outbound calls', async () => {
    const fetchSpy = vi.fn<FetchLike>();
    const registry = new ProviderRegistry(TEST_ENV, fetchSpy);
    const cache = new BoundedMemoryCache<ReputationResult>(50);
    const rateLimiter = new InMemoryReputationRateLimiter();

    const output = await aggregateUrlReputation({
      rawUrl: 'https://phish-check.example/login',
      requestedProviders: ['google-safe-browsing', 'urlhaus'],
      consent: false,
      registry,
      cache,
      cacheSecret: TEST_ENV.cacheHmacSecret,
      rateLimiter,
      timeoutMs: 4000,
      maxConcurrent: 2,
      maxUrlLength: 4096,
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(output.assessmentStatus).toBe('local-only');
    expect(output.providers.every((p) => p.status === 'not-checked')).toBe(true);
  });

  it('aggregates conflicting results (one listed, one no-match) and caches via HMAC keys', async () => {
    const targetUrl = 'https://malware-drop.example/payload.apk';
    const exprs = buildHostSuffixPathPrefixExpressions(targetUrl);
    const fullHashBase64 = createHash('sha256').update(exprs[0]!, 'utf8').digest('base64');

    const mockFetch: FetchLike = vi.fn(async (input) => {
      const urlStr = String(input);
      if (urlStr.startsWith('https://safebrowsing.googleapis.com/')) {
        return new Response(
          JSON.stringify({
            fullHashes: [
              {
                fullHash: fullHashBase64,
                fullHashDetails: [{ threatType: 'MALWARE' }],
              },
            ],
            cacheDuration: '300s',
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify(urlhausNoResultsFixture), { status: 200 });
    });

    const registry = new ProviderRegistry(TEST_ENV, mockFetch);
    const cache = new BoundedMemoryCache<ReputationResult>(50);
    const rateLimiter = new InMemoryReputationRateLimiter();

    const first = await aggregateUrlReputation({
      rawUrl: targetUrl,
      requestedProviders: ['google-safe-browsing', 'urlhaus'],
      consent: true,
      registry,
      cache,
      cacheSecret: TEST_ENV.cacheHmacSecret,
      rateLimiter,
      timeoutMs: 4000,
      maxConcurrent: 2,
      maxUrlLength: 4096,
    });

    expect(first.assessmentStatus).toBe('complete');
    expect(first.hasListedThreat).toBe(true);
    expect(first.providers.find((p) => p.providerId === 'google-safe-browsing')?.status).toBe('listed');
    expect(first.providers.find((p) => p.providerId === 'urlhaus')?.status).toBe('no-match');
    expect(mockFetch).toHaveBeenCalledTimes(2);

    // Second call hits bounded HMAC cache without firing network requests
    const second = await aggregateUrlReputation({
      rawUrl: targetUrl,
      requestedProviders: ['google-safe-browsing', 'urlhaus'],
      consent: true,
      registry,
      cache,
      cacheSecret: TEST_ENV.cacheHmacSecret,
      rateLimiter,
      timeoutMs: 4000,
      maxConcurrent: 2,
      maxUrlLength: 4096,
    });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(second.providers.every((p) => p.cached === true)).toBe(true);
  });

  it('isolates provider failures so one unavailable provider still yields partial coverage', async () => {
    const mockFetch: FetchLike = vi.fn(async (input) => {
      const urlStr = String(input);
      if (urlStr.startsWith('https://safebrowsing.googleapis.com/')) {
        return new Response(JSON.stringify(gsbNoMatchFixture), { status: 200 });
      }
      throw new Error('ECONNREFUSED');
    });

    const registry = new ProviderRegistry(TEST_ENV, mockFetch);
    const cache = new BoundedMemoryCache<ReputationResult>(50);
    const rateLimiter = new InMemoryReputationRateLimiter();

    const output = await aggregateUrlReputation({
      rawUrl: 'https://partial-test.example/path',
      requestedProviders: ['google-safe-browsing', 'urlhaus'],
      consent: true,
      registry,
      cache,
      cacheSecret: TEST_ENV.cacheHmacSecret,
      rateLimiter,
      timeoutMs: 4000,
      maxConcurrent: 2,
      maxUrlLength: 4096,
    });

    expect(output.assessmentStatus).toBe('partial');
    expect(output.hasListedThreat).toBe(false);
    expect(output.providers.find((p) => p.providerId === 'google-safe-browsing')?.status).toBe('no-match');
    expect(output.providers.find((p) => p.providerId === 'urlhaus')?.status).toBe('unavailable');
  });

  it('rejects expired cache entries and never stores plaintext URLs as cache keys', () => {
    const cache = new BoundedMemoryCache<ReputationResult>(10);
    const rawUrl = 'https://private-portal.example/path';
    const key = createHmacCacheKey('urlhaus', rawUrl, 'secret-key');

    expect(key).not.toContain('private-portal.example');
    expect(key).toMatch(/^[0-9a-f]{64}$/);

    const sample: ReputationResult = {
      providerId: 'urlhaus',
      providerName: 'abuse.ch URLhaus',
      status: 'listed',
      threatCategories: ['Malware Download'],
      checkedAt: new Date(1000).toISOString(),
      expiresAt: new Date(2000).toISOString(),
      scope: 'url',
      limitations: [],
    };

    cache.set(key, sample, 1000, 1000);
    expect(cache.get(key, 1500)).toEqual(sample);
    expect(cache.get(key, 2500)).toBeUndefined();
    expect(urlhausListedFixture.query_status).toBe('ok');
  });
});
