import { NextResponse } from 'next/server';
import { validateApiCsrf } from '@/core/security/csrf';
import { accountMutationRateLimiter } from '@/core/security/rate-limit';
import { getClientIpKey } from '@/core/security/request-guards';
import { createSupabaseRequestContext } from '@/lib/supabase/context';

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

  const rate = accountMutationRateLimiter.check(`export:${getClientIpKey(request)}`);
  if (!rate.allowed) {
    return errorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests.', 429);
  }

  const { data: ctx, error } = await createSupabaseRequestContext(request);
  if (error || !ctx?.userClaims) {
    return errorResponse('UNAUTHORIZED', 'Authentication required.', 401);
  }

  const userId = ctx.userClaims.id;

  // Fetch profile
  const { data: profile } = await ctx.supabase
    .from('profiles')
    .select('full_name, avatar_url, created_at')
    .eq('id', userId)
    .single();

  // Fetch preferences
  const { data: prefs } = await ctx.supabase
    .from('user_preferences')
    .select('preferred_language, reduced_motion, notifications_enabled, external_reputation_consent, cloud_history_enabled, retention_days, created_at, updated_at')
    .eq('user_id', userId)
    .single();

  // Fetch scan history (capped at 1000)
  const { data: history } = await ctx.supabase
    .from('scan_history')
    .select('id, scan_id, scanner_type, input_type, title, risk_score, risk_level, assessment_status, categories, findings_count, analyzed_content_preview, is_bookmarked, analyzed_at, created_at, expires_at')
    .eq('user_id', userId)
    .order('analyzed_at', { ascending: false })
    .limit(1000);

  // Fetch collections
  const { data: collections } = await ctx.supabase
    .from('threat_collections')
    .select('id, name, description, created_at')
    .eq('user_id', userId)
    .limit(200);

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
