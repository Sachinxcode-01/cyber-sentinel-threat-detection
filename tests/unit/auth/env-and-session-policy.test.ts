import { afterEach, describe, expect, it, vi } from 'vitest';
import { getServerEnvironmentSummary, getTrustedAppUrl } from '@/config/env.server';
import {
  formatAuthProviderName,
  formatExternalProviderList,
  getAuthProviderLabels,
  hasEmailPasswordIdentity,
  isRecentAuthentication,
} from '@/core/auth/session-policy';

describe('Environment configuration and session policy helpers', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('resolves trusted app URL from configured server environment', () => {
    expect(getTrustedAppUrl({ NEXT_PUBLIC_APP_URL: 'https://app.cybersentinel.in/' })).toBe(
      'https://app.cybersentinel.in',
    );
    expect(getTrustedAppUrl({ NEXT_PUBLIC_APP_URL: 'javascript:alert(1)' })).toBe(
      'http://localhost:3000',
    );
  });

  it('reports secret key status without exposing raw key values', () => {
    const summary = getServerEnvironmentSummary({
      NODE_ENV: 'test',
      NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
      NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_demo',
      SUPABASE_SECRET_KEY: 'sb_secret_masked_••••',
    });
    expect(summary.supabaseUrl).toBe('https://demo.supabase.co');
    expect(summary.supabaseSecretKeyConfigured).toBe(false);
  });

  it('validates recent authentication window for sensitive operations', () => {
    const now = Date.parse('2026-12-08T12:00:00.000Z');
    expect(isRecentAuthentication('2026-12-08T11:55:00.000Z', now)).toBe(true);
    expect(isRecentAuthentication('2026-12-08T11:30:00.000Z', now)).toBe(false);
    expect(isRecentAuthentication(null, now)).toBe(false);
  });

  it('identifies Google-only vs Email+Password identities accurately', () => {
    const googleUser = {
      app_metadata: { provider: 'google', providers: ['google'] },
      identities: [{ provider: 'google' }],
    };
    expect(getAuthProviderLabels(googleUser)).toEqual(['google']);
    expect(hasEmailPasswordIdentity(googleUser)).toBe(false);

    const emailUser = {
      app_metadata: { provider: 'email', providers: ['email'] },
      identities: [{ provider: 'email' }],
    };
    expect(getAuthProviderLabels(emailUser)).toEqual(['email']);
    expect(hasEmailPasswordIdentity(emailUser)).toBe(true);

    const githubUser = {
      app_metadata: { provider: 'github', providers: ['github'] },
      identities: [{ provider: 'github' }],
    };
    expect(getAuthProviderLabels(githubUser)).toEqual(['github']);
    expect(hasEmailPasswordIdentity(githubUser)).toBe(false);

    const linkedUser = {
      app_metadata: { provider: 'github', providers: ['github', 'email'] },
      identities: [{ provider: 'github' }, { provider: 'email' }],
    };
    expect(hasEmailPasswordIdentity(linkedUser)).toBe(true);

    const googleWithConfiguredPassword = {
      app_metadata: { provider: 'google', providers: ['google'], has_password: true },
      identities: [{ provider: 'google' }],
    };
    expect(hasEmailPasswordIdentity(googleWithConfiguredPassword)).toBe(true);

    const githubWithUserMetaPassword = {
      app_metadata: { provider: 'github', providers: ['github'] },
      user_metadata: { has_password: true },
      identities: [{ provider: 'github' }],
    };
    expect(hasEmailPasswordIdentity(githubWithUserMetaPassword)).toBe(true);

    expect(formatAuthProviderName('google')).toBe('Google OAuth');
    expect(formatAuthProviderName('github')).toBe('GitHub OAuth');
    expect(formatAuthProviderName('email')).toBe('Email & Password');
    expect(formatExternalProviderList(['github'])).toBe('GitHub OAuth');
    expect(formatExternalProviderList(['google', 'github'])).toBe('Google OAuth and GitHub OAuth');
    expect(formatExternalProviderList(['email', 'google'])).toBe('Google OAuth');
    expect(formatExternalProviderList([])).toBe('your sign-in provider');
  });
});
