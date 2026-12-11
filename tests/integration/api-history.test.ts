import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DELETE, GET, POST } from '@/app/api/history/route';
import * as supabaseContext from '@/lib/supabase/context';

describe('API route /api/history', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects unauthenticated GET requests with 401', async () => {
    vi.spyOn(supabaseContext, 'createSupabaseRequestContext').mockResolvedValue({
      data: null,
      error: Object.assign(new Error('Authentication required.'), { status: 401 }),
    });

    const res = await GET(new Request('http://localhost/api/history'));
    expect(res.status).toBe(401);
    const json = (await res.json()) as { success: boolean; error: { code: string } };
    expect(json.success).toBe(false);
    expect(json.error.code).toBe('UNAUTHORIZED');
  });

  it('returns sanitized scan history records for authenticated user', async () => {
    const rangeMock = vi.fn().mockResolvedValue({
      data: [
        {
          id: 'row-1',
          scan_id: 'scan-1',
          input_type: 'text',
          risk_score: 72,
          risk_level: 'high',
          categories: ['phishing'],
          findings_count: 3,
          analyzed_content_preview: 'OTP: [REDACTED] hxxps://example.test',
          summary_payload: { engineVersion: '2.0.0' },
          analyzed_at: '2026-12-08T01:00:00.000Z',
        },
      ],
      error: null,
      count: 1,
    });
    const order2Mock = vi.fn().mockReturnValue({ range: rangeMock });
    const orderMock = vi.fn().mockReturnValue({ order: order2Mock });
    const orMock = vi.fn().mockReturnValue({ order: orderMock });
    const eqMock = vi.fn().mockReturnValue({ or: orMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqMock });
    const fromMock = vi.fn().mockReturnValue({ select: selectMock });

    vi.spyOn(supabaseContext, 'createSupabaseRequestContext').mockResolvedValue({
      data: {
        supabase: { from: fromMock } as never,
        supabaseAdmin: null,
        userClaims: { id: 'user-123', email: 'test@example.com' },
        jwtClaims: null,
        authMode: 'user',
      },
      error: null,
    });

    const res = await GET(new Request('http://localhost/api/history'));
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      success: boolean;
      data: Array<{ scanId: string; riskScore: number }>;
    };
    expect(json.success).toBe(true);
    expect(json.data).toHaveLength(1);
    expect(json.data[0]?.scanId).toBe('scan-1');
    expect(json.data[0]?.riskScore).toBe(72);
    // Expiry filter must include null-or-future expiries, excluding expired rows.
    expect(orMock).toHaveBeenCalledWith(
      expect.stringContaining('expires_at.is.null,expires_at.gt.'),
    );
  });

  it('redacts sensitive tokens before upserting on POST /api/history', async () => {
    const upsertPayloads: unknown[] = [];
    const singleMock = vi.fn().mockResolvedValue({
      data: {
        id: 'row-2',
        scan_id: 'scan-2',
        input_type: 'mixed',
        risk_score: 88,
        risk_level: 'critical',
        categories: ['phishing'],
        findings_count: 2,
        analyzed_content_preview: 'OTP: [REDACTED] hxxps://login.example/verify',
        summary_payload: {},
        analyzed_at: '2026-12-08T01:05:00.000Z',
      },
      error: null,
    });
    const selectAfterUpsert = vi.fn().mockReturnValue({ single: singleMock });
    const upsertMock = vi.fn().mockImplementation((payload: unknown) => {
      upsertPayloads.push(payload);
      return { select: selectAfterUpsert };
    });
    // POST now reads user_preferences.retention_days before upserting the scan.
    const prefMaybeSingle = vi.fn().mockResolvedValue({
      data: { retention_days: -1 },
      error: null,
    });
    const prefChain = {
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({ maybeSingle: prefMaybeSingle }),
      }),
    };
    const fromMock = vi.fn().mockImplementation((table: string) =>
      table === 'user_preferences' ? prefChain : { upsert: upsertMock },
    );

    vi.spyOn(supabaseContext, 'createSupabaseRequestContext').mockResolvedValue({
      data: {
        supabase: { from: fromMock } as never,
        supabaseAdmin: null,
        userClaims: { id: 'user-123', email: 'test@example.com' },
        jwtClaims: null,
        authMode: 'user',
      },
      error: null,
    });

    const req = new Request('http://localhost/api/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scanId: 'scan-2',
        inputType: 'mixed',
        riskScore: 88,
        riskLevel: 'critical',
        categories: ['phishing'],
        findingsCount: 2,
        analyzedContentPreview: 'OTP: 554433 https://login.example/verify',
        extractedUrls: ['https://login.example/verify'],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const saved = upsertPayloads[0] as {
      analyzed_content_preview: string;
      user_id: string;
      expires_at: string | null;
    };
    expect(saved.user_id).toBe('user-123');
    // retention_days=-1 (Manual) must apply via computeExpiresAt as no expiry.
    expect(saved.expires_at).toBeNull();
    expect(saved.analyzed_content_preview).not.toContain('554433');
    expect(saved.analyzed_content_preview).toContain('hxxps://');
  });

  it('scopes DELETE /api/history by user_id and optional scanId', async () => {
    const eqScanId = vi.fn().mockResolvedValue({ error: null });
    const eqUserId = vi.fn().mockReturnValue({ eq: eqScanId });
    const deleteMock = vi.fn().mockReturnValue({ eq: eqUserId });
    const fromMock = vi.fn().mockReturnValue({ delete: deleteMock });

    vi.spyOn(supabaseContext, 'createSupabaseRequestContext').mockResolvedValue({
      data: {
        supabase: { from: fromMock } as never,
        supabaseAdmin: null,
        userClaims: { id: 'user-123' },
        jwtClaims: null,
        authMode: 'user',
      },
      error: null,
    });

    const res = await DELETE(new Request('http://localhost/api/history?scanId=scan-2', { method: 'DELETE' }));
    expect(res.status).toBe(200);
    expect(eqUserId).toHaveBeenCalledWith('user_id', 'user-123');
    expect(eqScanId).toHaveBeenCalledWith('scan_id', 'scan-2');
  });
});
