import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as analyticsPost } from '@/app/api/analytics/route';
import { POST as contactPost } from '@/app/api/contact/route';
import { GET as healthGet } from '@/app/api/health/route';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { hasTriggeredHoneypot, isSameOriginRequest } from '@/core/security/request-guards';
import { buildSessionBackupPayload, parseSessionBackupJson } from '@/lib/session-backup';
import { proxy } from '@/proxy';

describe('Production Launch Checklist Controls', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('enforces HTTPS redirect and HSTS in production for non-local hosts via proxy', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    const httpReq = new NextRequest('http://cybersentinel.in/dashboard', {
      headers: {
        host: 'cybersentinel.in',
        'x-forwarded-proto': 'http',
      },
    });
    const redirectRes = await proxy(httpReq);
    expect(redirectRes.status).toBe(308);
    expect(redirectRes.headers.get('location')).toBe('https://cybersentinel.in/dashboard');

    const httpsReq = new NextRequest('https://cybersentinel.in/dashboard', {
      headers: {
        host: 'cybersentinel.in',
        'x-forwarded-proto': 'https',
      },
    });
    const httpsRes = await proxy(httpsReq);
    expect(httpsRes.status).toBe(200);
    expect(httpsRes.headers.get('strict-transport-security')).toContain('max-age=63072000');

    const localReq = new NextRequest('http://127.0.0.1:3100/dashboard', {
      headers: {
        host: '127.0.0.1:3100',
        'x-forwarded-proto': 'http',
      },
    });
    const localRes = await proxy(localReq);
    expect(localRes.status).toBe(200);
    expect(localRes.headers.get('strict-transport-security')).toBeNull();
  });

  it('enforces same-origin and honeypot spam protection on API boundaries', async () => {
    const crossOriginReq = new Request('https://cybersentinel.in/api/contact', {
      method: 'POST',
      headers: {
        host: 'cybersentinel.in',
        origin: 'https://evil-spammer.example',
        'content-type': 'application/json',
      },
    });
    expect(isSameOriginRequest(crossOriginReq)).toBe(false);

    const forbiddenRes = await contactPost(crossOriginReq);
    expect(forbiddenRes.status).toBe(403);

    expect(hasTriggeredHoneypot({ website: 'https://spam.example' })).toBe(true);
    expect(hasTriggeredHoneypot({ website: '' })).toBe(false);

    const botReq = new Request('https://cybersentinel.in/api/contact', {
      method: 'POST',
      headers: {
        host: 'cybersentinel.in',
        origin: 'https://cybersentinel.in',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Bot User',
        email: 'bot@example.com',
        category: 'general-support',
        subject: 'Spam offer',
        message: 'This is a long enough message body for schema checks.',
        consent: true,
        website: 'http://buy-now.example',
      }),
    });
    const botRes = await contactPost(botReq);
    expect(botRes.status).toBe(400);
  });

  it('validates privacy-first analytics & Web Vitals ingestion', async () => {
    const okRes = await analyticsPost(
      new Request('http://localhost/api/analytics', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          event: 'web_vital',
          path: '/dashboard',
          meta: { name: 'LCP', rating: 'good', value: 820 },
        }),
      }),
    );
    expect(okRes.status).toBe(202);

    const badRes = await analyticsPost(
      new Request('http://localhost/api/analytics', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ event: 'unknown_event' }),
      }),
    );
    expect(badRes.status).toBe(400);
  });

  it('includes legal, privacy, terms, contact, and robots rules cleanly', () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls.some((u) => u.endsWith('/privacy'))).toBe(true);
    expect(urls.some((u) => u.endsWith('/terms'))).toBe(true);
    expect(urls.some((u) => u.endsWith('/contact'))).toBe(true);
    expect(urls.some((u) => u.endsWith('/legal'))).toBe(true);
    expect(urls.some((u) => u.endsWith('/legal/privacy-policy'))).toBe(true);

    const robotsConfig = robots();
    expect(robotsConfig.sitemap).toContain('/sitemap.xml');
  });

  it('exports and validates local session backups without accepting invalid JSON', () => {
    const payload = buildSessionBackupPayload({
      workspace: {
        dataMode: 'live',
        region: 'Global',
        category: 'All Categories',
        timeRange: 'Last 24 Hours',
      },
      consent: {
        cookiePreferences: { essential: true, preferences: true, diagnostics: false },
        marketingConsent: {
          optedIn: false,
          securityAdvisories: false,
          productUpdates: false,
          researchBulletins: false,
        },
      },
      scans: [],
    });

    const roundTrip = parseSessionBackupJson(JSON.stringify(payload));
    expect(roundTrip.ok).toBe(true);
    expect(parseSessionBackupJson('{bad-json')).toEqual({
      ok: false,
      error: 'Backup file is not valid JSON.',
    });
    expect(parseSessionBackupJson(JSON.stringify({ schemaVersion: 99 }))).toEqual({
      ok: false,
      error: 'Invalid CyberSentinel backup schema.',
    });
  });

  it('never leaks API secret keys in /api/health output', async () => {
    vi.stubEnv('VIRUSTOTAL_API_KEY', 'super-secret-vt-value');
    vi.stubEnv('GOOGLE_SAFE_BROWSING_API_KEY', 'super-secret-gsb-value');
    vi.stubEnv('ALIENVAULT_OTX_API_KEY', 'super-secret-otx-value');
    vi.stubEnv('CHAINABUSE_API_KEY', 'super-secret-chain-value');
    vi.stubEnv('GEMINI_API_KEY', 'super-secret-gemini-value');
    const res = await healthGet();
    const text = await res.text();
    const json = JSON.parse(text) as {
      auxiliaryProviders: Array<{ providerId: string }>;
      assistantProviders: { gemini: { configured: boolean } };
    };
    expect(res.status).toBe(200);
    expect(json.auxiliaryProviders.map((p) => p.providerId)).toContain('virustotal-file');
    expect(json.auxiliaryProviders.map((p) => p.providerId)).toContain('chainabuse');
    expect(json.assistantProviders.gemini.configured).toBe(true);
    expect(text).not.toContain('super-secret-vt-value');
    expect(text).not.toContain('super-secret-gsb-value');
    expect(text).not.toContain('super-secret-otx-value');
    expect(text).not.toContain('super-secret-chain-value');
    expect(text).not.toContain('super-secret-gemini-value');
  });
});
