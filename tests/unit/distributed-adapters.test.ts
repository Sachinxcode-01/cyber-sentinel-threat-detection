import { describe, expect, it, vi } from 'vitest';
import { UpstashCacheAdapter } from '@/services/cache/upstash-cache.adapter';
import {
  UpstashRateLimitAdapter,
  readUpstashConfigFromEnv,
} from '@/services/rate-limit/upstash-rate-limit.adapter';

describe('distributed Upstash REST adapters', () => {
  it('returns null config when credentials are missing or invalid', () => {
    expect(readUpstashConfigFromEnv({})).toBeNull();
    expect(readUpstashConfigFromEnv({ UPSTASH_REDIS_REST_URL: 'ftp://bad', UPSTASH_REDIS_REST_TOKEN: 't' })).toBeNull();
    expect(
      readUpstashConfigFromEnv({
        UPSTASH_REDIS_REST_URL: 'https://example.upstash.io/',
        UPSTASH_REDIS_REST_TOKEN: 'secret-token',
      }),
    ).toEqual({
      restUrl: 'https://example.upstash.io',
      restToken: 'secret-token',
      keyPrefix: 'cybersentinel',
    });
  });

  it('enforces distributed rate limit thresholds and falls back safely on error', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ result: 2 }, { result: 1 }, { result: 45000 }]), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ result: 4 }, { result: 0 }, { result: 30000 }]), { status: 200 }),
      )
      .mockRejectedValueOnce(new Error('network down'));

    const limiter = new UpstashRateLimitAdapter(
      { restUrl: 'https://example.upstash.io', restToken: 'tok', keyPrefix: 'cs' },
      fetchMock,
    );

    const allowed = await limiter.check('client', 'ip-hash', 60_000, 3, 120_000);
    expect(allowed).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 0, source: 'upstash' });

    const blocked = await limiter.check('client', 'ip-hash', 60_000, 3, 120_000);
    expect(blocked).toEqual({ allowed: false, remaining: 0, retryAfterSeconds: 30, source: 'upstash' });

    const degraded = await limiter.check('client', 'ip-hash', 60_000, 3, 120_000);
    expect(degraded.allowed).toBe(true);
    expect(degraded.source).toBe('fallback');
  });

  it('supports provider cooldown set/check via pipeline', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify([{ result: 'OK' }]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ result: 1 }]), { status: 200 }));

    const limiter = new UpstashRateLimitAdapter(
      { restUrl: 'https://example.upstash.io', restToken: 'tok' },
      fetchMock,
    );

    expect(await limiter.setCooldown('virustotal', 10_000)).toBe(true);
    expect(await limiter.isCoolingDown('virustotal')).toBe(true);
  });

  it('reads, writes, deletes, and handles failures gracefully in UpstashCacheAdapter', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify([{ result: 'OK' }]), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ result: JSON.stringify({ score: 82 }) }]), { status: 200 }),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify([{ result: 1 }]), { status: 200 }))
      .mockResolvedValueOnce(new Response('error', { status: 500 }));

    const cache = new UpstashCacheAdapter<{ score: number }>(
      { restUrl: 'https://example.upstash.io', restToken: 'tok' },
      fetchMock,
    );

    expect(await cache.set('hmac-key', { score: 82 }, 30_000)).toBe(true);
    expect(await cache.get('hmac-key')).toEqual({ score: 82 });
    expect(await cache.delete('hmac-key')).toBe(true);
    expect(await cache.get('hmac-key')).toBeUndefined();
    expect(await cache.set('hmac-key', { score: 1 }, 0)).toBe(false);
  });
});
