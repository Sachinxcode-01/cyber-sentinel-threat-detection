import { NextResponse } from 'next/server';
import { z } from 'zod';
import { validateApiCsrf } from '@/core/security/csrf';
import { accountMutationRateLimiter } from '@/core/security/rate-limit';
import { getClientIpKey } from '@/core/security/request-guards';
import { createSupabaseRequestContext } from '@/lib/supabase/context';

const MAX_BODY_BYTES = 32 * 1024;
const MAX_IDS_PER_REQUEST = 200;

const bulkDeleteSchema = z.object({
  /** Specific IDs to delete. If omitted, deletes all records for the user. */
  ids: z.array(z.string().uuid()).max(MAX_IDS_PER_REQUEST).optional(),
  /** Explicit confirmation string required for all-history deletion */
  confirmDeleteAll: z.literal('DELETE_ALL_HISTORY').optional(),
});

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(request: Request) {
  const csrf = validateApiCsrf(request);
  if (!csrf.ok) {
    return errorResponse('FORBIDDEN_ORIGIN', csrf.reason, 403);
  }

  const rate = accountMutationRateLimiter.check(`history-bulk-delete:${getClientIpKey(request)}`);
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

  const validated = bulkDeleteSchema.safeParse(parsed);
  if (!validated.success) {
    return errorResponse('INVALID_INPUT', validated.error.issues[0]?.message ?? 'Invalid input.', 400);
  }

  const { ids, confirmDeleteAll } = validated.data;
  const userId = ctx.userClaims.id;

  // Delete all requires explicit confirmation token
  if (!ids && confirmDeleteAll !== 'DELETE_ALL_HISTORY') {
    return errorResponse(
      'CONFIRMATION_REQUIRED',
      'Deleting all history requires confirmDeleteAll: "DELETE_ALL_HISTORY".',
      400,
    );
  }

  const query = ctx.supabase.from('scan_history').delete().eq('user_id', userId);

  const { error: dbError } = ids
    ? await query.in('id', ids)
    : await query;

  if (dbError) {
    return errorResponse('DELETE_FAILED', 'Unable to delete assessments.', 500);
  }

  return NextResponse.json(
    { success: true },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
