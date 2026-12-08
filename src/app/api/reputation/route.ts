import { NextResponse } from 'next/server';
import { reputationRequestSchema } from '@/core/security/validation';
import { executeReputationLookup } from '@/services/intelligence/intelligence.service';
import { reputationRateLimitService } from '@/services/rate-limit/rate-limit.service';

const MAX_BODY_BYTES = 16 * 1024; // 16 KB strict cap

function errorResponse(
  code: string,
  message: string,
  status: number,
  extraHeaders?: Record<string, string>,
) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
      },
    },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        ...extraHeaders,
      },
    },
  );
}

function getClientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim().slice(0, 64);
  return 'local-client';
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return errorResponse(
        'UNSUPPORTED_MEDIA_TYPE',
        'Content-Type must be application/json.',
        415,
      );
    }

    const rateDecision = reputationRateLimitService.checkClient(getClientKey(request));
    if (!rateDecision.allowed) {
      return errorResponse(
        'RATE_LIMIT_EXCEEDED',
        'Too many reputation lookup requests. Please wait before trying again.',
        429,
        { 'Retry-After': String(rateDecision.retryAfterSeconds) },
      );
    }

    const declaredLength = request.headers.get('content-length');
    if (declaredLength && Number(declaredLength) > MAX_BODY_BYTES) {
      return errorResponse(
        'PAYLOAD_TOO_LARGE',
        'Request body exceeds the maximum allowed size.',
        413,
      );
    }

    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return errorResponse(
        'PAYLOAD_TOO_LARGE',
        'Request body exceeds the maximum allowed size.',
        413,
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      return errorResponse('MALFORMED_JSON', 'Request body must be valid JSON.', 400);
    }

    const validated = reputationRequestSchema.safeParse(parsedJson);
    if (!validated.success) {
      const firstIssue = validated.error.issues[0];
      const isConsentError = firstIssue?.path.includes('consent');
      return errorResponse(
        isConsentError ? 'CONSENT_REQUIRED' : 'INVALID_INPUT',
        firstIssue?.message ?? 'Invalid reputation request.',
        400,
      );
    }

    // Never log raw user-submitted URLs.
    const data = await executeReputationLookup({
      url: validated.data.url,
      providers: validated.data.providers,
      consent: validated.data.consent,
      signal: request.signal,
    });

    return NextResponse.json(
      {
        success: true,
        data,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  } catch {
    return errorResponse(
      'INTERNAL_ERROR',
      'An unexpected error occurred while checking threat reputation.',
      500,
    );
  }
}

