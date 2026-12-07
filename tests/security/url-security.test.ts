import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as healthGet } from '@/app/api/health/route';
import { POST as reputationPost } from '@/app/api/reputation/route';
import type { ServerIntelligenceEnv } from '@/config/environment.server';
import { analyzeThreat } from '@/core/detection/engine';
import { validateProviderOutboundUrl } from '@/core/security/ssrf-protection';
import { analyzeUrlStructure } from '@/core/url/structural-analyzer';
import { BoundedMemoryCache } from '@/services/cache/memory-cache';
import {
  executeAllowlistedProviderFetch,
  type FetchLike,
} from '@/services/intelligence/provider-errors';
import { ProviderRegistry } from '@/services/intelligence/provider-registry';
import { GoogleSafeBrowsingProvider } from '@/services/intelligence/providers/google-safe-browsing.provider';
import type { ReputationResult } from '@/services/intelligence/providers/provider.interface';
import { UrlhausProvider } from '@/services/intelligence/providers/urlhaus.provider';
import { aggregateUrlReputation } from '@/services/intelligence/reputation-aggregator';
import {
  InMemoryReputationRateLimiter,
  reputationRateLimitService,
} from '@/services/rate-limit/rate-limit.service';

const SECRET_TEST_ENV: ServerIntelligenceEnv = {
  threatIntelligenceEnabled: true,
  googleSafeBrowsingEnabled: true,
  googleSafeBrowsingApiKey: 'SUPER_SECRET_GSB_TOKEN_DO_NOT_LEAK',
  urlhausEnabled: true,
  urlhausAuthKey: 'SUPER_SECRET_URLHAUS_TOKEN_DO_NOT_LEAK',
  requestTimeoutMs: 1500,
  maxUrlLength: 4096,
  maxConcurrentRequests: 2,
  cacheHmacSecret: 'SUPER_SECRET_CACHE_HMAC',
};

