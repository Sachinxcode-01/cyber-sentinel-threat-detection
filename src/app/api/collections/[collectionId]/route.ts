import { NextResponse } from 'next/server';
import { z } from 'zod';
import { validateApiCsrf } from '@/core/security/csrf';
import { accountMutationRateLimiter } from '@/core/security/rate-limit';
import { getClientIpKey } from '@/core/security/request-guards';
import { createSupabaseRequestContext } from '@/lib/supabase/context';

const MAX_BODY_BYTES = 4 * 1024;

const updateCollectionSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(500).optional().nullable(),
});

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ collectionId: string }> },
) {
  const rate = accountMutationRateLimiter.check(`collections-read:${getClientIpKey(request)}`);
  if (!rate.allowed) return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests.', 429);

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx?.userClaims) return errorResponse('UNAUTHORIZED', 'Authentication required.', 401);

  const { collectionId } = await params;

  const { data: collection, error: colErr } = await ctx.supabase
    .from('threat_collections')
    .select('id, name, description, created_at, updated_at')
    .eq('user_id', ctx.userClaims.id)
    .eq('id', collectionId)
    .single();

  if (colErr || !collection) return errorResponse('NOT_FOUND', 'Collection not found.', 404);

  // Fetch items (scan summaries)
  const { data: items } = await ctx.supabase
    .from('collection_items')
    .select(`
      scan_id,
      added_at,
      scan_history!inner(id, title, scanner_type, input_type, risk_score, risk_level, analyzed_at, is_bookmarked)
    `)
    .eq('collection_id', collectionId)
    .eq('user_id', ctx.userClaims.id)
    .order('added_at', { ascending: false })
    .limit(100);

  return NextResponse.json(
    { success: true, data: collection, items: items ?? [] },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ collectionId: string }> },
) {
  const csrf = validateApiCsrf(request);
  if (!csrf.ok) return errorResponse('FORBIDDEN_ORIGIN', csrf.reason, 403);

  const rate = accountMutationRateLimiter.check(`collections-write:${getClientIpKey(request)}`);
  if (!rate.allowed) return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests.', 429);

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx?.userClaims) return errorResponse('UNAUTHORIZED', 'Authentication required.', 401);

  const { collectionId } = await params;

  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES)
    return errorResponse('PAYLOAD_TOO_LARGE', 'Request too large.', 413);

  let parsed: unknown;
  try { parsed = JSON.parse(rawBody); }
  catch { return errorResponse('MALFORMED_JSON', 'Invalid JSON.', 400); }

  const validated = updateCollectionSchema.safeParse(parsed);
  if (!validated.success)
    return errorResponse('INVALID_INPUT', validated.error.issues[0]?.message ?? 'Invalid input.', 400);

  const updates: Record<string, unknown> = {};
  if (validated.data.name !== undefined) updates.name = validated.data.name;
  if (validated.data.description !== undefined) updates.description = validated.data.description;

  if (Object.keys(updates).length === 0)
    return errorResponse('NO_CHANGES', 'No fields to update.', 400);

  const { data, error: dbErr } = await ctx.supabase
    .from('threat_collections')
    .update(updates)
    .eq('user_id', ctx.userClaims.id)
    .eq('id', collectionId)
    .select('id, name, description, updated_at')
    .single();

  if (dbErr || !data) return errorResponse('UPDATE_FAILED', 'Unable to update collection.', 500);

  return NextResponse.json(
    { success: true, data },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ collectionId: string }> },
) {
  const csrf = validateApiCsrf(request);
  if (!csrf.ok) return errorResponse('FORBIDDEN_ORIGIN', csrf.reason, 403);

  const rate = accountMutationRateLimiter.check(`collections-delete:${getClientIpKey(request)}`);
  if (!rate.allowed) return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests.', 429);

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx?.userClaims) return errorResponse('UNAUTHORIZED', 'Authentication required.', 401);

  const { collectionId } = await params;

  // collection_items cascade-deletes via FK; this only deletes the collection grouping
  const { error: dbErr } = await ctx.supabase
    .from('threat_collections')
    .delete()
    .eq('user_id', ctx.userClaims.id)
    .eq('id', collectionId);

  if (dbErr) return errorResponse('DELETE_FAILED', 'Unable to delete collection.', 500);

  return NextResponse.json(
    { success: true },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
