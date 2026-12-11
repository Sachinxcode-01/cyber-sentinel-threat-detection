import { NextResponse } from 'next/server';
import { z } from 'zod';
import { validateApiCsrf } from '@/core/security/csrf';
import { accountMutationRateLimiter } from '@/core/security/rate-limit';
import { getClientIpKey } from '@/core/security/request-guards';
import { createSupabaseRequestContext } from '@/lib/supabase/context';

const MAX_BODY_BYTES = 4 * 1024;

const createCollectionSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).optional(),
});

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function GET(request: Request) {
  const rate = accountMutationRateLimiter.check(`collections-read:${getClientIpKey(request)}`);
  if (!rate.allowed) {
    return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests.', 429);
  }

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx?.userClaims) {
    return errorResponse('UNAUTHORIZED', 'Authentication required.', 401);
  }

  const { data, error: dbError } = await ctx.supabase
    .from('threat_collections')
    .select('id, name, description, created_at, updated_at')
    .eq('user_id', ctx.userClaims.id)
    .order('created_at', { ascending: false })
    .limit(100);

  if (dbError) {
    return errorResponse('FETCH_FAILED', 'Unable to load collections.', 500);
  }

  return NextResponse.json(
    { success: true, data: data ?? [] },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(request: Request) {
  const csrf = validateApiCsrf(request);
  if (!csrf.ok) {
    return errorResponse('FORBIDDEN_ORIGIN', csrf.reason, 403);
  }

  const rate = accountMutationRateLimiter.check(`collections-write:${getClientIpKey(request)}`);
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
  try { parsed = JSON.parse(rawBody); }
  catch { return errorResponse('MALFORMED_JSON', 'Request body must be valid JSON.', 400); }

  const validated = createCollectionSchema.safeParse(parsed);
  if (!validated.success) {
    return errorResponse('INVALID_INPUT', validated.error.issues[0]?.message ?? 'Invalid input.', 400);
  }

  const { data, error: dbError } = await ctx.supabase
    .from('threat_collections')
    .insert({
      user_id: ctx.userClaims.id,
      name: validated.data.name,
      description: validated.data.description ?? null,
    })
    .select('id, name, description, created_at, updated_at')
    .single();

  if (dbError || !data) {
    return errorResponse('CREATE_FAILED', 'Unable to create collection.', 500);
  }

  return NextResponse.json(
    { success: true, data },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  );
}