describe('Phase 03 security test suite', () => {
  beforeEach(() => {
    reputationRateLimitService.reset();
  });

  it('never sends outbound network requests to user-submitted destinations; limits outbound calls to allowlisted providers', async () => {
    const requestedUrls: string[] = [];
    const interceptedFetch: FetchLike = vi.fn(async (input) => {
      requestedUrls.push(String(input));
      return new Response(JSON.stringify({ fullHashes: [], query_status: 'no_results' }), {
        status: 200,
      });
    });

    const registry = new ProviderRegistry(SECRET_TEST_ENV, interceptedFetch);
    const cache = new BoundedMemoryCache<ReputationResult>(20);
    const rateLimiter = new InMemoryReputationRateLimiter();

    const suspiciousTarget = 'https://victim-trap-portal.example/steal?ok=1';
    analyzeThreat(suspiciousTarget, { mode: 'url', inputType: 'url' });

    await aggregateUrlReputation({
      rawUrl: suspiciousTarget,
      requestedProviders: ['google-safe-browsing', 'urlhaus'],
      consent: true,
      registry,
      cache,
      cacheSecret: SECRET_TEST_ENV.cacheHmacSecret,
      rateLimiter,
      timeoutMs: 1500,
      maxConcurrent: 2,
      maxUrlLength: 4096,
    });

    expect(requestedUrls.length).toBe(2);
    for (const url of requestedUrls) {
      const host = new URL(url).hostname;
      expect(['safebrowsing.googleapis.com', 'urlhaus-api.abuse.ch']).toContain(host);
      expect(host).not.toBe('victim-trap-portal.example');
    }
  });

  it('blocks SSRF destinations: private, loopback, alternate IP encodings, cloud metadata, embedded credentials, and sensitive params', async () => {
    const blockedTargets = [
      'http://localhost:3000/secret',
      'http://127.0.0.1/admin',
      'http://2130706433/admin', // decimal 127.0.0.1
      'http://0x7f000001/admin', // hex 127.0.0.1
      'http://0177.0.0.1/admin', // octal 127.0.0.1
      'http://[::1]:8080/internal',
      'http://[::ffff:127.0.0.1]/internal',
      'http://169.254.169.254/latest/meta-data/',
      'http://[fd00:ec2::254]/latest/meta-data/',
      'http://metadata.google.internal/computeMetadata/v1/',
      'http://10.0.0.12/intranet',
      'http://172.16.5.4/intranet',
      'http://192.168.1.1/router',
      'https://admin:secretpass@portal.example/login',
      'https://portal.example/reset?access_token=abc12345678901234567890',
      'javascript:alert(1)',
      'ftp://files.example/archive.zip',
    ];

    const fetchSpy = vi.fn<FetchLike>();
    const registry = new ProviderRegistry(SECRET_TEST_ENV, fetchSpy);
    const cache = new BoundedMemoryCache<ReputationResult>(20);
    const rateLimiter = new InMemoryReputationRateLimiter();

    for (const target of blockedTargets) {
      const structural = analyzeUrlStructure(target);
      expect(structural.eligibility.eligible, `Expected ${target} to be ineligible`).toBe(false);

      const out = await aggregateUrlReputation({
        rawUrl: target,
        requestedProviders: ['google-safe-browsing', 'urlhaus'],
        consent: true,
        registry,
        cache,
        cacheSecret: SECRET_TEST_ENV.cacheHmacSecret,
        rateLimiter,
        timeoutMs: 1500,
        maxConcurrent: 2,
        maxUrlLength: 4096,
      });
      expect(out.assessmentStatus).toBe('local-only');
    }

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejects non-allowlisted outbound endpoints, redirects, oversized provider responses, invalid schemas, and timeouts', async () => {
    expect(validateProviderOutboundUrl('https://evil.example/api').allowed).toBe(false);
    expect(validateProviderOutboundUrl('http://safebrowsing.googleapis.com/v5/hashes:search').allowed).toBe(false);
    expect(validateProviderOutboundUrl('https://safebrowsing.googleapis.com/v5/hashes:search').allowed).toBe(true);

    // Unexpected 3xx redirect blocked
    await expect(
      executeAllowlistedProviderFetch({
        endpointUrl: 'https://urlhaus-api.abuse.ch/v1/url/',
        init: { method: 'POST' },
        timeoutMs: 1000,
        fetchImpl: async () => new Response('', { status: 302, headers: { Location: 'https://evil.example' } }),
      }),
    ).rejects.toMatchObject({ kind: 'redirect-blocked' });

    // Oversized response (> 256 KB) rejected
    const oversizedBody = 'x'.repeat(300 * 1024);
    await expect(
      executeAllowlistedProviderFetch({
        endpointUrl: 'https://urlhaus-api.abuse.ch/v1/url/',
        init: { method: 'POST' },
        timeoutMs: 1000,
        fetchImpl: async () => new Response(oversizedBody, { status: 200 }),
      }),
    ).rejects.toMatchObject({ kind: 'oversized-response' });

    // Timeout enforced
    const slowProvider = new UrlhausProvider({
      enabled: true,
      authKey: 'key',
      fetchImpl: (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        }),
    });
    const timeoutRes = await slowProvider.lookup({
      normalizedUrl: 'https://slow.example/test',
      timeoutMs: 40,
    });
    expect(timeoutRes.status).toBe('unavailable');

    // Invalid response schema caught safely
    const badSchemaProvider = new GoogleSafeBrowsingProvider({
      enabled: true,
      apiKey: 'key',
      fetchImpl: async () => new Response(JSON.stringify({ fullHashes: 'invalid-type' }), { status: 200 }),
    });
    const schemaRes = await badSchemaProvider.lookup({
      normalizedUrl: 'https://schema-test.example',
      timeoutMs: 1000,
    });
    expect(schemaRes.status).toBe('error');
  });

  it('prevents secret leakage across provider errors, health checks, and API responses, and rejects oversized URLs/HTML payloads', async () => {
    const failingGsb = new GoogleSafeBrowsingProvider({
      enabled: true,
      apiKey: SECRET_TEST_ENV.googleSafeBrowsingApiKey,
      fetchImpl: async () => new Response('Invalid key: SUPER_SECRET_GSB_TOKEN_DO_NOT_LEAK', { status: 403 }),
    });
    const res = await failingGsb.lookup({ normalizedUrl: 'https://check.example', timeoutMs: 1000 });
    expect(JSON.stringify(res)).not.toContain('SUPER_SECRET_GSB_TOKEN_DO_NOT_LEAK');

    const health = await healthGet();
    const healthText = await health.text();
    expect(healthText).not.toContain('API_KEY');
    expect(healthText).not.toContain('AUTH_KEY');

    // Rejects excessive URL length (> 4096)
    const longUrlReq = new Request('http://localhost/api/reputation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: `https://example.com/${'a'.repeat(4200)}`,
        consent: true,
      }),
    });
    expect((await reputationPost(longUrlReq)).status).toBe(400);

    // Safely analyzes HTML/script-like URL payloads without executing
    const xssUrl = analyzeThreat('https://example.com/?q=<script>alert(1)</script>', {
      mode: 'url',
      inputType: 'url',
    });
    expect(xssUrl.success).toBe(true);
  });
});
