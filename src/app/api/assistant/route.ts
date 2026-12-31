import { NextResponse } from 'next/server';
import {
  ASSISTANT_LIMITS,
  ASSISTANT_MODEL_CATALOG,
  getPublicAssistantProviderStatus,
} from '@/config/assistant.config';
import { validateApiCsrf } from '@/core/security/csrf';
import { SlidingWindowRateLimiter } from '@/core/security/rate-limiter';
import { getClientIpKey } from '@/core/security/request-guards';
import { assistantRequestSchema } from '@/features/assistant/schemas/assistant.schema';
import { createSupabaseRequestContext } from '@/lib/supabase/context';
import {
  generateAssistantGuidance,
  streamAssistantGuidance,
} from '@/services/assistant/assistant.service';
import { checkDistributedOrLocalRateLimit } from '@/services/rate-limit/upstash-rate-limit.adapter';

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
        models: ASSISTANT_MODEL_CATALOG,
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

  const clientKey = getClientIpKey(request);
  const rate = await checkDistributedOrLocalRateLimit('assistant', clientKey, 60_000, 20, () =>
    assistantRateLimiter.check(clientKey),
  );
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

  const declaredLength = request.headers.get('content-length');
  if (declaredLength && Number(declaredLength) > ASSISTANT_LIMITS.maxBodyBytes) {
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
          message:
            'Explicit consent is required before sending redacted prompts to an external AI provider.',
        },
      },
      400,
    );
  }

  let effectiveInput = validated.data;

  // Enforce authenticated authorization for saved cloud reports/history context
  if (effectiveInput.contextScope === 'saved-reports') {
    const authCtx = await createSupabaseRequestContext(request).catch(() => ({
      data: null,
      error: { message: 'Auth check failed', status: 401 },
    }));

    if (authCtx.error || !authCtx.data?.userClaims) {
      return jsonResponse(
        {
          success: false,
          error: {
            code: 'UNAUTHORIZED_CONTEXT',
            message: 'Sign in to share saved cloud reports with the assistant.',
          },
        },
        401,
      );
    }

    if (!effectiveInput.historySummaries?.length) {
      const { data: rows } = await authCtx.data.supabase
        .from('scan_history')
        .select('scan_id, input_type, risk_score, risk_level, categories, analyzed_content_preview')
        .eq('user_id', authCtx.data.userClaims.id)
        .order('analyzed_at', { ascending: false })
        .limit(6);

      if (Array.isArray(rows) && rows.length > 0) {
        effectiveInput = {
          ...effectiveInput,
          historySummaries: rows.map((row) => ({
            scanId: String(row.scan_id ?? ''),
            inputType: String(row.input_type ?? 'text'),
            riskScore: Number(row.risk_score ?? 0),
            riskLevel: String(row.risk_level ?? 'low'),
            categories: Array.isArray(row.categories) ? row.categories.map(String) : [],
            preview: String(row.analyzed_content_preview ?? ''),
          })),
        };
      }
    }
  }

  try {
    if (!effectiveInput.stream) {
      const result = await generateAssistantGuidance(effectiveInput, request.signal);
      return jsonResponse({ success: true, data: result }, 200);
    }

    const encoder = new TextEncoder();
    let streamClosed = false;
    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (event: string, data: unknown) => {
          if (streamClosed || request.signal.aborted) return;
          try {
            controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
          } catch {
            streamClosed = true;
          }
        };

        try {
          const result = await streamAssistantGuidance(
            effectiveInput,
            {
              onTools: (meta) => {
                if (meta.toolCalls.length > 0 || meta.assessmentCards.length > 0) {
                  sendEvent('tools', meta);
                }
              },
              onDelta: (text) => {
                if (text) {
                  sendEvent('delta', { text });
                }
              },
            },
            request.signal,
          );

          sendEvent('done', {
            provider: result.provider,
            model: result.model,
            fallbackUsed: result.fallbackUsed,
            redactedApplied: result.redactedApplied,
            toolCalls: result.toolCalls,
            citations: result.citations,
            assessmentCards: result.assessmentCards,
          });
        } catch {
          sendEvent('error', { message: 'Stream interrupted.' });
        } finally {
          if (!streamClosed) {
            streamClosed = true;
            try {
              controller.close();
            } catch {
              // Stream already cancelled by client disconnect.
            }
          }
        }
      },
      cancel() {
        streamClosed = true;
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-store, no-transform',
        Connection: 'keep-alive',
        'X-Content-Type-Options': 'nosniff',
      },
    });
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
