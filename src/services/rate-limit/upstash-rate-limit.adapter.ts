import type { RateLimitDecision } from '@/core/security/rate-limiter';

export interface UpstashConfig {
  restUrl: string;
  restToken: string;
  keyPrefix?: string;
}

export interface DistributedRateLimitResult extends RateLimitDecision {
  source: 'upstash' | 'fallback';
}

/**
 * Resolves Upstash Redis REST credentials from environment variables.
 * Returns null when multi-instance distributed rate limiting is not configured.
 */
export function readUpstashConfigFromEnv(
  env: Record<string, string | undefined> = process.env,
): UpstashConfig | null {
  const restUrl = env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, '');
  const restToken = env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!restUrl || !restToken) return null;
  if (!restUrl.startsWith('https://') && !restUrl.startsWith('http://')) return null;
  return {
    restUrl,
    restToken,
    keyPrefix: env.UPSTASH_KEY_PREFIX?.trim() || 'cybersentinel',
  };
}

/**
 * Zero-dependency Upstash Redis REST fixed/sliding-window rate limiter adapter
 * for multi-instance deployments. Falls back cleanly via `fallbackCheck` if the
 * remote store is unreachable so API availability is preserved.
 */
export class UpstashRateLimitAdapter {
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

  private formatKey(scope: string, id: string): string {
    return `${this.keyPrefix}:rl:${scope}:${id}`;
  }

  async check(
    scope: string,
    id: string,
    windowMs: number,
    maxRequests: number,
    nowMs = Date.now(),
  ): Promise<DistributedRateLimitResult> {
    const key = this.formatKey(scope, id);
    const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
    const bucketKey = `${key}:${Math.floor(nowMs / windowMs)}`;

    try {
      const response = await this.fetchImpl(`${this.restUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.restToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', bucketKey],
          ['EXPIRE', bucketKey, String(windowSec), 'NX'],
          ['PTTL', bucketKey],
        ]),
      });

      if (!response.ok) {
        return {
          allowed: true,
          remaining: maxRequests,
          retryAfterSeconds: 0,
          source: 'fallback',
        };
      }

      const payload = (await response.json()) as Array<{ result?: number }>;
      const count = Number(payload?.[0]?.result ?? 1);
      const pttl = Number(payload?.[2]?.result ?? windowMs);
      const retryAfterMs = pttl > 0 ? pttl : windowMs;

      if (count > maxRequests) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
          source: 'upstash',
        };
      }

      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - count),
        retryAfterSeconds: 0,
        source: 'upstash',
      };
    } catch {
      return {
        allowed: true,
        remaining: maxRequests,
        retryAfterSeconds: 0,
        source: 'fallback',
      };
    }
  }

  async setCooldown(providerId: string, durationMs: number): Promise<boolean> {
    const key = this.formatKey('cooldown', providerId);
    const ttlMs = Math.max(1000, Math.floor(durationMs));
    try {
      const response = await this.fetchImpl(`${this.restUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.restToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([['SET', key, '1', 'PX', String(ttlMs)]]),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async isCoolingDown(providerId: string): Promise<boolean> {
    const key = this.formatKey('cooldown', providerId);
    try {
      const response = await this.fetchImpl(`${this.restUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.restToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([['EXISTS', key]]),
      });
      if (!response.ok) return false;
      const payload = (await response.json()) as Array<{ result?: number }>;
      return Number(payload?.[0]?.result ?? 0) === 1;
    } catch {
      return false;
    }
  }
}

export function createDistributedRateLimiterFromEnv(
  env: Record<string, string | undefined> = process.env,
): UpstashRateLimitAdapter | null {
  const config = readUpstashConfigFromEnv(env);
  return config ? new UpstashRateLimitAdapter(config) : null;
}

const singletonDistributedLimiter = createDistributedRateLimiterFromEnv();

/**
 * Checks the Upstash distributed rate limiter when configured, falling back to
 * the provided process-local check when unconfigured or unreachable.
 */
export async function checkDistributedOrLocalRateLimit(
  scope: string,
  id: string,
  windowMs: number,
  maxRequests: number,
  localCheck: () => RateLimitDecision,
): Promise<RateLimitDecision> {
  if (!singletonDistributedLimiter) {
    return localCheck();
  }
  const res = await singletonDistributedLimiter.check(scope, id, windowMs, maxRequests);
  return res.source === 'fallback' ? localCheck() : res;
}
