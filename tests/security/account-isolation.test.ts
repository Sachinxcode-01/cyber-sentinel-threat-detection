import { beforeEach, describe, expect, it, vi } from 'vitest';

const headersMock = vi.fn();
vi.mock('next/headers', () => ({
  headers: () => headersMock(),
}));
vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

import { GET as historyGet } from '@/app/api/history/route';
import { updateUserPreferencesAction } from '@/features/account-settings/actions/settings.actions';
import { updateProfileAction } from '@/features/profile/actions/update-profile.action';
import * as getCurrentUserModule from '@/core/auth/get-current-user';
import * as supabaseContext from '@/lib/supabase/context';
import * as supabaseServer from '@/lib/supabase/server';

describe('Cross-account isolation enforcement', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    headersMock.mockResolvedValue(
      new Headers({ host: 'localhost:3000', origin: 'http://localhost:3000' }),
    );
  });

  it('binds profile and preference updates strictly to the verified session user ID', async () => {
    const profileUpsertPayloads: unknown[] = [];
    const prefUpsertPayloads: unknown[] = [];

    vi.spyOn(getCurrentUserModule, 'getCurrentUser').mockResolvedValue({
      id: 'user-a-uuid',
      email: 'user-a@example.com',
    } as never);

    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue({
      auth: {
        updateUser: vi.fn().mockResolvedValue({ error: null }),
      },
      from: vi.fn((table: string) => ({
        upsert: vi.fn((payload: unknown) => {
          if (table === 'profiles') profileUpsertPayloads.push(payload);
          if (table === 'user_preferences') prefUpsertPayloads.push(payload);
          return Promise.resolve({ error: null });
        }),
      })),
    } as never);

    await updateProfileAction({ fullName: 'User A Updated' });
    await updateUserPreferencesAction({
      preferredLanguage: 'hi',
      reducedMotion: true,
      notificationsEnabled: false,
      externalReputationConsent: false,
    });

    expect((profileUpsertPayloads[0] as { id: string }).id).toBe('user-a-uuid');
    expect((prefUpsertPayloads[0] as { user_id: string }).user_id).toBe('user-a-uuid');
  });

  it('prevents User A from reading User B scan history even if query parameters are tampered', async () => {
    const rangeMock = vi.fn().mockResolvedValue({
      data: [{ id: '1', scan_id: 's1', input_type: 'url', risk_score: 20, risk_level: 'low', categories: [], findings_count: 0, analyzed_content_preview: 'ok', summary_payload: {}, analyzed_at: '2026-12-08T00:00:00Z' }],
      error: null,
      count: 1,
    });
    const eqMock = vi.fn().mockReturnValue({
      or: vi.fn().mockReturnValue({
        order: vi.fn().mockReturnValue({
          order: vi.fn().mockReturnValue({ range: rangeMock }),
        }),
      }),
    });
    const selectMock = vi.fn().mockReturnValue({ eq: eqMock });

    vi.spyOn(supabaseContext, 'createSupabaseRequestContext').mockResolvedValue({
      data: {
        supabase: { from: vi.fn().mockReturnValue({ select: selectMock }) } as never,
        supabaseAdmin: null,
        userClaims: { id: 'user-a-uuid' },
        jwtClaims: null,
        authMode: 'user',
      },
      error: null,
    });

    const res = await historyGet(new Request('http://localhost/api/history?userId=user-b-uuid'));
    expect(res.status).toBe(200);
    expect(eqMock).toHaveBeenCalledWith('user_id', 'user-a-uuid');
  });
});
