import { NextResponse } from 'next/server';
import { validateApiCsrf } from '@/core/security/csrf';
import { accountMutationRateLimiter } from '@/core/security/rate-limit';
import { getClientIpKey } from '@/core/security/request-guards';
import { createSupabaseRequestContext } from '@/lib/supabase/context';

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    { success: false, error: { code, message } },
    // 500s are retryable: advertise it so clients can retry the export.
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        ...(status >= 500 ? { 'Retry-After': '5' } : {}),
      },
    },
  );
}

// Supabase/PostgREST caps each response at max_rows (1000 in supabase/config.toml),
// and no account quota bounds history/collections, so page with .range()
// in chunks at or below that cap until a short page signals the end.
const EXPORT_PAGE_SIZE = 500;

export async function POST(request: Request) {
  const csrf = validateApiCsrf(request);
  if (!csrf.ok) {
    return errorResponse('FORBIDDEN_ORIGIN', csrf.reason, 403);
  }

  const rate = accountMutationRateLimiter.check(`export:${getClientIpKey(request)}`);
  if (!rate.allowed) {
    return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests.', 429);
  }

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx?.userClaims) {
    return errorResponse('UNAUTHORIZED', 'Authentication required.', 401);
  }

  const userId = ctx.userClaims.id;

  // Fetch profile (maybeSingle: a missing row is a valid empty result,
  // distinct from a query failure).
  const { data: profile, error: profileError } = await ctx.supabase
    .from('profiles')
    .select('full_name, avatar_url, created_at')
    .eq('id', userId)
    .maybeSingle();

  // Fetch preferences
  const { data: prefs, error: prefsError } = await ctx.supabase
    .from('user_preferences')
    .select('preferred_language, reduced_motion, notifications_enabled, external_reputation_consent, cloud_history_enabled, retention_days, created_at, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  // Fetch all scan history, paginating past the per-query row cap.
  const history: Array<{
    id: string;
    scan_id: string;
    scanner_type: string | null;
    input_type: string;
    title: string | null;
    risk_score: number | null;
    risk_level: string;
    assessment_status: string;
    categories: string[] | null;
    findings_count: number;
    analyzed_content_preview: string;
    is_bookmarked: boolean;
    analyzed_at: string;
    created_at: string;
    expires_at: string | null;
  }> = [];
  let historyError: unknown = null;
  for (let offset = 0; ; offset += EXPORT_PAGE_SIZE) {
    const { data: page, error: pageError } = await ctx.supabase
      .from('scan_history')
      .select('id, scan_id, scanner_type, input_type, title, risk_score, risk_level, assessment_status, categories, findings_count, analyzed_content_preview, is_bookmarked, analyzed_at, created_at, expires_at')
      .eq('user_id', userId)
      .order('analyzed_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + EXPORT_PAGE_SIZE - 1);
    if (pageError) {
      historyError = pageError;
      break;
    }
    history.push(...(page ?? []));
    if (!page || page.length < EXPORT_PAGE_SIZE) break;
  }

  // Fetch all collections, paginating past the per-query row cap.
  const collections: Array<{
    id: string;
    name: string;
    description: string | null;
    created_at: string;
  }> = [];
  let collectionsError: unknown = null;
  for (let offset = 0; ; offset += EXPORT_PAGE_SIZE) {
    const { data: page, error: pageError } = await ctx.supabase
      .from('threat_collections')
      .select('id, name, description, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + EXPORT_PAGE_SIZE - 1);
    if (pageError) {
      collectionsError = pageError;
      break;
    }
    collections.push(...(page ?? []));
    if (!page || page.length < EXPORT_PAGE_SIZE) break;
  }

  // A failed read must not be exported as if the dataset were empty.
  if (profileError || prefsError || historyError || collectionsError) {
    return errorResponse('EXPORT_FETCH_FAILED', 'Unable to prepare your data export. Please retry.', 500);
  }

  const exportPayload = {
    exportSchema: '1.0.0',
    exportedAt: new Date().toISOString(),
    notice:
      'CyberSentinel personal data export. This export contains your stored profile information, preferences, assessment history summaries, and collections. It does not include authentication credentials, tokens, raw submitted content, screenshots, or infrastructure backup copies.',
    profile: profile
      ? {
          fullName: profile.full_name ?? '',
          avatarUrl: profile.avatar_url ?? null,
          accountCreatedAt: profile.created_at,
        }
      : null,
    preferences: prefs
      ? {
          preferredLanguage: prefs.preferred_language,
          reducedMotion: prefs.reduced_motion,
          notificationsEnabled: prefs.notifications_enabled,
          externalReputationConsent: prefs.external_reputation_consent,
          cloudHistoryEnabled: prefs.cloud_history_enabled,
          retentionDays: prefs.retention_days,
        }
      : null,
    assessmentHistory: (history ?? []).map((r) => ({
      id: r.id,
      scanId: r.scan_id,
      scannerType: r.scanner_type ?? r.input_type,
      title: r.title ?? null,
      riskScore: r.risk_score,
      riskLevel: r.risk_level,
      assessmentStatus: r.assessment_status,
      categories: r.categories ?? [],
      findingsCount: r.findings_count,
      sanitizedPreview: r.analyzed_content_preview,
      isBookmarked: r.is_bookmarked,
      analyzedAt: r.analyzed_at,
      expiresAt: r.expires_at ?? null,
    })),
    collections: (collections ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description ?? null,
      createdAt: c.created_at,
    })),
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="cybersentinel-data-export-${Date.now()}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
