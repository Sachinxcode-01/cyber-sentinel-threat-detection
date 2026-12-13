import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as reputationPost } from '@/app/api/reputation/route';
import { POST as scanPost } from '@/app/api/scan/route';
import { isAllowedAvatarUrl } from '@/config/auth.config';
import { loadServerEnvironment } from '@/config/environment.server';
import { isSameOriginRequest } from '@/core/security/request-guards';
import { buildSessionBackupPayload } from '@/lib/session-backup';
import { proxy } from '@/proxy';
import { reputationRateLimitService } from '@/services/rate-limit/rate-limit.service';

describe('Phase 06.1 security audit regressions & privacy controls', () => {
  beforeEach(() => {
    reputationRateLimitService.reset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('enforces CSRF / same-origin protection on POST /api/reputation', async () => {
    const crossOrigin = new Request('https://cybersentinel.in/api/reputation', {
      method: 'POST',
      headers: {
        host: 'cybersentinel.in',
        origin: 'https://evil-attacker.example',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ url: 'https://example.com', consent: true }),
    });
    const res = await reputationPost(crossOrigin);
    expect(res.status).toBe(403);
  });

  it('does not let spoofed X-Forwarded-Host override canonical Host in isSameOriginRequest', () => {
    const spoofed = new Request('https://cybersentinel.in/api/scan', {
      method: 'POST',
      headers: {
        host: 'cybersentinel.in',
        origin: 'https://evil-attacker.example',
        'x-forwarded-host': 'evil-attacker.example',
      },
    });
    expect(isSameOriginRequest(spoofed)).toBe(false);
  });

  it('keeps external threat-intelligence lookups disabled on POST /api/scan without explicit consent', async () => {
    vi.stubEnv('THREAT_INTELLIGENCE_ENABLED', 'true');
    vi.stubEnv('GOOGLE_SAFE_BROWSING_ENABLED', 'true');
    vi.stubEnv('GOOGLE_SAFE_BROWSING_API_KEY', 'mock-gsb-key');

    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const req = new Request('http://localhost:3000/api/scan', {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
        'content-type': 'application/json',
        'x-forwarded-for': '198.51.100.77',
      },
      body: JSON.stringify({
        content: 'https://check-target.example/login',
        inputType: 'url',
      }),
    });

    const res = await scanPost(req);
    expect(res.status).toBe(200);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('treats .env.example placeholder keys as unconfigured in loadServerEnvironment', () => {
    const env = loadServerEnvironment({
      VIRUSTOTAL_API_KEY: 'YOUR_VIRUSTOTAL_KEY',
      GOOGLE_SAFE_BROWSING_API_KEY: 'REPLACE_WITH_YOUR_GSB_KEY',
      URLHAUS_AUTH_KEY: 'sb_secret_••••',
    });
    expect(env.virustotalApiKey).toBe('');
    expect(env.googleSafeBrowsingApiKey).toBe('');
    expect(env.urlhausAuthKey).toBe('');
  });

  it('restricts avatar URLs strictly to AUTH_CONFIG.allowedAvatarHosts', () => {
    expect(isAllowedAvatarUrl('https://lh3.googleusercontent.com/a/avatar')).toBe(true);
    expect(isAllowedAvatarUrl('https://evil.googleusercontent.com/a/avatar')).toBe(false);
  });

  it('keeps /emergency and /scan/digital-arrest accessible to unauthenticated guests', async () => {
    for (const route of ['/emergency', '/scan/digital-arrest', '/scan/application']) {
      const req = new NextRequest(`http://localhost:3000${route}`);
      const res = await proxy(req);
      expect(res.status).toBe(200);
    }
  });

  it('sanitizes URLs and PII inside session backup exports', () => {
    const backup = buildSessionBackupPayload({
      workspace: {
        dataMode: 'live',
        region: 'India',
        category: 'Digital Arrest',
        timeRange: 'Last 24 Hours',
      },
      consent: {
        cookiePreferences: { essential: true, preferences: false, diagnostics: false },
        marketingConsent: {
          optedIn: false,
          securityAdvisories: false,
          productUpdates: false,
          researchBulletins: false,
        },
      },
      scans: [
        {
          result: {
            scanId: 'scan-p6',
            engineVersion: '4.0.0',
            rulesVersion: '2026.12.0',
            inputType: 'mixed',
            riskScore: 85,
            riskLevel: 'critical',
            categories: ['digital-arrest'],
            findings: [],
            scoreContributions: [],
            contextualModifiers: [],
            recommendations: [],
            extractedUrls: [],
            urlDetails: [],
            analyzedAt: '2026-12-09T01:00:00.000Z',
            durationMs: 2,
            limitations: [],
            analyzedContentPreview: 'Pay https://scam.example/pay UPI test@ybl OTP: 123456',
          },
          transientOriginalText: 'raw',
        },
      ],
    });

    const preview = backup.sanitizedScans[0]?.analyzedContentPreview ?? '';
    expect(preview).toContain('hxxps://');
    expect(preview).not.toContain('test@ybl');
    expect(preview).not.toContain('123456');
  });

  it('verifies migration 005 hardens scan_history RLS and revokes trigger execute privileges', () => {
    const migration005 = readFileSync(
      resolve(process.cwd(), 'supabase/migrations/005_harden_scan_history_and_grants.sql'),
      'utf8',
    );
    expect(migration005).toContain('using ((select auth.uid()) = user_id)');
    expect(migration005).toContain(
      'revoke execute on function public.handle_new_user() from public, anon, authenticated',
    );
  });

  it('auto-enables configured threat-intel providers when flags are omitted, while honoring explicit false', () => {
    const autoEnabled = loadServerEnvironment({
      GOOGLE_SAFE_BROWSING_API_KEY: 'live-gsb-key',
      VIRUSTOTAL_API_KEY: 'live-vt-key',
      URLHAUS_AUTH_KEY: 'live-urlhaus-key',
    });
    expect(autoEnabled.threatIntelligenceEnabled).toBe(true);
    expect(autoEnabled.googleSafeBrowsingEnabled).toBe(true);
    expect(autoEnabled.virustotalEnabled).toBe(true);
    expect(autoEnabled.fileReputationEnabled).toBe(true);
    expect(autoEnabled.urlhausEnabled).toBe(true);

    const explicitlyDisabled = loadServerEnvironment({
      THREAT_INTELLIGENCE_ENABLED: 'false',
      GOOGLE_SAFE_BROWSING_ENABLED: 'false',
      GOOGLE_SAFE_BROWSING_API_KEY: 'live-gsb-key',
      FILE_REPUTATION_ENABLED: 'false',
      VIRUSTOTAL_API_KEY: 'live-vt-key',
    });
    expect(explicitlyDisabled.threatIntelligenceEnabled).toBe(false);
    expect(explicitlyDisabled.googleSafeBrowsingEnabled).toBe(false);
    expect(explicitlyDisabled.fileReputationEnabled).toBe(false);
  });
});
