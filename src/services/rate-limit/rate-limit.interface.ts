import type { RateLimitDecision } from '@/core/security/rate-limiter';

export type { RateLimitDecision };

export interface RateLimitService {
  checkClient(clientKey: string, nowMs?: number): RateLimitDecision;
  checkProviderBudget(providerId: string, nowMs?: number): RateLimitDecision;
  isProviderCoolingDown(providerId: string, nowMs?: number): boolean;
  setProviderCooldown(providerId: string, durationMs: number, nowMs?: number): void;
  reset(): void;
}
