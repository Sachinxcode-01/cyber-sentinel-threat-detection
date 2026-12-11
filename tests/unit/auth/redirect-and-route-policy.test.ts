import { describe, expect, it } from 'vitest';
import { isAllowedAvatarUrl } from '@/config/auth.config';
import { buildLoginRedirectUrl, sanitizeRedirectPath } from '@/core/auth/redirect-policy';
import {
  classifyRoute,
  isProtectedRoute,
  shouldRedirectAuthenticatedFromAuthRoute,
} from '@/core/auth/route-policy';
import { getTrustedCallbackOrigin } from '@/core/security/origin-validation';

describe('Redirect policy, route policy, and origin validation', () => {
  it('sanitizes internal redirect paths and blocks open redirects or auth loops', () => {
    expect(sanitizeRedirectPath('/history')).toBe('/history');
    expect(sanitizeRedirectPath('/settings/security?tab=sessions')).toBe(
      '/settings/security?tab=sessions',
    );
    expect(sanitizeRedirectPath(null)).toBe('/dashboard');
    expect(sanitizeRedirectPath('https://evil.example/phish')).toBe('/dashboard');
    expect(sanitizeRedirectPath('//evil.example/phish')).toBe('/dashboard');
    expect(sanitizeRedirectPath('/\\evil.example')).toBe('/dashboard');
    expect(sanitizeRedirectPath('/login')).toBe('/dashboard');
    expect(sanitizeRedirectPath('/register?next=/history')).toBe('/dashboard');
    expect(sanitizeRedirectPath('/auth/callback')).toBe('/dashboard');
    expect(sanitizeRedirectPath('/history\r\nLocation: https://evil.example')).toBe('/dashboard');
  });

  it('builds safe login redirect URLs preserving validated destinations', () => {
    expect(buildLoginRedirectUrl('/profile')).toBe('/login?next=%2Fprofile');
    expect(buildLoginRedirectUrl('/dashboard')).toBe('/login');
    expect(buildLoginRedirectUrl('https://evil.example')).toBe('/login');
  });

  it('classifies public, guest auth, auth processing, and protected routes accurately', () => {
    expect(classifyRoute('/')).toBe('public');
    expect(classifyRoute('/dashboard')).toBe('public');
    expect(classifyRoute('/scan/url')).toBe('public');
    expect(classifyRoute('/login')).toBe('guest_auth');
    expect(classifyRoute('/register')).toBe('guest_auth');
    expect(classifyRoute('/forgot-password')).toBe('guest_auth');
    expect(classifyRoute('/verify-email')).toBe('guest_auth');
    expect(classifyRoute('/auth/callback')).toBe('auth_processing');
    expect(classifyRoute('/auth/confirm')).toBe('auth_processing');
    expect(classifyRoute('/reset-password')).toBe('auth_processing');
    expect(classifyRoute('/profile')).toBe('protected');
    expect(classifyRoute('/history')).toBe('protected');
    expect(classifyRoute('/personal-analytics')).toBe('protected');
    expect(classifyRoute('/collections')).toBe('protected');
    expect(classifyRoute('/reports')).toBe('protected');
    expect(classifyRoute('/settings')).toBe('protected');
    expect(classifyRoute('/settings/account')).toBe('protected');
    expect(classifyRoute('/settings/security')).toBe('protected');
    expect(classifyRoute('/settings/privacy')).toBe('protected');
    expect(classifyRoute('/settings/preferences')).toBe('protected');

    expect(isProtectedRoute('/settings/account')).toBe(true);
    expect(isProtectedRoute('/collections/example')).toBe(true);
    expect(isProtectedRoute('/scan/phishing')).toBe(false);
    expect(shouldRedirectAuthenticatedFromAuthRoute('/login')).toBe(true);
    expect(shouldRedirectAuthenticatedFromAuthRoute('/forgot-password')).toBe(false);
  });

  it('rejects untrusted x-forwarded-host headers in callback origin resolution', () => {
    const poisonedReq = new Request('https://cybersentinel.in/auth/callback?code=123', {
      headers: {
        host: 'cybersentinel.in',
        'x-forwarded-host': 'evil-attacker.example',
      },
    });
    const origin = getTrustedCallbackOrigin(poisonedReq);
    expect(origin).not.toContain('evil-attacker.example');

    const localReq = new Request('http://127.0.0.1:3100/auth/callback?code=123', {
      headers: { host: '127.0.0.1:3100' },
    });
    expect(getTrustedCallbackOrigin(localReq)).toBe('http://127.0.0.1:3100');
  });

  it('validates allowed Google and GitHub avatar URLs over HTTPS only', () => {
    expect(isAllowedAvatarUrl('https://lh3.googleusercontent.com/a/avatar123')).toBe(true);
    expect(isAllowedAvatarUrl('https://avatars.githubusercontent.com/u/12345?v=4')).toBe(true);
    expect(isAllowedAvatarUrl('http://lh3.googleusercontent.com/a/avatar123')).toBe(false);
    expect(isAllowedAvatarUrl('http://avatars.githubusercontent.com/u/12345?v=4')).toBe(false);
    expect(isAllowedAvatarUrl('https://evil.example/tracker.png')).toBe(false);
    expect(isAllowedAvatarUrl('javascript:alert(1)')).toBe(false);
  });
});
