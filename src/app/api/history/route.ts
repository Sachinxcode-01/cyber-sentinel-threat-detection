import { NextResponse } from 'next/server';
import { validateApiCsrf } from '@/core/security/csrf';
import { accountMutationRateLimiter } from '@/core/security/rate-limit';
import { getClientIpKey } from '@/core/security/request-guards';
import { createSupabaseRequestContext } from '@/lib/supabase/context';
import {
  persistScanRequestSchema,
  sanitizePreviewForStorage,
  type ScanHistoryRecord,
} from '@/lib/supabase/history-schema';
import { checkDistributedOrLocalRateLimit } from '@/services/rate-limit/upstash-rate-limit.adapter';

const MAX_BODY_BYTES = 16 * 1024;

interface DbScanHistoryRow {
  id: string;
  scan_id: string;
  input_type: ScanHistoryRecord['inputType'];
  risk_score: number;
  risk_level: ScanHistoryRecord['riskLevel'];
  categories: ScanHistoryRecord['categories'] | null;
  findings_count: number;
  analyzed_content_preview: string;
  summary_payload: ScanHistoryRecord['summaryPayload'] | null;
  analyzed_at: string;
}

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    {
      success: false,
      error: { code, message },
    },
    {
      status,
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}

function mapRowToRecord(row: DbScanHistoryRow): ScanHistoryRecord {
  return {
    id: row.id,
    scanId: row.scan_id,
    inputType: row.input_type,
    riskScore: row.risk_score,
    riskLevel: row.risk_level,
    categories: row.categories ?? [],
    findingsCount: row.findings_count,
    analyzedContentPreview: row.analyzed_content_preview,
    summaryPayload: row.summary_payload ?? {},
    analyzedAt: row.analyzed_at,
  };
}

export async function GET(request: Request) {
  const rateKey = `history-read:${getClientIpKey(request)}`;
  const rate = await checkDistributedOrLocalRateLimit('history-read', rateKey, 60_000, 15, () =>
    accountMutationRateLimiter.check(rateKey),
  );
  if (!rate.allowed) {
    return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests. Please wait a moment.', 429);
  }

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx || !ctx.userClaims) {
    const status = error?.status === 503 ? 503 : 401;
    return errorResponse(
      status === 503 ? 'SUPABASE_UNCONFIGURED' : 'UNAUTHORIZED',
      error?.message ?? 'Authentication required.',
      status,
    );
  }

  const { data, error: dbError } = await ctx.supabase
    .from('scan_history')
    .select(
      'id, scan_id, input_type, risk_score, risk_level, categories, findings_count, analyzed_content_preview, summary_payload, analyzed_at',
    )
    .eq('user_id', ctx.userClaims.id)
    .order('analyzed_at', { ascending: false })
    .limit(50);

  if (dbError) {
    return errorResponse('HISTORY_FETCH_FAILED', 'Unable to load synced scan history.', 500);
  }

  const rows = (data ?? []) as DbScanHistoryRow[];
  return NextResponse.json(
    {
      success: true,
      data: rows.map(mapRowToRecord),
    },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}

export async function POST(request: Request) {
  const csrf = validateApiCsrf(request);
  if (!csrf.ok) {
    return errorResponse('FORBIDDEN_ORIGIN', csrf.reason, 403);
  }

  const rateKey = `history-write:${getClientIpKey(request)}`;
  const rate = await checkDistributedOrLocalRateLimit('history-write', rateKey, 60_000, 15, () =>
    accountMutationRateLimiter.check(rateKey),
  );
  if (!rate.allowed) {
    return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests. Please wait a moment.', 429);
  }

  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return errorResponse('UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.', 415);
  }

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx || !ctx.userClaims) {
    const status = error?.status === 503 ? 503 : 401;
    return errorResponse(
      status === 503 ? 'SUPABASE_UNCONFIGURED' : 'UNAUTHORIZED',
      error?.message ?? 'Authentication required.',
      status,
    );
  }

  const declaredLength = request.headers.get('content-length');
  if (declaredLength && Number(declaredLength) > MAX_BODY_BYTES) {
    return errorResponse('PAYLOAD_TOO_LARGE', 'Request body exceeds maximum allowed size.', 413);
  }

  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return errorResponse('PAYLOAD_TOO_LARGE', 'Request body exceeds maximum allowed size.', 413);
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return errorResponse('MALFORMED_JSON', 'Request body must be valid JSON.', 400);
  }

  const validated = persistScanRequestSchema.safeParse(parsedJson);
  if (!validated.success) {
    return errorResponse(
      'INVALID_INPUT',
      validated.error.issues[0]?.message ?? 'Invalid scan history payload.',
      400,
    );
  }

  const payload = validated.data;
  const sanitizedPreview = sanitizePreviewForStorage(payload.analyzedContentPreview);

  const { data, error: dbError } = await ctx.supabase
    .from('scan_history')
    .upsert(
      {
        user_id: ctx.userClaims.id,
        scan_id: payload.scanId,
        input_type: payload.inputType,
        risk_score: payload.riskScore,
        risk_level: payload.riskLevel,
        categories: payload.categories,
        findings_count: payload.findingsCount,
        analyzed_content_preview: sanitizedPreview,
        summary_payload: {
          engineVersion: payload.engineVersion,
          rulesVersion: payload.rulesVersion,
          extractedUrls: payload.extractedUrls.map((u) => sanitizePreviewForStorage(u)),
          explanations: payload.explanations.map((e) => sanitizePreviewForStorage(e)),
        },
        analyzed_at: payload.analyzedAt ?? new Date().toISOString(),
      },
      { onConflict: 'user_id,scan_id' },
    )
    .select(
      'id, scan_id, input_type, risk_score, risk_level, categories, findings_count, analyzed_content_preview, summary_payload, analyzed_at',
    )
    .single();

  if (dbError) {
    return errorResponse('HISTORY_SAVE_FAILED', 'Unable to save sanitized scan summary.', 500);
  }

  return NextResponse.json(
    {
      success: true,
      data: mapRowToRecord(data as DbScanHistoryRow),
    },
    {
      status: 201,
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}

export async function DELETE(request: Request) {
  const csrf = validateApiCsrf(request);
  if (!csrf.ok) {
    return errorResponse('FORBIDDEN_ORIGIN', csrf.reason, 403);
  }

  const rateKey = `history-delete:${getClientIpKey(request)}`;
  const rate = await checkDistributedOrLocalRateLimit('history-delete', rateKey, 60_000, 15, () =>
    accountMutationRateLimiter.check(rateKey),
  );
  if (!rate.allowed) {
    return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests. Please wait a moment.', 429);
  }

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx || !ctx.userClaims) {
    const status = error?.status === 503 ? 503 : 401;
    return errorResponse(
      status === 503 ? 'SUPABASE_UNCONFIGURED' : 'UNAUTHORIZED',
      error?.message ?? 'Authentication required.',
      status,
    );
  }

  const url = new URL(request.url);
  const scanId = url.searchParams.get('scanId')?.trim();

  const query = ctx.supabase.from('scan_history').delete().eq('user_id', ctx.userClaims.id);
  const { error: dbError } = scanId ? await query.eq('scan_id', scanId) : await query;

  if (dbError) {
    return errorResponse('HISTORY_DELETE_FAILED', 'Unable to delete scan history records.', 500);
  }

  return NextResponse.json(
    { success: true },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}
