import { readUpstashConfigFromEnv, type UpstashConfig } from '@/services/rate-limit/upstash-rate-limit.adapter';

/**
 * Zero-dependency Upstash Redis REST cache adapter for multi-instance deployments.
 * Stores JSON-serialized values with opaque keys (callers should hash targets via HMAC)
 * and degrades gracefully to cache misses if the remote store fails.
 */
export class UpstashCacheAdapter<T> {
  private readonly restUrl: string;
  private readonly restToken: string;
  private readonly keyPrefix: string;
  private readonly fetchImpl: typeof fetch;

  constructor(config: UpstashConfig, fetchImpl: typeof fetch = fetch) {
    this.restUrl = config.restUrl.replace(/\/+$/, '');
    this.restToken = config.restToken;
    this.keyPrefix = config.keyPrefix || 'cybersentinel';
    this.fetchImpl = fetchImpl;
  }

  private formatKey(key: string): string {
    return `${this.keyPrefix}:cache:${key}`;
  }

  async get(key: string): Promise<T | undefined> {
    try {
      const response = await this.fetchImpl(`${this.restUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.restToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([['GET', this.formatKey(key)]]),
      });
      if (!response.ok) return undefined;
      const payload = (await response.json()) as Array<{ result?: string | null }>;
      const raw = payload?.[0]?.result;
      if (typeof raw !== 'string') return undefined;
      return JSON.parse(raw) as T;
    } catch {
      return undefined;
    }
  }

  async set(key: string, value: T, ttlMs: number): Promise<boolean> {
    if (ttlMs <= 0) return false;
    try {
      const response = await this.fetchImpl(`${this.restUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.restToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['SET', this.formatKey(key), JSON.stringify(value), 'PX', String(Math.floor(ttlMs))],
        ]),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async delete(key: string): Promise<boolean> {
    try {
      const response = await this.fetchImpl(`${this.restUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.restToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([['DEL', this.formatKey(key)]]),
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}

export function createDistributedCacheFromEnv<T>(
  env: Record<string, string | undefined> = process.env,
): UpstashCacheAdapter<T> | null {
  const config = readUpstashConfigFromEnv(env);
  return config ? new UpstashCacheAdapter<T>(config) : null;
}
