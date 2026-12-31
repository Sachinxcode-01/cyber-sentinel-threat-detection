import { NextResponse } from 'next/server';
import { getIntelligenceRuntimeConfig } from '@/config/intelligence.config';
import { validateApiCsrf } from '@/core/security/csrf';
import { getClientIpKey } from '@/core/security/request-guards';
import { reputationRequestSchema } from '@/core/security/validation';
import { executeReputationLookup } from '@/services/intelligence/intelligence.service';
import { reputationRateLimitService } from '@/services/rate-limit/rate-limit.service';
import { checkDistributedOrLocalRateLimit } from '@/services/rate-limit/upstash-rate-limit.adapter';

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

export async function POST(request: Request) {
  try {
    const csrf = validateApiCsrf(request);
    if (!csrf.ok) {
      return errorResponse('FORBIDDEN_ORIGIN', csrf.reason, 403);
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
    const rateDecision = await checkDistributedOrLocalRateLimit(
      'reputation',
      clientKey,
      60_000,
      20,
      () => reputationRateLimitService.checkClient(clientKey),
    );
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

    const { maxUrlLength } = getIntelligenceRuntimeConfig();
    if (validated.data.url.length > maxUrlLength) {
      return errorResponse(
        'INVALID_INPUT',
        `URL cannot exceed ${maxUrlLength.toLocaleString('en-US')} characters.`,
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

