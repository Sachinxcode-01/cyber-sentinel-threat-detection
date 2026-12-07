interface BucketEntry {
  timestamps: number[];
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const MAX_TRACKED_CLIENTS = 2000;

export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, BucketEntry>();
  private readonly windowMs: number;
  private readonly maxRequests: number;

  constructor(windowMs = 60_000, maxRequests = 30) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
  }

  check(clientKey: string, nowMs = Date.now()): RateLimitDecision {
    const cutoff = nowMs - this.windowMs;
    const entry = this.buckets.get(clientKey);
    const active = entry ? entry.timestamps.filter((t) => t > cutoff) : [];

    if (active.length >= this.maxRequests) {
      const oldest = active[0] ?? nowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + this.windowMs - nowMs) / 1000));
      this.buckets.set(clientKey, { timestamps: active });
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    if (this.buckets.size >= MAX_TRACKED_CLIENTS && !this.buckets.has(clientKey)) {
      const firstKey = this.buckets.keys().next().value;
      if (firstKey !== undefined) {
        this.buckets.delete(firstKey);
      }
    }

    active.push(nowMs);
    this.buckets.set(clientKey, { timestamps: active });

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - active.length),
      retryAfterSeconds: 0,
    };
  }

  reset(): void {
    this.buckets.clear();
  }
}

export const scanApiRateLimiter = new SlidingWindowRateLimiter(60_000, 30);
