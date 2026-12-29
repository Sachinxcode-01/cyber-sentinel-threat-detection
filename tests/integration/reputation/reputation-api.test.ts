import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as reputationPost } from '@/app/api/reputation/route';
import { buildHostSuffixPathPrefixExpressions } from '@/core/url/canonicalization';
import type { FetchLike } from '@/services/intelligence/provider-errors';
import { AlienVaultOtxProvider } from '@/services/intelligence/providers/alienvault-otx.provider';
import { GoogleSafeBrowsingProvider } from '@/services/intelligence/providers/google-safe-browsing.provider';
import { UrlhausProvider } from '@/services/intelligence/providers/urlhaus.provider';
import { VirusTotalUrlProvider } from '@/services/intelligence/providers/virustotal-url.provider';
import { reputationRateLimitService } from '@/services/rate-limit/rate-limit.service';
import gsbNoMatchFixture from '../../fixtures/provider-responses/google-safe-browsing-no-match.json';
import urlhausListedFixture from '../../fixtures/provider-responses/urlhaus-listed.json';
import urlhausNoResultsFixture from '../../fixtures/provider-responses/urlhaus-no-results.json';

describe('Threat intelligence provider adapters & POST /api/reputation integration', () => {
  beforeEach(() => {
    reputationRateLimitService.reset();
  });

  it('GoogleSafeBrowsingProvider matches verified full SHA-256 hash and ignores prefix-only collisions', async () => {
    const targetUrl = 'https://phish-target.example/auth';
    const exprs = buildHostSuffixPathPrefixExpressions(targetUrl);
    const matchingFullHash = createHash('sha256').update(exprs[0]!, 'utf8').digest('base64');
    const falseCollisionHash = createHash('sha256').update('unrelated.example/', 'utf8').digest('base64');

    const mockFetch: FetchLike = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          fullHashes: [
            {
              fullHash: falseCollisionHash,
              fullHashDetails: [{ threatType: 'MALWARE' }],
            },
            {
              fullHash: matchingFullHash,
              fullHashDetails: [{ threatType: 'SOCIAL_ENGINEERING' }],
            },
          ],
          cacheDuration: '600s',
        }),
        { status: 200 },
      );
    });

    const provider = new GoogleSafeBrowsingProvider({
      enabled: true,
      apiKey: 'mock-key',
      fetchImpl: mockFetch,
    });

    const listed = await provider.lookup({ normalizedUrl: targetUrl, timeoutMs: 4000 });
    expect(listed.status).toBe('listed');
    expect(listed.threatCategories).toEqual(['Phishing / Social Engineering']);

    const noMatchProvider = new GoogleSafeBrowsingProvider({
      enabled: true,
      apiKey: 'mock-key',
      fetchImpl: async () => new Response(JSON.stringify(gsbNoMatchFixture), { status: 200 }),
    });
    const clean = await noMatchProvider.lookup({ normalizedUrl: targetUrl, timeoutMs: 4000 });
    expect(clean.status).toBe('no-match');
    expect(clean.threatCategories).toEqual([]);
  });

  it('GoogleSafeBrowsingProvider decodes live application/x-protobuf responses and catches malformed wire data', async () => {
    const targetUrl = 'https://proto-phish.example/login';
    const exprs = buildHostSuffixPathPrefixExpressions(targetUrl);
    const fullHashBytes = createHash('sha256').update(exprs[0]!, 'utf8').digest();

    // SearchHashesResponse { full_hashes: [{ full_hash: 32B, full_hash_details: [{ threat_type: 2 (SOCIAL_ENGINEERING) }] }], cache_duration: { seconds: 300 } }
    const detailMsg = Buffer.from([0x08, 0x02]);
    const fullHashEntry = Buffer.concat([
      Buffer.from([0x0a, fullHashBytes.length]),
      fullHashBytes,
      Buffer.from([0x12, detailMsg.length]),
      detailMsg,
    ]);
    const durationMsg = Buffer.from([0x08, 0xac, 0x02]); // 300s
    const protoPayload = Buffer.concat([
      Buffer.from([0x0a, fullHashEntry.length]),
      fullHashEntry,
      Buffer.from([0x12, durationMsg.length]),
      durationMsg,
    ]);

    const protoProvider = new GoogleSafeBrowsingProvider({
      enabled: true,
      apiKey: 'mock-key',
      fetchImpl: async () =>
        new Response(protoPayload, {
          status: 200,
          headers: { 'Content-Type': 'application/x-protobuf' },
        }),
    });

    const listed = await protoProvider.lookup({ normalizedUrl: targetUrl, timeoutMs: 4000 });
    expect(listed.status).toBe('listed');
    expect(listed.threatCategories).toEqual(['Phishing / Social Engineering']);

    const badProtoProvider = new GoogleSafeBrowsingProvider({
      enabled: true,
      apiKey: 'mock-key',
      fetchImpl: async () =>
        new Response(new Uint8Array([0x0a, 0x7f]), {
          status: 200,
          headers: { 'Content-Type': 'application/x-protobuf' },
        }),
    });
    const invalid = await badProtoProvider.lookup({ normalizedUrl: targetUrl, timeoutMs: 4000 });
    expect(invalid.status).toBe('error');
  });

  it('UrlhausProvider handles listed, no_results, 429 rate-limit, and missing credentials honestly', async () => {
    const listedProvider = new UrlhausProvider({
      enabled: true,
      authKey: 'mock-auth-key',
      fetchImpl: async () => new Response(JSON.stringify(urlhausListedFixture), { status: 200 }),
    });
    const listedRes = await listedProvider.lookup({
      normalizedUrl: 'https://bad-apk.example/app.apk',
      timeoutMs: 4000,
    });
    expect(listedRes.status).toBe('listed');
    expect(listedRes.threatCategories).toEqual(['Malware Download']);
    expect(listedRes.urlStatus).toBe('online');

    const noMatchProvider = new UrlhausProvider({
      enabled: true,
      authKey: 'mock-auth-key',
      fetchImpl: async () => new Response(JSON.stringify(urlhausNoResultsFixture), { status: 200 }),
    });
    expect(
      (await noMatchProvider.lookup({ normalizedUrl: 'https://ok.example', timeoutMs: 4000 })).status,
    ).toBe('no-match');

    const rateLimitedProvider = new UrlhausProvider({
      enabled: true,
      authKey: 'mock-auth-key',
      fetchImpl: async () => new Response('rate limit', { status: 429 }),
    });
    expect(
      (await rateLimitedProvider.lookup({ normalizedUrl: 'https://ok.example', timeoutMs: 4000 }))
        .status,
    ).toBe('rate-limited');

    const unconfigured = new UrlhausProvider({ enabled: true, authKey: '' });
    expect(unconfigured.isConfigured()).toBe(false);
    expect(
      (await unconfigured.lookup({ normalizedUrl: 'https://ok.example', timeoutMs: 4000 })).status,
    ).toBe('unavailable');
  });

  it('POST /api/reputation enforces consent, validates payloads, and enforces rate limits', async () => {
    const noConsent = new Request('http://localhost/api/reputation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.10' },
      body: JSON.stringify({
        url: 'https://example.com',
        providers: ['google-safe-browsing'],
        consent: false,
      }),
    });
    const noConsentRes = await reputationPost(noConsent);
    expect(noConsentRes.status).toBe(400);
    const noConsentJson = (await noConsentRes.json()) as { error: { code: string } };
    expect(noConsentJson.error.code).toBe('CONSENT_REQUIRED');

    // Sensitive/internal URL returns safe local-only/not-checked result cleanly
    const internalReq = new Request('http://localhost/api/reputation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.11' },
      body: JSON.stringify({
        url: 'http://127.0.0.1:8080/admin',
        providers: ['google-safe-browsing', 'urlhaus'],
        consent: true,
      }),
    });
    const internalRes = await reputationPost(internalReq);
    expect(internalRes.status).toBe(200);
    expect(internalRes.headers.get('Cache-Control')).toBe('no-store');
    const internalJson = (await internalRes.json()) as {
      success: boolean;
      data: { assessmentStatus: string; providers: { status: string }[] };
    };
    expect(internalJson.success).toBe(true);
    expect(internalJson.data.assessmentStatus).toBe('local-only');
    expect(internalJson.data.providers.every((p) => p.status === 'not-checked')).toBe(true);

    // Rate limit enforcement (20 req/min default)
    for (let i = 0; i < 20; i++) {
      const okReq = new Request('http://localhost/api/reputation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.88' },
        body: JSON.stringify({ url: `https://example.com/check/${i}`, consent: true }),
      });
      expect((await reputationPost(okReq)).status).toBe(200);
    }
    const blockedReq = new Request('http://localhost/api/reputation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.88' },
      body: JSON.stringify({ url: 'https://example.com/overflow', consent: true }),
    });
    expect((await reputationPost(blockedReq)).status).toBe(429);
  });

  it('VirusTotalUrlProvider and AlienVaultOtxProvider handle listed, allowlisted, and 404 results', async () => {
    const vtListed = new VirusTotalUrlProvider({
      enabled: true,
      apiKey: 'mock-vt-key',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            data: { attributes: { last_analysis_stats: { malicious: 3, suspicious: 1 } } },
          }),
          { status: 200 },
        ),
    });
    const vtRes = await vtListed.lookup({ normalizedUrl: 'https://bad.example/login', timeoutMs: 4000 });
    expect(vtRes.status).toBe('listed');
    expect(vtRes.providerId).toBe('virustotal');

    const vtMissing = new VirusTotalUrlProvider({
      enabled: true,
      apiKey: 'mock-vt-key',
      fetchImpl: async () => new Response('not found', { status: 404 }),
    });
    expect((await vtMissing.lookup({ normalizedUrl: 'https://new.example', timeoutMs: 4000 })).status).toBe(
      'no-match',
    );

    const otxAllowlisted = new AlienVaultOtxProvider({
      enabled: true,
      apiKey: 'mock-otx-key',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            pulse_info: { count: 12, pulses: [{ tags: ['phishing'] }] },
            validation: [{ source: 'whitelist', name: 'Top popular domain' }],
          }),
          { status: 200 },
        ),
    });
    expect(
      (await otxAllowlisted.lookup({ normalizedUrl: 'https://example.com/', timeoutMs: 4000 })).status,
    ).toBe('no-match');

    const otxListed = new AlienVaultOtxProvider({
      enabled: true,
      apiKey: 'mock-otx-key',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            pulse_info: { count: 2, pulses: [{ tags: ['credential-theft'] }] },
            validation: [],
          }),
          { status: 200 },
        ),
    });
    const otxRes = await otxListed.lookup({ normalizedUrl: 'https://phish.example/', timeoutMs: 4000 });
    expect(otxRes.status).toBe('listed');
    expect(otxRes.threatCategories).toEqual(['credential-theft']);
  });
});
