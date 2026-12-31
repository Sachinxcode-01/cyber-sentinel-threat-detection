import { describe, expect, it, vi } from 'vitest';
import { GET as telemetryGet } from '@/app/api/telemetry/route';
import { analyzeThreat } from '@/core/detection/engine';
import { buildThreatReportPdfBytes } from '@/lib/export-report';
import { runDeepThreatScan } from '@/services/threat-engine/deep-scan.service';

describe('Multi-layered Threat Detection Engine upgrade', () => {
  it('auto-detects Text, URL, APK/App Link, and Mixed input types accurately', () => {
    const textOnly = analyzeThreat('Please stay on Skype call for CBI verification.');
    expect(textOnly.success && textOnly.data.inputType).toBe('text');

    const urlOnly = analyzeThreat('https://sbi-kyc.paypa1-verify.xyz/auth/login');
    expect(urlOnly.success && urlOnly.data.inputType).toBe('url');

    const apkInput = analyzeThreat(
      'https://apkpure-mirror.xyz/downloads/rbi-protect.apk with READ_SMS and BIND_ACCESSIBILITY_SERVICE',
    );
    expect(apkInput.success && apkInput.data.inputType).toBe('apk');

    const mixedInput = analyzeThreat(
      'Urgent KYC alert: update your account at https://bank-verify.xyz/login now.',
    );
    expect(mixedInput.success && mixedInput.data.inputType).toBe('mixed');
  });

  it('detects typosquatting against paypa1, sbi-kyc, and trai-gov', () => {
    for (const url of [
      'https://paypa1.com/signin',
      'https://sbi-kyc.com/login',
      'https://trai-gov.com/notice',
    ]) {
      const res = analyzeThreat(url, { mode: 'url' });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(
          res.data.findings.some((f) => f.signalGroup === 'deceptive-domain'),
          `Expected deceptive-domain finding for ${url}`,
        ).toBe(true);
      }
    }
  });

  it('flags domains registered < 30 days ago via RDAP and falls back gracefully on RDAP failure', async () => {
    const recentDate = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString();
    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes('rdap.verisign.com')) {
        return new Response(
          JSON.stringify({
            events: [{ eventAction: 'registration', eventDate: recentDate }],
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    const deep = await runDeepThreatScan('https://fresh-phish-kit-2026.com/login', {
      fetchImpl: mockFetch,
    });
    expect(deep.success).toBe(true);
    if (deep.success) {
      expect(deep.data.extractedIocs?.domains[0]?.newlyRegistered).toBe(true);
      expect(deep.data.extractedIocs?.domains[0]?.ageDays).toBeLessThan(30);
      expect(deep.data.findings.some((f) => f.ruleId === 'URL-RDAP-001')).toBe(true);
      expect(deep.data.explanations?.some((e) => e.includes('registered'))).toBe(true);
    }

    const offlineDeep = await runDeepThreatScan('https://offline-fallback-domain-check.com/login', {
      fetchImpl: async () => {
        throw new Error('Network disabled');
      },
    });
    expect(offlineDeep.success).toBe(true);
    if (offlineDeep.success) {
      expect(offlineDeep.data.moduleStatuses?.find((m) => m.moduleId === 'url-reputation')?.mode).toBe(
        'heuristic-fallback',
      );
    }
  });

  it('detects APK permission combos, C2 Telegram webhooks, and MalwareBazaar hash hits', async () => {
    const sha256 = '4a7f9c12e8b3d0194f2a6c8e1d7b5a3c9e0f2b4d6a8c1e3f5a7b9d0c2e4f6a8b';
    const payload = `Install https://apkpure-mirror.xyz/rbi-patch.apk SHA256: ${sha256} Grant READ_SMS, RECEIVE_SMS, BIND_ACCESSIBILITY_SERVICE, SYSTEM_ALERT_WINDOW, REQUEST_INSTALL_PACKAGES. C2: https://api.telegram.org/bot7123456:AAFakeToken/sendMessage`;

    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      if (String(input).includes('mb-api.abuse.ch')) {
        return new Response(
          JSON.stringify({
            query_status: 'ok',
            data: [{ signature: 'SpyLoan.Android', file_type: 'apk', tags: ['apk', 'stealer'] }],
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    const res = await runDeepThreatScan(payload, { fetchImpl: mockFetch });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.inputType).toBe('apk');
      expect(res.data.extractedIocs?.apkPermissions).toContain('BIND_ACCESSIBILITY_SERVICE');
      expect(res.data.extractedIocs?.c2Webhooks.length).toBeGreaterThan(0);
      expect(res.data.findings.some((f) => f.ruleId === 'APP-COMBO-001')).toBe(true);
      expect(res.data.findings.some((f) => f.ruleId === 'APK-MB-001')).toBe(true);
      expect(res.data.vectorScores?.maliciousApp).toBeGreaterThanOrEqual(70);
    }
  });

  it('detects Hinglish & Hindi digital arrest scripts, extracts entities & financial handles, and scores 5 vectors', async () => {
    const script =
      'URGENT TRAI & CBI Notice Case #CBI-2026-8472: Call +91 9876543210. Aapka Aadhaar money laundering me pakda gaya hai, kisi ko mat batana warna turant giraftari hogi. Transfer Rs. 25,000 to UPI cbi.escrow@ybl, A/C 123456789012 IFSC SBIN0001234, or USDT 0xdead00000000000000000000000000000000beef within 2 hours.';

    const outcome = analyzeThreat(script);
    expect(outcome.success).toBe(true);
    if (outcome.success) {
      expect(outcome.data.riskScore).toBeGreaterThanOrEqual(80);
      expect(outcome.data.detectedLanguageHints).toContain('Hinglish');
      expect(outcome.data.extractedIocs?.claimedAgencies).toEqual(
        expect.arrayContaining(['CBI', 'TRAI']),
      );
      expect(outcome.data.extractedIocs?.badgeOrCaseNumbers.length).toBeGreaterThan(0);
      expect(outcome.data.extractedIocs?.phoneNumbers[0]).toContain('3210');
      expect(outcome.data.extractedIocs?.upiIds).toContain('cbi.escrow@ybl');
      expect(outcome.data.extractedIocs?.ifscCodes).toContain('SBIN0001234');
      expect(outcome.data.extractedIocs?.cryptoAddresses[0]?.currency).toBe('USDT-ERC20');
      expect(outcome.data.vectorScores?.authorityCoercion).toBeGreaterThanOrEqual(70);
      expect(outcome.data.vectorScores?.socialEngineering).toBeGreaterThanOrEqual(50);

      const pdfBytes = buildThreatReportPdfBytes(outcome.data);
      const pdfHeader = new TextDecoder().decode(pdfBytes.slice(0, 8));
      expect(pdfHeader).toBe('%PDF-1.4');
    }
  });

  it('serves live/fallback IoC telemetry cleanly from GET /api/telemetry', async () => {
    const res = await telemetryGet(new Request('http://localhost/api/telemetry'));
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      success: boolean;
      data: { feedStatus: string; items: unknown[] };
    };
    expect(json.success).toBe(true);
    expect(json.data.items.length).toBeGreaterThan(0);
  });

  it('flags crypto addresses from Chainabuse top-level array responses', async () => {
    vi.stubEnv('CHAINABUSE_API_KEY', 'mock-chainabuse-key');
    try {
      const mockFetch = vi.fn(async (input: string | URL | Request) => {
        if (String(input).includes('api.chainabuse.com/v0/reports')) {
          return new Response(
            JSON.stringify([{ id: 'rep_1', scamCategory: 'Phishing' }]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response('{}', { status: 404 });
      });

      const res = await runDeepThreatScan(
        'Send USDT to 0xdead00000000000000000000000000000000beef now.',
        { fetchImpl: mockFetch },
      );
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.findings.some((f) => f.ruleId === 'FIN-CHAINABUSE-001')).toBe(true);
        expect(res.data.extractedIocs?.cryptoAddresses[0]?.flagged).toBe(true);
      }
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('queries AlienVault OTX (ignoring whitelisted domains) and VirusTotal file hash in consented deep scans', async () => {
    vi.stubEnv('THREAT_INTELLIGENCE_ENABLED', 'true');
    vi.stubEnv('ALIENVAULT_OTX_API_KEY', 'mock-otx-key');
    vi.stubEnv('FILE_REPUTATION_ENABLED', 'true');
    vi.stubEnv('VIRUSTOTAL_ENABLED', 'true');
    vi.stubEnv('VIRUSTOTAL_API_KEY', 'mock-vt-key');

    try {
      const sha256 = '275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f';
      const mockFetch = vi.fn(async (input: string | URL | Request) => {
        const url = String(input);
        if (url.includes('otx.alienvault.com/api/v1/indicators/url/')) {
          if (url.includes('benign-whitelisted.com')) {
            return new Response(
              JSON.stringify({
                pulse_info: { count: 12, pulses: [{ name: 'Noise', tags: ['test'] }] },
                validation: [{ name: 'Whitelisted domain' }],
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
          return new Response(
            JSON.stringify({
              pulse_info: { count: 3, pulses: [{ name: 'Phish Pulse', tags: ['phishing', 'kyc'] }] },
              validation: [],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url.includes(`virustotal.com/api/v3/files/${sha256}`)) {
          return new Response(
            JSON.stringify({
              data: {
                id: sha256,
                type: 'file',
                attributes: {
                  last_analysis_stats: {
                    malicious: 42,
                    suspicious: 1,
                    harmless: 0,
                    undetected: 5,
                    timeout: 0,
                  },
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url.includes('virustotal.com/api/v3/urls/')) {
          return new Response('{}', { status: 404 });
        }
        return new Response('{}', { status: 404 });
      });

      const hitRes = await runDeepThreatScan(
        `Check https://evil-phish-portal.xyz/login and APK SHA256: ${sha256}`,
        { consentExternalIntel: true, fetchImpl: mockFetch },
      );
      expect(hitRes.success).toBe(true);
      if (hitRes.success) {
        const otxProvider = hitRes.data.reputation?.providers.find(
          (p) => p.providerId === 'alienvault-otx',
        );
        expect(otxProvider?.status).toBe('listed');
        expect(hitRes.data.findings.some((f) => f.ruleId === 'APK-VT-001')).toBe(true);
      }

      const whitelistRes = await runDeepThreatScan(
        'https://benign-whitelisted.com/docs',
        { consentExternalIntel: true, fetchImpl: mockFetch },
      );
      expect(whitelistRes.success).toBe(true);
      if (whitelistRes.success) {
        const otxProvider = whitelistRes.data.reputation?.providers.find(
          (p) => p.providerId === 'alienvault-otx',
        );
        expect(otxProvider?.status).toBe('no-match');
      }
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('skips VirusTotal URL lookups when VIRUSTOTAL_ENABLED is false even with an API key set', async () => {
    vi.stubEnv('THREAT_INTELLIGENCE_ENABLED', 'true');
    vi.stubEnv('VIRUSTOTAL_ENABLED', 'false');
    vi.stubEnv('VIRUSTOTAL_API_KEY', 'mock-vt-key');

    try {
      const calledUrls: string[] = [];
      const mockFetch = vi.fn(async (input: string | URL | Request) => {
        calledUrls.push(String(input));
        return new Response('{}', { status: 404 });
      });
      const res = await runDeepThreatScan('https://example-vt-disabled.com/login', {
        consentExternalIntel: true,
        fetchImpl: mockFetch,
      });
      expect(res.success).toBe(true);
      expect(calledUrls.some((url) => url.includes('virustotal.com/api/v3/urls/'))).toBe(false);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
