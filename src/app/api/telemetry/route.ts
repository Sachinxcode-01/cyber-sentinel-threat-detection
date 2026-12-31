import { NextResponse } from 'next/server';
import { SlidingWindowRateLimiter } from '@/core/security/rate-limiter';
import { getClientIpKey } from '@/core/security/request-guards';
import { checkDistributedOrLocalRateLimit } from '@/services/rate-limit/upstash-rate-limit.adapter';
import { getLiveTelemetryFeed } from '@/services/telemetry/live-feed.service';

const telemetryRateLimiter = new SlidingWindowRateLimiter(60_000, 120);

export async function GET(request: Request) {
  try {
    const clientKey = getClientIpKey(request);
    const rate = await checkDistributedOrLocalRateLimit('telemetry', clientKey, 60_000, 120, () =>
      telemetryRateLimiter.check(clientKey),
    );
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many telemetry requests. Please wait before refreshing.',
          },
        },
        {
          status: 429,
          headers: {
            'Cache-Control': 'no-store',
            'Retry-After': String(rate.retryAfterSeconds),
          },
        },
      );
    }

    const url = new URL(request.url);
    const forceRefresh = url.searchParams.get('refresh') === 'true';
    const feed = await getLiveTelemetryFeed({ forceRefresh });

    return NextResponse.json(
      {
        success: true,
        data: feed,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'TELEMETRY_ERROR',
          message: 'Unable to retrieve threat indicator telemetry.',
        },
      },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  }
}
