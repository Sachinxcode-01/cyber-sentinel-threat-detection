import { NextResponse } from 'next/server';
import { z } from 'zod';
import { validateApiCsrf } from '@/core/security/csrf';
import { accountMutationRateLimiter } from '@/core/security/rate-limit';
import { getClientIpKey } from '@/core/security/request-guards';
import { createSupabaseRequestContext } from '@/lib/supabase/context';

const MAX_BODY_BYTES = 4 * 1024;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const addItemSchema = z.object({
  // scan_history.id (UUID) — the FK target of collection_items.scan_id,
  // not the client-supplied scan_history.scan_id TEXT.
  scanId: z.string().trim().regex(UUID_RE, 'Invalid scan identifier.'),
});

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(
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
  if (!UUID_RE.test(collectionId)) {
    return errorResponse('INVALID_ID', 'Invalid collection identifier.', 400);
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

  const validated = addItemSchema.safeParse(parsed);
  if (!validated.success) {
    return errorResponse(
      'INVALID_INPUT',
      validated.error.issues[0]?.message ?? 'Invalid input.',
      400,
    );
  }
  const scanId = validated.data.scanId;

  // Verify the collection belongs to the caller.
  const { data: collection, error: colErr } = await ctx.supabase
    .from('threat_collections')
    .select('id')
    .eq('user_id', ctx.userClaims.id)
    .eq('id', collectionId)
    .maybeSingle();
  if (colErr) return errorResponse('FETCH_FAILED', 'Unable to load collection.', 500);
  if (!collection) return errorResponse('NOT_FOUND', 'Collection not found.', 404);

  // Verify the assessment belongs to the caller (before relying on the RLS
  // cross-check in migration 006, which enforces the same ownership rule).
  const { data: scan, error: scanErr } = await ctx.supabase
    .from('scan_history')
    .select('id')
    .eq('user_id', ctx.userClaims.id)
    .eq('id', scanId)
    .maybeSingle();
  if (scanErr) return errorResponse('FETCH_FAILED', 'Unable to load assessment.', 500);
  if (!scan) return errorResponse('NOT_FOUND', 'Assessment not found.', 404);

  const { data: item, error: dbError } = await ctx.supabase
    .from('collection_items')
    .insert({
      collection_id: collectionId,
      scan_id: scanId,
      user_id: ctx.userClaims.id,
    })
    .select('collection_id, scan_id, added_at')
    .single();

  if (dbError) {
    // 23505 = unique_violation on the (collection_id, scan_id) primary key.
    if ((dbError as { code?: string }).code === '23505') {
      return errorResponse('ALREADY_IN_COLLECTION', 'Assessment is already in this collection.', 409);
    }
    return errorResponse('ADD_FAILED', 'Unable to add assessment to collection.', 500);
  }

  return NextResponse.json(
    { success: true, data: item },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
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
  if (!UUID_RE.test(collectionId)) {
    return errorResponse('INVALID_ID', 'Invalid collection identifier.', 400);
  }

  const scanId = new URL(request.url).searchParams.get('scanId')?.trim() ?? '';
  if (!UUID_RE.test(scanId)) {
    return errorResponse('INVALID_ID', 'Invalid scan identifier.', 400);
  }

  const { error: dbError } = await ctx.supabase
    .from('collection_items')
    .delete()
    .eq('collection_id', collectionId)
    .eq('scan_id', scanId)
    .eq('user_id', ctx.userClaims.id);

  if (dbError) return errorResponse('DELETE_FAILED', 'Unable to remove assessment from collection.', 500);

  return NextResponse.json(
    { success: true },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
