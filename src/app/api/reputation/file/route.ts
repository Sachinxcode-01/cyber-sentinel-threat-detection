import { NextResponse } from 'next/server';
import { z } from 'zod';
import { validateApiCsrf } from '@/core/security/csrf';
import { getClientIpKey } from '@/core/security/request-guards';
import {
  ALLOWED_FILE_REPUTATION_PROVIDERS,
  executeFileReputationLookup,
} from '@/services/intelligence/file-reputation.service';
import { reputationRateLimitService } from '@/services/rate-limit/rate-limit.service';
import { checkDistributedOrLocalRateLimit } from '@/services/rate-limit/upstash-rate-limit.adapter';

const MAX_BODY_BYTES = 4 * 1024; // 4 KB strict JSON cap — never accepts binary APK uploads

const fileReputationRequestSchema = z.object({
  sha256: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/i, 'SHA-256 hash must be exactly 64 hexadecimal characters.')
    .transform((v) => v.toLowerCase()),
  provider: z.enum(ALLOWED_FILE_REPUTATION_PROVIDERS).default('virustotal'),
  consent: z.boolean().refine((val) => val === true, {
    message: 'Explicit user consent is required before sending a SHA-256 hash externally.',
  }),
});

function errorResponse(
  code: string,
  message: string,
  status: number,
  extraHeaders?: Record<string, string>,
) {
  return NextResponse.json(
    {
      success: false,
      error: { code, message },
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
        'Content-Type must be application/json. Binary APK uploads are never accepted.',
        415,
      );
    }

    const clientKey = `file:${getClientIpKey(request)}`;
    const rateDecision = await checkDistributedOrLocalRateLimit(
      'reputation-file',
      clientKey,
      60_000,
      20,
      () => reputationRateLimitService.checkClient(clientKey),
    );
    if (!rateDecision.allowed) {
      return errorResponse(
        'RATE_LIMIT_EXCEEDED',
        'Too many file reputation requests. Please wait before trying again.',
        429,
        { 'Retry-After': String(rateDecision.retryAfterSeconds) },
      );
    }

    const declaredLen = request.headers.get('content-length');
    if (declaredLen && Number(declaredLen) > MAX_BODY_BYTES) {
      return errorResponse(
        'PAYLOAD_TOO_LARGE',
        'Request body exceeds the 4 KB JSON limit.',
        413,
      );
    }

    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return errorResponse(
        'PAYLOAD_TOO_LARGE',
        'Request body exceeds the 4 KB JSON limit.',
        413,
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      return errorResponse('MALFORMED_JSON', 'Request body must be valid JSON.', 400);
    }

    const validated = fileReputationRequestSchema.safeParse(parsedJson);
    if (!validated.success) {
      const firstIssue = validated.error.issues[0];
      const isConsentError = firstIssue?.path.includes('consent');
      return errorResponse(
        isConsentError ? 'CONSENT_REQUIRED' : 'INVALID_INPUT',
        firstIssue?.message ?? 'Invalid file reputation request.',
        400,
      );
    }

    const data = await executeFileReputationLookup({
      sha256: validated.data.sha256,
      provider: validated.data.provider,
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
      'An unexpected error occurred while checking file hash reputation.',
      500,
    );
  }
}
