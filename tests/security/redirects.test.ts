import { describe, expect, it } from 'vitest';
import { sanitizeRedirectPath } from '@/core/auth/redirect-policy';

describe('Open redirect and loop prevention fuzzing', () => {
  const maliciousTargets = [
    'https://evil.example',
    'http://evil.example/login',
    '//evil.example',
    '///evil.example',
    '/\\evil.example',
    '\\/evil.example',
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    '/%2f/evil.example',
    'https:evil.example',
    '/dashboard\r\nSet-Cookie: a=b',
    '/login',
    '/register',
    '/auth/callback',
    '/auth/confirm',
    '/reset-password',
    'a'.repeat(1000),
  ];

  it('rejects every malicious or loop-inducing redirect target', () => {
    for (const target of maliciousTargets) {
      const sanitized = sanitizeRedirectPath(target, '/dashboard');
      expect(sanitized.startsWith('/'), `Failed on target: ${target}`).toBe(true);
      expect(sanitized.startsWith('//'), `Protocol-relative leak on: ${target}`).toBe(false);
    }
    expect(sanitizeRedirectPath('/%2f/evil.example')).toBe('/%2f/evil.example');
    expect(sanitizeRedirectPath('https://evil.example')).toBe('/dashboard');
    expect(sanitizeRedirectPath('//evil.example')).toBe('/dashboard');
    expect(sanitizeRedirectPath('/\\evil.example')).toBe('/dashboard');
    expect(sanitizeRedirectPath('/login')).toBe('/dashboard');
  });
});
