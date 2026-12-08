import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from '@/proxy';

describe('Authorization boundaries and proxy route enforcement', () => {
  it('redirects unauthenticated visitors on protected routes to /login with validated next param and no-store caching', async () => {
    const protectedPaths = [
      '/profile',
      '/history',
      '/settings',
      '/settings/account',
      '/settings/security',
      '/settings/privacy',
      '/settings/preferences',
    ];

    for (const path of protectedPaths) {
      const req = new NextRequest(`http://localhost:3000${path}`);
      const res = await proxy(req);
      expect(res.status).toBe(307);
      const location = res.headers.get('location') ?? '';
      expect(location).toBe(`http://localhost:3000/login?next=${encodeURIComponent(path)}`);
      expect(res.headers.get('cache-control')).toContain('no-store');
    }
  });

  it('keeps public scanning and awareness routes accessible without authentication', async () => {
    const publicPaths = [
      '/dashboard',
      '/scan',
      '/scan/phishing',
      '/scan/url',
      '/awareness',
      '/emergency',
      '/privacy',
    ];

    for (const path of publicPaths) {
      const req = new NextRequest(`http://localhost:3000${path}`);
      const res = await proxy(req);
      expect(res.status).toBe(200);
    }
  });

  it('prevents spoofed X-Forwarded-Host=localhost from bypassing production HTTPS redirect', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const req = new NextRequest('http://cybersentinel.in/dashboard', {
      headers: {
        host: 'cybersentinel.in',
        'x-forwarded-host': 'localhost',
        'x-forwarded-proto': 'http',
      },
    });
    const res = await proxy(req);
    expect(res.status).toBe(308);
    vi.unstubAllEnvs();
  });

  it('redirects unauthenticated server component guard calls via requireAuth()', async () => {
    vi.resetModules();
    const redirectMock = vi.fn(() => {
      throw new Error('NEXT_REDIRECT');
    });
    vi.doMock('next/navigation', () => ({ redirect: redirectMock }));
    vi.doMock('@/core/auth/get-current-user', () => ({
      getCurrentUser: vi.fn().mockResolvedValue(null),
    }));

    const { requireAuth } = await import('@/core/auth/require-auth');
    await expect(requireAuth('/settings/security')).rejects.toThrow('NEXT_REDIRECT');
    expect(redirectMock).toHaveBeenCalledWith('/login?next=%2Fsettings%2Fsecurity');
  });
});
