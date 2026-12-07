import { createHmac } from 'node:crypto';
import type { CacheEntry, CacheProvider } from '@/services/cache/cache.interface';

/**
 * Derives an opaque HMAC-SHA256 cache key so raw submitted URLs are never
 * stored as readable strings inside process memory caches.
 */
export function createHmacCacheKey(
  namespace: string,
  canonicalTarget: string,
  secret: string,
): string {
  return createHmac('sha256', secret)
    .update(`${namespace}:${canonicalTarget}`)
    .digest('hex');
}

export class BoundedMemoryCache<T> implements CacheProvider<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly inFlight = new Map<string, Promise<T>>();
  private readonly maxEntries: number;

  constructor(maxEntries = 500) {
    this.maxEntries = Math.max(10, maxEntries);
  }

  get(key: string, nowMs = Date.now()): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;

    if (nowMs >= entry.expiresAtMs) {
      this.store.delete(key);
      return undefined;
    }

    // Refresh insertion order for basic LRU behavior
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, ttlMs: number, nowMs = Date.now()): void {
    if (ttlMs <= 0) return;

    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      this.purgeExpired(nowMs);
      if (this.store.size >= this.maxEntries) {
        const oldestKey = this.store.keys().next().value;
        if (oldestKey !== undefined) {
          this.store.delete(oldestKey);
        }
      }
    }

    this.store.set(key, {
      value,
      createdAtMs: nowMs,
      expiresAtMs: nowMs + ttlMs,
    });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
    this.inFlight.clear();
  }

  size(): number {
    return this.store.size;
  }

  purgeExpired(nowMs = Date.now()): number {
    let removed = 0;
    for (const [key, entry] of this.store.entries()) {
      if (nowMs >= entry.expiresAtMs) {
        this.store.delete(key);
        removed += 1;
      }
    }
    return removed;
  }

  async coalesce(key: string, factory: () => Promise<T>): Promise<T> {
    const existing = this.inFlight.get(key);
    if (existing) {
      return existing;
    }
    const promise = factory().finally(() => {
      this.inFlight.delete(key);
    });
    this.inFlight.set(key, promise);
    return promise;
  }
}
