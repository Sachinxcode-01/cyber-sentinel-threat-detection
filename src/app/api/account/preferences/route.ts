import { NextResponse } from 'next/server';
import { z } from 'zod';
import { validateApiCsrf } from '@/core/security/csrf';
import { accountMutationRateLimiter } from '@/core/security/rate-limit';
import { getClientIpKey } from '@/core/security/request-guards';
import { createSupabaseRequestContext } from '@/lib/supabase/context';
import { isValidRetentionDays } from '@/core/history/retention-policy';
import type { RetentionDays } from '@/core/history/types';

const MAX_BODY_BYTES = 4 * 1024;
const DEFAULT_RETENTION_DAYS: RetentionDays = 90;

const updateRetentionSchema = z.object({
  retentionDays: z.union([
    z.literal(7),
    z.literal(30),
    z.literal(90),
    z.literal(365),
    z.literal(-1),
  ]),
});

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function GET(request: Request) {
  const rate = accountMutationRateLimiter.check(`preferences-read:${getClientIpKey(request)}`);
  if (!rate.allowed) {
    return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests.', 429);
  }

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx?.userClaims) {
    return errorResponse('UNAUTHORIZED', 'Authentication required.', 401);
  }

  const { data: prefs, error: dbError } = await ctx.supabase
    .from('user_preferences')
    .select('retention_days')
    .eq('user_id', ctx.userClaims.id)
    .maybeSingle();

  if (dbError) {
    return errorResponse('FETCH_FAILED', 'Unable to load preferences.', 500);
  }

  const retentionDays: RetentionDays =
    prefs && isValidRetentionDays(prefs.retention_days)
      ? prefs.retention_days
      : DEFAULT_RETENTION_DAYS;

  return NextResponse.json(
    { success: true, data: { retentionDays } },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function PATCH(request: Request) {
  const csrf = validateApiCsrf(request);
  if (!csrf.ok) {
    return errorResponse('FORBIDDEN_ORIGIN', csrf.reason, 403);
  }

  const rate = accountMutationRateLimiter.check(`preferences-write:${getClientIpKey(request)}`);
  if (!rate.allowed) {
    return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests.', 429);
  }

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx?.userClaims) {
    return errorResponse('UNAUTHORIZED', 'Authentication required.', 401);
  }

  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return errorResponse('PAYLOAD_TOO_LARGE', 'Request body exceeds maximum size.', 413);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return errorResponse('MALFORMED_JSON', 'Request body must be valid JSON.', 400);
  }

  const validated = updateRetentionSchema.safeParse(parsed);
  if (!validated.success) {
    return errorResponse(
      'INVALID_INPUT',
      validated.error.issues[0]?.message ?? 'Invalid retention preference.',
      400,
    );
  }

  const { error: dbError } = await ctx.supabase
    .from('user_preferences')
    .upsert(
      {
        user_id: ctx.userClaims.id,
        retention_days: validated.data.retentionDays,
      },
      { onConflict: 'user_id' },
    );

  if (dbError) {
    return errorResponse('UPDATE_FAILED', 'Unable to save retention preference.', 500);
  }

  return NextResponse.json(
    { success: true, data: { retentionDays: validated.data.retentionDays } },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
