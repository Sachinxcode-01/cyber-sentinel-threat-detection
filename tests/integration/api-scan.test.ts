import { beforeEach, describe, expect, it } from 'vitest';
import { GET as healthGet } from '@/app/api/health/route';
import { POST as scanPost } from '@/app/api/scan/route';
import { scanApiRateLimiter } from '@/core/security/rate-limiter';

describe('API routes /api/health and /api/scan', () => {
  beforeEach(() => {
    scanApiRateLimiter.reset();
  });

  it('returns engine version metadata from GET /api/health', async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const json = (await res.json()) as { status: string; storage: string };
    expect(json.status).toBe('ok');
    expect(json.storage).toBe('none');
  });

  it('analyzes valid submission on POST /api/scan', async () => {
    const req = new Request('http://localhost/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.1' },
      body: JSON.stringify({
        content: 'URGENT: Share your OTP at http://sbi-login.example/kyc',
        inputType: 'mixed',
      }),
    });

    const res = await scanPost(req);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { success: boolean; data: { riskScore: number } };
    expect(json.success).toBe(true);
    expect(json.data.riskScore).toBeGreaterThanOrEqual(40);
  });

  it('rejects wrong content-type (415), malformed JSON (400), and invalid input (400)', async () => {
    const wrongType = new Request('http://localhost/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'hello',
    });
    expect((await scanPost(wrongType)).status).toBe(415);

    const badJson = new Request('http://localhost/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad',
    });
    expect((await scanPost(badJson)).status).toBe(400);

    const emptyInput = new Request('http://localhost/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: '   ' }),
    });
    expect((await scanPost(emptyInput)).status).toBe(400);
  });

  it('rejects oversized body (413) and enforces rate limit (429)', async () => {
    const oversized = new Request('http://localhost/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'x'.repeat(35000) }),
    });
    expect((await scanPost(oversized)).status).toBe(413);

    for (let i = 0; i < 30; i++) {
      const okReq = new Request('http://localhost/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.77' },
        body: JSON.stringify({ content: 'Legitimate message check number ' + i }),
      });
      expect((await scanPost(okReq)).status).toBe(200);
    }

    const limitedReq = new Request('http://localhost/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.77' },
      body: JSON.stringify({ content: 'One request too many' }),
    });
    expect((await scanPost(limitedReq)).status).toBe(429);
  });
});
