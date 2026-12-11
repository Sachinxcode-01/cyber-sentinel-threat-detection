import { NextResponse } from 'next/server';
import { z } from 'zod';
import { validateApiCsrf } from '@/core/security/csrf';
import { accountMutationRateLimiter } from '@/core/security/rate-limit';
import { getClientIpKey } from '@/core/security/request-guards';
import { createSupabaseRequestContext } from '@/lib/supabase/context';

const MAX_BODY_BYTES = 4 * 1024;

const updateScanSchema = z.object({
  title: z.string().trim().max(200).optional(),
  isBookmarked: z.boolean().optional(),
});

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ scanId: string }> },
) {
  const rate = accountMutationRateLimiter.check(`history-read:${getClientIpKey(request)}`);
  if (!rate.allowed) {
    return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests.', 429);
  }

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx?.userClaims) {
    return errorResponse('UNAUTHORIZED', 'Authentication required.', 401);
  }

  const { scanId } = await params;
  if (!scanId || scanId.length > 128) {
    return errorResponse('INVALID_ID', 'Invalid scan identifier.', 400);
  }

  const { data, error: dbError } = await ctx.supabase
    .from('scan_history')
    .select('*')
    .eq('user_id', ctx.userClaims.id)
    .eq('id', scanId)
    .single();

  if (dbError || !data) {
    return errorResponse('NOT_FOUND', 'Assessment not found.', 404);
  }

  return NextResponse.json(
    { success: true, data },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ scanId: string }> },
) {
  const csrf = validateApiCsrf(request);
  if (!csrf.ok) {
    return errorResponse('FORBIDDEN_ORIGIN', csrf.reason, 403);
  }

  const rate = accountMutationRateLimiter.check(`history-update:${getClientIpKey(request)}`);
  if (!rate.allowed) {
    return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests.', 429);
  }

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx?.userClaims) {
    return errorResponse('UNAUTHORIZED', 'Authentication required.', 401);
  }

  const { scanId } = await params;
  if (!scanId || scanId.length > 128) {
    return errorResponse('INVALID_ID', 'Invalid scan identifier.', 400);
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

  const validated = updateScanSchema.safeParse(parsed);
  if (!validated.success) {
    return errorResponse('INVALID_INPUT', validated.error.issues[0]?.message ?? 'Invalid input.', 400);
  }

  const updates: Record<string, unknown> = {};
  if (validated.data.title !== undefined) {
    updates['title'] = validated.data.title.slice(0, 200);
  }
  if (validated.data.isBookmarked !== undefined) {
    updates['is_bookmarked'] = validated.data.isBookmarked;
  }

  if (Object.keys(updates).length === 0) {
    return errorResponse('NO_CHANGES', 'No updatable fields provided.', 400);
  }

  const { data, error: dbError } = await ctx.supabase
    .from('scan_history')
    .update(updates)
    .eq('user_id', ctx.userClaims.id)
    .eq('id', scanId)
    .select('id, title, is_bookmarked, updated_at')
    .single();

  if (dbError || !data) {
    return errorResponse('UPDATE_FAILED', 'Unable to update assessment.', 500);
  }

  return NextResponse.json(
    { success: true, data },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ scanId: string }> },
) {
  const csrf = validateApiCsrf(request);
  if (!csrf.ok) {
    return errorResponse('FORBIDDEN_ORIGIN', csrf.reason, 403);
  }

  const rate = accountMutationRateLimiter.check(`history-delete:${getClientIpKey(request)}`);
  if (!rate.allowed) {
    return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests.', 429);
  }

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx?.userClaims) {
    return errorResponse('UNAUTHORIZED', 'Authentication required.', 401);
  }

  const { scanId } = await params;
  if (!scanId || scanId.length > 128) {
    return errorResponse('INVALID_ID', 'Invalid scan identifier.', 400);
  }

  const { error: dbError } = await ctx.supabase
    .from('scan_history')
    .delete()
    .eq('user_id', ctx.userClaims.id)
    .eq('id', scanId);

  if (dbError) {
    return errorResponse('DELETE_FAILED', 'Unable to delete assessment.', 500);
  }

  return NextResponse.json(
    { success: true },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
