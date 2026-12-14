import { describe, expect, it } from 'vitest';
import { sanitizeRedirectPath } from '@/core/auth/redirect-policy';
import type { ScanResult } from '@/core/detection/types';
import {
  buildSupabaseServerEnv,
  getSupabaseJwksUrl,
  getSupabasePublicConfig,
  getSupabaseSecretKey,
  isSupabaseAdminConfigured,
} from '@/lib/supabase/env';
import {
  buildPersistScanPayload,
  sanitizePreviewForStorage,
} from '@/lib/supabase/history-schema';

describe('supabase env configuration and history sanitization', () => {
  it('treats placeholder and masked secret values as unconfigured', () => {
    const env = {
      NEXT_PUBLIC_SUPABASE_URL: 'https://vvqrxjktuqwlhofayzqz.supabase.co/',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_key',
      SUPABASE_SECRET_KEY: 'sb_secret_IpV8G••••••••••••••••••••',
    };

    expect(getSupabasePublicConfig(env)).toEqual({
      url: 'https://vvqrxjktuqwlhofayzqz.supabase.co',
      publishableKey: 'sb_publishable_test_key',
    });
    expect(getSupabaseSecretKey(env)).toBeNull();
    expect(isSupabaseAdminConfigured(env)).toBe(false);

    const serverEnv = buildSupabaseServerEnv({
      ...env,
      SUPABASE_SECRET_KEY: 'REPLACE_WITH_YOUR_SUPABASE_SECRET_KEY',
    });
    expect(serverEnv.secretKeys).toEqual({});
    expect(serverEnv.publishableKeys).toEqual({ default: 'sb_publishable_test_key' });
    expect(getSupabaseJwksUrl(env)?.toString()).toBe(
      'https://vvqrxjktuqwlhofayzqz.supabase.co/auth/v1/.well-known/jwks.json',
    );
  });

  it('supports legacy ANON_KEY and quoted environment values', () => {
    const legacyEnv = {
      NEXT_PUBLIC_SUPABASE_URL: '"https://vvqrxjktuqwlhofayzqz.supabase.co/"',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: '"legacy_anon_key_value"',
      SUPABASE_SERVICE_ROLE_KEY: 'service_role_secret_value',
    };
    expect(getSupabasePublicConfig(legacyEnv)).toEqual({
      url: 'https://vvqrxjktuqwlhofayzqz.supabase.co',
      publishableKey: 'legacy_anon_key_value',
    });
    expect(getSupabaseSecretKey(legacyEnv)).toBe('service_role_secret_value');
  });

  it('redacts sensitive secrets and defangs URLs before storage', () => {
    const sanitized = sanitizePreviewForStorage(
      'OTP: 849201 Bearer secretTokenXYZ123 https://sbi-login.example/kyc',
    );
    expect(sanitized).not.toContain('849201');
    expect(sanitized).not.toContain('secretTokenXYZ123');
    expect(sanitized).toContain('hxxps://');
  });

  it('builds sanitized persist payloads from ScanResult', () => {
    const mockScan: ScanResult = {
      scanId: 'scan-123',
      engineVersion: '2.0.0',
      rulesVersion: '2026.01',
      inputType: 'url',
      riskScore: 84,
      riskLevel: 'high',
      categories: ['phishing', 'deceptive-url'],
      findings: [
        {
          id: 'f-1',
          ruleId: 'r-1',
          signalGroup: 'credential-solicitation',
          category: 'phishing',
          title: 'Credential lure',
          description: 'Solicits OTP',
          evidence: 'OTP 123456',
          severity: 'high',
          weight: 30,
        },
      ],
      scoreContributions: [],
      contextualModifiers: [],
      recommendations: [],
      extractedUrls: ['https://fake-bank.example/login'],
      urlDetails: [],
      analyzedAt: '2026-12-08T01:00:00.000Z',
      durationMs: 12,
      limitations: [],
      analyzedContentPreview: 'Share OTP: 991122 at https://fake-bank.example/login',
    };

    const payload = buildPersistScanPayload(mockScan);
    expect(payload.scanId).toBe('scan-123');
    expect(payload.findingsCount).toBe(1);
    expect(payload.analyzedContentPreview).not.toContain('991122');
    expect(payload.extractedUrls[0]).toContain('hxxps://');
  });

  it('prevents open redirects in OAuth callback next parameter', () => {
    expect(sanitizeRedirectPath(null)).toBe('/dashboard');
    expect(sanitizeRedirectPath('https://evil.example')).toBe('/dashboard');
    expect(sanitizeRedirectPath('//evil.example')).toBe('/dashboard');
    expect(sanitizeRedirectPath('/\\evil.example')).toBe('/dashboard');
    expect(sanitizeRedirectPath('/history')).toBe('/history');
    expect(sanitizeRedirectPath('/scan?mode=url')).toBe('/scan?mode=url');
  });
});
