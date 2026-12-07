export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimitService {
  checkClient(clientKey: string, nowMs?: number): RateLimitDecision;
  isProviderCoolingDown(providerId: string, nowMs?: number): boolean;
  setProviderCooldown(providerId: string, durationMs: number, nowMs?: number): void;
  reset(): void;
}
