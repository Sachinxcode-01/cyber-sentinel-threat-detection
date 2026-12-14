import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/assistant/route';

describe('AI Security Assistant Streaming, Tool Calling & Auth Context (/api/assistant)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('streams SSE events (tools, delta, done) and runs threat_scanner tool with defanged URLs', async () => {
    const res = await POST(
      new Request('http://localhost:3000/api/assistant', {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
          'x-forwarded-for': '198.51.100.31',
        },
        body: JSON.stringify({
          messages: [
            {
              role: 'user',
              content:
                'Check this link https://sbi-kyc.paypa1-verify.example/login asking for my OTP immediately',
            },
          ],
          preferredProvider: 'local',
          consent: false,
          stream: true,
          contextScope: 'current-page',
          pageContext: {
            pathname: '/scan/url',
            pageTitle: 'Deceptive URL Scanner',
          },
        }),
      }),
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/event-stream');
    const bodyText = await res.text();
    expect(bodyText).toContain('event: tools');
    expect(bodyText).toContain('threat_scanner');
    expect(bodyText).toContain('hxxps://');
    expect(bodyText).toContain('event: delta');
    expect(bodyText).toContain('event: done');
  });

  it('rejects saved-reports context scope when unauthenticated with 401', async () => {
    const res = await POST(
      new Request('http://localhost:3000/api/assistant', {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
          'x-forwarded-for': '198.51.100.32',
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Summarize my saved reports' }],
          preferredProvider: 'local',
          consent: false,
          contextScope: 'saved-reports',
        }),
      }),
    );

    expect(res.status).toBe(401);
    const json = (await res.json()) as { error?: { code?: string } };
    expect(json.error?.code).toBe('UNAUTHORIZED_CONTEXT');
  });

  it('rejects unsafe SVG or malformed image attachments via Zod validation', async () => {
    const res = await POST(
      new Request('http://localhost:3000/api/assistant', {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
          'x-forwarded-for': '198.51.100.33',
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Inspect this file' }],
          preferredProvider: 'local',
          consent: false,
          attachments: [
            {
              id: 'att-bad',
              name: 'xss.svg',
              kind: 'image',
              mimeType: 'image/svg+xml',
              sizeBytes: 120,
              imageDataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
            },
          ],
        }),
      }),
    );

    expect(res.status).toBe(400);
  });
});
