import { PROVIDER_DEFAULTS } from '@/config/intelligence.config';
import { SlidingWindowRateLimiter } from '@/core/security/rate-limiter';
import type { RateLimitDecision, RateLimitService } from '@/services/rate-limit/rate-limit.interface';

/**
 * Process-local rate limiting and provider cooldown service for initial single-instance
 * academic deployment. Multi-instance production deployments should back this interface
 * with a shared distributed store (e.g. Redis or edge rate limiter).
 */
export class InMemoryReputationRateLimiter implements RateLimitService {
  private readonly clientLimiter: SlidingWindowRateLimiter;
  private readonly globalProviderBudgetLimiter: SlidingWindowRateLimiter;
  private readonly providerCooldowns = new Map<string, number>();

  constructor(
    windowMs = PROVIDER_DEFAULTS.clientRateLimitWindowMs,
    maxClientRequests = PROVIDER_DEFAULTS.clientRateLimitMaxRequests,
    maxGlobalProviderRequests = 120,
  ) {
    this.clientLimiter = new SlidingWindowRateLimiter(windowMs, maxClientRequests);
    this.globalProviderBudgetLimiter = new SlidingWindowRateLimiter(windowMs, maxGlobalProviderRequests);
  }

  checkClient(clientKey: string, nowMs = Date.now()): RateLimitDecision {
    return this.clientLimiter.check(clientKey, nowMs);
  }

  checkProviderBudget(providerId: string, nowMs = Date.now()): RateLimitDecision {
    return this.globalProviderBudgetLimiter.check(`provider:${providerId}`, nowMs);
  }

  isProviderCoolingDown(providerId: string, nowMs = Date.now()): boolean {
    const until = this.providerCooldowns.get(providerId);
    if (until === undefined) return false;
    if (nowMs >= until) {
      this.providerCooldowns.delete(providerId);
      return false;
    }
    return true;
  }

  setProviderCooldown(providerId: string, durationMs: number, nowMs = Date.now()): void {
    this.providerCooldowns.set(providerId, nowMs + Math.max(1000, durationMs));
  }

  reset(): void {
    this.clientLimiter.reset();
    this.globalProviderBudgetLimiter.reset();
    this.providerCooldowns.clear();
  }
}

export async function runWithBoundedConcurrency<T>(
  tasks: Array<() => Promise<T>>,
  maxConcurrent: number,
): Promise<PromiseSettledResult<T>[]> {
  const limit = Math.max(1, maxConcurrent);
  const results: PromiseSettledResult<T>[] = new Array(tasks.length);
  let nextIdx = 0;

  const workers = Array.from({ length: Math.min(limit, tasks.length) }, async () => {
    while (true) {
      const idx = nextIdx++;
      if (idx >= tasks.length) break;
      const task = tasks[idx];
      if (!task) continue;
      try {
        const value = await task();
        results[idx] = { status: 'fulfilled', value };
      } catch (reason) {
        results[idx] = { status: 'rejected', reason };
      }
    }
  });

  await Promise.all(workers);
  return results;
}

export const reputationRateLimitService = new InMemoryReputationRateLimiter();
