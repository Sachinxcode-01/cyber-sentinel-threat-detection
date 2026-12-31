import { NextResponse } from 'next/server';
import { z } from 'zod';
import { SlidingWindowRateLimiter } from '@/core/security/rate-limiter';
import { getClientIpKey, isSameOriginRequest } from '@/core/security/request-guards';
import { checkDistributedOrLocalRateLimit } from '@/services/rate-limit/upstash-rate-limit.adapter';

const analyticsRateLimiter = new SlidingWindowRateLimiter(60_000, 300);

const analyticsEventSchema = z.object({
  event: z.enum([
    'page_view',
    'web_vital',
    'scan_completed',
    'cta_clicked',
    'contact_submitted',
    'consent_updated',
    'landing_view',
    'hero_scan_clicked',
    'dashboard_clicked',
    'feature_opened',
    'demo_started',
    'demo_completed',
    'faq_expanded',
    'emergency_help_clicked',
    'official_resource_clicked',
    'registration_clicked',
  ]),
  path: z.string().max(120).optional(),
  meta: z
    .record(z.string().max(32), z.union([z.string().max(64), z.number(), z.boolean()]))
    .optional(),
  timestamp: z.string().max(40).optional(),
});

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { success: false, error: 'Forbidden origin' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return NextResponse.json(
        { success: false, error: 'Unsupported media type' },
        { status: 415, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const clientKey = getClientIpKey(request);
    const rate = await checkDistributedOrLocalRateLimit('analytics', clientKey, 60_000, 300, () =>
      analyticsRateLimiter.check(clientKey),
    );
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Rate limit exceeded' },
        {
          status: 429,
          headers: {
            'Cache-Control': 'no-store',
            'Retry-After': String(rate.retryAfterSeconds),
          },
        },
      );
    }

    const declaredLength = request.headers.get('content-length');
    if (declaredLength && Number(declaredLength) > 2048) {
      return NextResponse.json(
        { success: false, error: 'Payload too large' },
        { status: 413, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const rawBody = await request.text();
    if (rawBody.length > 2048) {
      return NextResponse.json(
        { success: false, error: 'Payload too large' },
        { status: 413, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const parsedJson = JSON.parse(rawBody) as unknown;
    const validated = analyticsEventSchema.safeParse(parsedJson);
    if (!validated.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid analytics event' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    return NextResponse.json(
      { success: true, accepted: true, event: validated.data.event },
      { status: 202, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      { success: false, error: 'Malformed request' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
