import { NextResponse } from 'next/server';
import { apiScanRequestSchema } from '@/core/security/input-validation';
import { scanApiRateLimiter } from '@/core/security/rate-limiter';
import {
  getClientIpKey,
  hasTriggeredHoneypot,
  isSameOriginRequest,
} from '@/core/security/request-guards';
import { checkDistributedOrLocalRateLimit } from '@/services/rate-limit/upstash-rate-limit.adapter';
import { runDeepThreatScan } from '@/services/threat-engine/deep-scan.service';

const MAX_BODY_BYTES = 32 * 1024; // 32 KB strict request cap

function errorResponse(code: string, message: string, status: number, extraHeaders?: Record<string, string>) {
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

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return errorResponse('FORBIDDEN_ORIGIN', 'Cross-origin requests are not permitted.', 403);
    }

    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return errorResponse(
        'UNSUPPORTED_MEDIA_TYPE',
        'Content-Type must be application/json.',
        415,
      );
    }

    const clientKey = getClientIpKey(request);
    const rateDecision = await checkDistributedOrLocalRateLimit('scan', clientKey, 60_000, 30, () =>
      scanApiRateLimiter.check(clientKey),
    );
    if (!rateDecision.allowed) {
      return errorResponse(
        'RATE_LIMIT_EXCEEDED',
        'Too many scan requests. Please wait before submitting again.',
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

    if (hasTriggeredHoneypot(parsedJson)) {
      return errorResponse('SPAM_REJECTED', 'Automated submission rejected.', 400);
    }

    const validated = apiScanRequestSchema.safeParse(parsedJson);
    if (!validated.success) {
      const msg = validated.error.issues[0]?.message ?? 'Please provide valid content.';
      return errorResponse('INVALID_INPUT', msg, 400);
    }

    // Do not log raw user-submitted content.
    const outcome = await runDeepThreatScan(validated.data.content, {
      mode: validated.data.mode,
      inputType: validated.data.inputType,
      channel: validated.data.channel,
      consentExternalIntel: validated.data.consentExternalIntel,
      signal: request.signal,
    });

    if (!outcome.success) {
      return errorResponse(outcome.code, outcome.error, 400);
    }

    return NextResponse.json(
      {
        success: true,
        data: outcome.data,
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
      'An unexpected error occurred while analyzing the submission.',
      500,
    );
  }
}
