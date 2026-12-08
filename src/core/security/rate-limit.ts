import { SlidingWindowRateLimiter } from '@/core/security/rate-limiter';

/**
 * Application-layer rate limiters complementing Supabase Auth's built-in limits.
 * Note: Process-local sliding windows protect single-instance / dev servers;
 * multi-instance production deployments should additionally configure Cloudflare / Edge WAF
 * rate-limiting rules alongside Supabase Auth rate limits.
 */
export const authSignInRateLimiter = new SlidingWindowRateLimiter(60_000, 12);
export const authSignUpRateLimiter = new SlidingWindowRateLimiter(60_000, 6);
export const authRecoveryRateLimiter = new SlidingWindowRateLimiter(60_000, 5);
export const authVerificationResendRateLimiter = new SlidingWindowRateLimiter(60_000, 4);
export const accountMutationRateLimiter = new SlidingWindowRateLimiter(60_000, 15);
export const accountDeleteRateLimiter = new SlidingWindowRateLimiter(300_000, 5);
