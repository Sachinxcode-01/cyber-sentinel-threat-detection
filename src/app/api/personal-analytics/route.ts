import { NextResponse } from 'next/server';
import { accountMutationRateLimiter } from '@/core/security/rate-limit';
import { getClientIpKey } from '@/core/security/request-guards';
import { createSupabaseRequestContext } from '@/lib/supabase/context';
import type { PersonalAnalyticsSummary } from '@/core/history/types';

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function GET(request: Request) {
  const rate = accountMutationRateLimiter.check(`analytics-read:${getClientIpKey(request)}`);
  if (!rate.allowed) {
    return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests.', 429);
  }

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx?.userClaims) {
    return errorResponse('UNAUTHORIZED', 'Authentication required.', 401);
  }

  const userId = ctx.userClaims.id;

  // Date range from query params (default: last 90 days)
  const url = new URL(request.url);
  const dateFrom = url.searchParams.get('dateFrom');
  const dateTo = url.searchParams.get('dateTo');

  // Paginate through every matching row (page size stays at/below the
  // Supabase per-query row cap) instead of truncating at a fixed limit,
  // so aggregates cover the full selected period.
  const PAGE_SIZE = 500;
  const records: Array<{
    id: string;
    risk_score: number | null;
    risk_level: string;
    categories: string[] | null;
    scanner_type: string | null;
    input_type: string;
    assessment_status: string;
    is_bookmarked: boolean;
    analyzed_at: string;
  }> = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    let query = ctx.supabase
      .from('scan_history')
      .select(
        'id, risk_score, risk_level, categories, scanner_type, input_type, assessment_status, is_bookmarked, analyzed_at',
      )
      .eq('user_id', userId)
      .order('analyzed_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);

    if (dateFrom) {
      query = query.gte('analyzed_at', dateFrom);
    }
    if (dateTo) {
      query = query.lte('analyzed_at', dateTo);
    }

    const { data: pageRows, error: dbError } = await query;

    if (dbError) {
      return errorResponse('FETCH_FAILED', 'Unable to load analytics data.', 500);
    }

    records.push(...(pageRows ?? []));
    if (!pageRows || pageRows.length < PAGE_SIZE) break;
  }

  // Aggregate in-process
  const totalScans = records.length;
  const highRiskCount = records.filter((r) =>
    r.risk_level === 'high' || r.risk_level === 'critical',
  ).length;
  const criticalRiskCount = records.filter((r) => r.risk_level === 'critical').length;
  const incompleteCount = records.filter((r) => r.assessment_status !== 'complete').length;
  const bookmarkedCount = records.filter((r) => r.is_bookmarked).length;

  const scores = records.filter((r) => r.risk_score !== null).map((r) => r.risk_score as number);
  const avgRiskScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;

  const latestAssessmentAt = records.length > 0 ? records[0]?.analyzed_at ?? null : null;

  // Category distribution
  const catMap = new Map<string, number>();
  for (const r of records) {
    for (const cat of r.categories ?? []) {
      catMap.set(cat, (catMap.get(cat) ?? 0) + 1);
    }
  }
  const categoryDistribution = Array.from(catMap.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  const mostCommonCategory = categoryDistribution[0]?.category ?? null;

  // Risk distribution
  const riskMap = new Map<string, number>();
  for (const r of records) {
    riskMap.set(r.risk_level, (riskMap.get(r.risk_level) ?? 0) + 1);
  }
  const riskDistribution = Array.from(riskMap.entries())
    .map(([level, count]) => ({ level, count }))
    .sort((a, b) => b.count - a.count);

  // Scanner breakdown
  const scannerMap = new Map<string, number>();
  for (const r of records) {
    const st = r.scanner_type ?? r.input_type ?? 'unknown';
    scannerMap.set(st, (scannerMap.get(st) ?? 0) + 1);
  }
  const scannerBreakdown = Array.from(scannerMap.entries())
    .map(([scannerType, count]) => ({ scannerType, count }))
    .sort((a, b) => b.count - a.count);

  // Daily activity — last 90 days
  const dayMap = new Map<string, number>();
  for (const r of records) {
    const day = r.analyzed_at.slice(0, 10); // YYYY-MM-DD
    dayMap.set(day, (dayMap.get(day) ?? 0) + 1);
  }
  const scansByDay = Array.from(dayMap.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const summary: PersonalAnalyticsSummary = {
    totalScans,
    highRiskCount,
    criticalRiskCount,
    incompleteCount,
    bookmarkedCount,
    avgRiskScore,
    mostCommonCategory,
    latestAssessmentAt,
    scansByDay,
    riskDistribution,
    categoryDistribution,
    scannerBreakdown,
  };

  return NextResponse.json(
    { success: true, data: summary },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
