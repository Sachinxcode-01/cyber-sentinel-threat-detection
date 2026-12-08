import { NextResponse } from 'next/server';
import {
  ASSISTANT_LIMITS,
  getPublicAssistantProviderStatus,
} from '@/config/assistant.config';
import { validateApiCsrf } from '@/core/security/csrf';
import { SlidingWindowRateLimiter } from '@/core/security/rate-limiter';
import { getClientIpKey } from '@/core/security/request-guards';
import { assistantRequestSchema } from '@/features/assistant/schemas/assistant.schema';
import { generateAssistantGuidance } from '@/services/assistant/assistant.service';

const assistantRateLimiter = new SlidingWindowRateLimiter(60_000, 20);

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  extraHeaders?: Record<string, string>,
) {
  return NextResponse.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

export async function GET() {
  const providers = getPublicAssistantProviderStatus();
  const hasCloudProvider =
    providers.gemini.configured ||
    providers.openrouter.configured ||
    providers.openai.configured ||
    providers.ollama.configured;

  return jsonResponse(
    {
      success: true,
      data: {
        providers,
        hasCloudProvider,
        fallbackOrder: ['gemini', 'openrouter', 'openai', 'ollama', 'local-guidance'],
      },
    },
    200,
  );
}

export async function POST(request: Request) {
  const csrf = validateApiCsrf(request);
  if (!csrf.ok) {
    return jsonResponse(
      { success: false, error: { code: 'FORBIDDEN_ORIGIN', message: csrf.reason } },
      403,
    );
  }

  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return jsonResponse(
      {
        success: false,
        error: {
          code: 'UNSUPPORTED_MEDIA_TYPE',
          message: 'Content-Type must be application/json.',
        },
      },
      415,
    );
  }

  const rate = assistantRateLimiter.check(getClientIpKey(request));
  if (!rate.allowed) {
    return jsonResponse(
      {
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many assistant requests. Please wait a moment before trying again.',
        },
      },
      429,
      { 'Retry-After': String(rate.retryAfterSeconds) },
    );
  }

  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > ASSISTANT_LIMITS.maxBodyBytes) {
    return jsonResponse(
      {
        success: false,
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request payload exceeds the maximum allowed size.',
        },
      },
      413,
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return jsonResponse(
      {
        success: false,
        error: { code: 'MALFORMED_JSON', message: 'Request body must be valid JSON.' },
      },
      400,
    );
  }

  const validated = assistantRequestSchema.safeParse(parsedJson);
  if (!validated.success) {
    return jsonResponse(
      {
        success: false,
        error: {
          code: 'INVALID_INPUT',
          message: validated.error.issues[0]?.message ?? 'Invalid assistant request.',
        },
      },
      400,
    );
  }

  if (
    validated.data.preferredProvider !== 'local' &&
    validated.data.preferredProvider !== 'auto' &&
    !validated.data.consent
  ) {
    return jsonResponse(
      {
        success: false,
        error: {
          code: 'CONSENT_REQUIRED',
          message: 'Explicit consent is required before sending redacted prompts to an external AI provider.',
        },
      },
      400,
    );
  }

  try {
    const result = await generateAssistantGuidance(validated.data, request.signal);
    return jsonResponse({ success: true, data: result }, 200);
  } catch {
    return jsonResponse(
      {
        success: false,
        error: {
          code: 'ASSISTANT_ERROR',
          message: 'Unable to generate security guidance right now.',
        },
      },
      500,
    );
  }
}
