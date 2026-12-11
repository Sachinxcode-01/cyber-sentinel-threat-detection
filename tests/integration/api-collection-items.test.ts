import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/collections/[collectionId]/items/route';
import * as supabaseContext from '@/lib/supabase/context';

const COLLECTION_ID = '11111111-1111-4111-8111-111111111111';
const SCAN_ID = '22222222-2222-4222-8222-222222222222';

function mockContext(scanRow: { id: string } | null, insertMock: ReturnType<typeof vi.fn>) {
  const ownedChain = (row: unknown) => ({
    select: vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({ data: row, error: null }),
        }),
      }),
    }),
  });

  const fromMock = vi.fn().mockImplementation((table: string) => {
    if (table === 'threat_collections') return ownedChain({ id: COLLECTION_ID });
    if (table === 'scan_history') return ownedChain(scanRow);
    if (table === 'collection_items') return { insert: insertMock };
    throw new Error(`Unexpected table ${table}`);
  });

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
}

function postReq() {
  return new Request(`http://localhost/api/collections/${COLLECTION_ID}/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scanId: SCAN_ID }),
  });
}

const ctx = { params: Promise.resolve({ collectionId: COLLECTION_ID }) };

describe('POST /api/collections/[collectionId]/items', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('adds an owned assessment (scan_history.id) to an owned collection', async () => {
    const insertPayloads: unknown[] = [];
    const insertMock = vi.fn().mockImplementation((payload: unknown) => {
      insertPayloads.push(payload);
      return {
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({
            data: { collection_id: COLLECTION_ID, scan_id: SCAN_ID, added_at: '2026-12-11T00:00:00.000Z' },
            error: null,
          }),
        }),
      };
    });
    mockContext({ id: SCAN_ID }, insertMock);

    const res = await POST(postReq(), ctx);
    expect(res.status).toBe(201);
    expect(insertPayloads[0]).toEqual({
      collection_id: COLLECTION_ID,
      scan_id: SCAN_ID,
      user_id: 'user-123',
    });
  });

  it('rejects an assessment that is not owned by the caller', async () => {
    const insertMock = vi.fn();
    mockContext(null, insertMock);

    const res = await POST(postReq(), ctx);
    expect(res.status).toBe(404);
    expect(insertMock).not.toHaveBeenCalled();
  });
});
