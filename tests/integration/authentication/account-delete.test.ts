import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as deleteAccountPost } from '@/app/api/account/delete/route';
import * as adminModule from '@/lib/supabase/admin.server';
import * as supabaseServer from '@/lib/supabase/server';

describe('API route POST /api/account/delete', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects cross-origin account deletion requests with 403', async () => {
    const req = new Request('https://cybersentinel.in/api/account/delete', {
      method: 'POST',
      headers: {
        host: 'cybersentinel.in',
        origin: 'https://evil.example',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ confirmation: 'DELETE MY ACCOUNT' }),
    });
    const res = await deleteAccountPost(req);
    expect(res.status).toBe(403);
  });

  it('rejects unauthenticated requests with 401', async () => {
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      },
    } as never);

    const req = new Request('http://localhost:3000/api/account/delete', {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.1',
      },
      body: JSON.stringify({ confirmation: 'DELETE MY ACCOUNT' }),
    });
    const res = await deleteAccountPost(req);
    expect(res.status).toBe(401);
  });

  it('rejects missing confirmation phrase with 400', async () => {
    const req = new Request('http://localhost:3000/api/account/delete', {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.2',
      },
      body: JSON.stringify({ confirmation: 'wrong phrase' }),
    });
    const res = await deleteAccountPost(req);
    expect(res.status).toBe(400);
  });

  it('enforces recent authentication / password reauthentication before deletion', async () => {
    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'user-email-1',
              email: 'user@example.com',
              app_metadata: { provider: 'email', providers: ['email'] },
              identities: [{ provider: 'email' }],
            },
          },
          error: null,
        }),
        signInWithPassword: vi.fn().mockResolvedValue({ error: { message: 'Invalid' } }),
      },
    } as never);

    const req = new Request('http://localhost:3000/api/account/delete', {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.3',
      },
      body: JSON.stringify({ confirmation: 'DELETE MY ACCOUNT', password: 'wrong-password' }),
    });
    const res = await deleteAccountPost(req);
    expect(res.status).toBe(403);
  });

  it('deletes only the verified session user ID via admin client and ignores any forged userId', async () => {
    const deleteUserMock = vi.fn().mockResolvedValue({ error: null });
    const signOutMock = vi.fn().mockResolvedValue({ error: null });

    vi.spyOn(supabaseServer, 'createClient').mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'verified-session-user',
              email: 'oauth@example.com',
              last_sign_in_at: new Date().toISOString(),
              app_metadata: { provider: 'google', providers: ['google'] },
              identities: [{ provider: 'google' }],
            },
          },
          error: null,
        }),
        signOut: signOutMock,
      },
    } as never);

    vi.spyOn(adminModule, 'createAdminClient').mockReturnValue({
      auth: { admin: { deleteUser: deleteUserMock } },
    } as never);

    const req = new Request('http://localhost:3000/api/account/delete', {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.4',
      },
      body: JSON.stringify({
        confirmation: 'DELETE MY ACCOUNT',
        userId: 'victim-user-id-attempt',
      }),
    });
    const res = await deleteAccountPost(req);
    expect(res.status).toBe(200);
    expect(deleteUserMock).toHaveBeenCalledWith('verified-session-user');
    expect(deleteUserMock).not.toHaveBeenCalledWith('victim-user-id-attempt');
    expect(signOutMock).toHaveBeenCalledWith({ scope: 'global' });
  });
});
