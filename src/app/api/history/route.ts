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
import {
  computeExpiresAt,
  isValidRetentionDays,
} from '@/core/history/retention-policy';
import type { RetentionDays } from '@/core/history/types';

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

const ALLOWED_SORT: Record<string, { column: string; ascending: boolean }> = {
  newest: { column: 'analyzed_at', ascending: false },
  oldest: { column: 'analyzed_at', ascending: true },
  highest_risk: { column: 'risk_score', ascending: false },
  lowest_risk: { column: 'risk_score', ascending: true },
  recently_updated: { column: 'updated_at', ascending: false },
};

export async function GET(request: Request) {
  const rate = accountMutationRateLimiter.check(`history-read:${getClientIpKey(request)}`);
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
  const search = url.searchParams.get('search')?.slice(0, 100) ?? '';
  const scannerType = url.searchParams.get('scannerType')?.slice(0, 50) ?? '';
  const riskLevel = url.searchParams.get('riskLevel')?.slice(0, 20) ?? '';
  const assessmentStatus = url.searchParams.get('assessmentStatus') ?? '';
  const isBookmarked = url.searchParams.get('isBookmarked') === 'true';
  const dateFrom = url.searchParams.get('dateFrom') ?? '';
  const dateTo = url.searchParams.get('dateTo') ?? '';
  const sortByParam = url.searchParams.get('sortBy') ?? 'newest';
  const pageParam = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10));
  const limitParam = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') ?? '25', 10)));

  const sortConfig = ALLOWED_SORT[sortByParam] ?? ALLOWED_SORT['newest']!;
  const offset = (pageParam - 1) * limitParam;

  let query = ctx.supabase
    .from('scan_history')
    .select(
      'id, scan_id, scanner_type, input_type, title, risk_score, risk_level, assessment_status, categories, findings_count, analyzed_content_preview, is_bookmarked, summary_payload, analyzed_at, created_at, updated_at, expires_at',
      { count: 'exact' },
    )
    .eq('user_id', ctx.userClaims.id)
    // Include records with no expiry or a future expiry; exclude expired records.
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .order(sortConfig.column, { ascending: sortConfig.ascending })
    .order('id', { ascending: false }) // stable tie-breaker
    .range(offset, offset + limitParam - 1);

  // Server-side filters
  if (search) {
    query = query.ilike('title', `%${search}%`);
  }
  if (scannerType) {
    query = query.eq('scanner_type', scannerType);
  }
  if (riskLevel) {
    query = query.eq('risk_level', riskLevel);
  }
  if (assessmentStatus && ['complete', 'partial', 'inconclusive'].includes(assessmentStatus)) {
    query = query.eq('assessment_status', assessmentStatus);
  }
  if (isBookmarked) {
    query = query.eq('is_bookmarked', true);
  }
  if (dateFrom) {
    query = query.gte('analyzed_at', dateFrom);
  }
  if (dateTo) {
    query = query.lte('analyzed_at', dateTo);
  }

  const { data, error: dbError, count } = await query;

  if (dbError) {
    return errorResponse('HISTORY_FETCH_FAILED', 'Unable to load synced scan history.', 500);
  }

  const rows = (data ?? []) as DbScanHistoryRow[];

  // Map extended rows — keep backward compatibility with existing HistoryView
  interface ExtendedDbRow extends DbScanHistoryRow {
    scanner_type?: string;
    title?: string | null;
    assessment_status?: string;
    is_bookmarked?: boolean;
    created_at?: string;
    updated_at?: string;
    expires_at?: string | null;
  }

  return NextResponse.json(
    {
      success: true,
      data: (rows as ExtendedDbRow[]).map((row) => ({
        ...mapRowToRecord(row),
        scannerType: row.scanner_type ?? row.input_type,
        title: row.title ?? null,
        assessmentStatus: (row.assessment_status as 'complete' | 'partial' | 'inconclusive') ?? 'complete',
        isBookmarked: row.is_bookmarked ?? false,
        createdAt: row.created_at ?? row.analyzed_at,
        updatedAt: row.updated_at ?? row.analyzed_at,
        expiresAt: row.expires_at ?? null,
      })),
      total: count ?? rows.length,
      page: pageParam,
      limit: limitParam,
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

  const rate = accountMutationRateLimiter.check(`history-write:${getClientIpKey(request)}`);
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

  // Apply the user's persisted retention preference (user_preferences.retention_days,
  // default 90 per migration 006) via the shared computeExpiresAt contract.
  let retentionDays: RetentionDays = 90;
  const { data: prefRow } = await ctx.supabase
    .from('user_preferences')
    .select('retention_days')
    .eq('user_id', ctx.userClaims.id)
    .maybeSingle();
  if (prefRow && isValidRetentionDays(prefRow.retention_days)) {
    retentionDays = prefRow.retention_days;
  }
  const expiresAt = computeExpiresAt(retentionDays);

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
        expires_at: expiresAt,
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

  const rate = accountMutationRateLimiter.check(`history-delete:${getClientIpKey(request)}`);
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
