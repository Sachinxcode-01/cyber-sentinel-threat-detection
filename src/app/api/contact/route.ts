import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { SlidingWindowRateLimiter } from '@/core/security/rate-limiter';
import {
  getClientIpKey,
  hasTriggeredHoneypot,
  isSameOriginRequest,
} from '@/core/security/request-guards';
import { contactFormSchema } from '@/lib/contact-schema';

const contactRateLimiter = new SlidingWindowRateLimiter(60_000, 10);

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { success: false, error: 'Cross-origin submissions are not permitted.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return NextResponse.json(
        { success: false, error: 'Content-Type must be application/json.' },
        { status: 415, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const rate = contactRateLimiter.check(getClientIpKey(request));
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Too many requests. Please wait a moment before trying again.',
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

    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 16 * 1024) {
      return NextResponse.json(
        { success: false, error: 'Submission exceeds maximum allowed size.' },
        { status: 413, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const parsedJson = JSON.parse(rawBody) as unknown;
    if (hasTriggeredHoneypot(parsedJson)) {
      return NextResponse.json(
        { success: false, error: 'Automated spam submission rejected.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    const validated = contactFormSchema.safeParse(parsedJson);
    if (!validated.success) {
      return NextResponse.json(
        {
          success: false,
          error: validated.error.issues[0]?.message ?? 'Please review the highlighted form fields.',
        },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const referenceId = `CS-${randomBytes(3).toString('hex').toUpperCase()}`;

    return NextResponse.json(
      {
        success: true,
        data: {
          referenceId,
          category: validated.data.category,
          receivedAt: new Date().toISOString(),
        },
      },
      { status: 201, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      { success: false, error: 'Unable to process your submission right now.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
