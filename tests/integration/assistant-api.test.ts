import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, POST } from '@/app/api/assistant/route';
import { resetAssistantProviderCooldowns } from '@/services/assistant/assistant.service';

describe('AI Security Assistant API (/api/assistant)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    resetAssistantProviderCooldowns();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('reports configured provider status in GET without leaking API keys', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'secret-gemini-value-should-never-appear');
    vi.stubEnv('OPENROUTER_API_KEY', 'secret-openrouter-value-should-never-appear');
    vi.stubEnv('OPENAI_API_KEY', 'secret-openai-value-should-never-appear');
    vi.stubEnv('OLLAMA_API_KEY', 'secret-ollama-value-should-never-appear');

    const res = await GET();
    const text = await res.text();
    const json = JSON.parse(text) as {
      success: boolean;
      data: {
        providers: {
          gemini: { configured: boolean };
          openrouter: { configured: boolean };
          openai: { configured: boolean };
          ollama: { configured: boolean };
        };
      };
    };

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.providers.gemini.configured).toBe(true);
    expect(json.data.providers.openrouter.configured).toBe(true);
    expect(json.data.providers.openai.configured).toBe(true);
    expect(json.data.providers.ollama.configured).toBe(true);
    expect(text).not.toContain('secret-gemini-value');
    expect(text).not.toContain('secret-openrouter-value');
    expect(text).not.toContain('secret-openai-value');
    expect(text).not.toContain('secret-ollama-value');
  });

  it('returns deterministic local guidance when consent is false without external fetch', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'fake-gemini-key');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const res = await POST(
      new Request('http://localhost:3000/api/assistant', {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
          'x-forwarded-for': '198.51.100.10',
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'CBI officer on WhatsApp digital arrest call' }],
          preferredProvider: 'auto',
          consent: false,
        }),
      }),
    );

    const json = (await res.json()) as {
      success: boolean;
      data: { provider: string; reply: string };
    };
    expect(res.status).toBe(200);
    expect(json.data.provider).toBe('local-guidance');
    expect(json.data.reply).toContain('1930');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('redacts OTPs, Bearer tokens, and defangs URLs before sending to Gemini and falls back to OpenAI on error', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'fake-gemini-key');
    vi.stubEnv('OPENROUTER_API_KEY', '');
    vi.stubEnv('OPENAI_API_KEY', 'fake-openai-key');
    vi.stubEnv('OLLAMA_API_KEY', '');
    vi.stubEnv('OLLAMA_BASE_URL', '');

    const capturedBodies: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      capturedBodies.push(String(init?.body ?? ''));

      if (url.includes('generativelanguage.googleapis.com')) {
        return new Response('upstream error', { status: 503 });
      }
      if (url.includes('api.openai.com')) {
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: 'Disconnect immediately and verify with your bank.' } }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('unexpected', { status: 500 });
    });

    const res = await POST(
      new Request('http://localhost:3000/api/assistant', {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
          'x-forwarded-for': '198.51.100.11',
        },
        body: JSON.stringify({
          messages: [
            {
              role: 'user',
              content: 'OTP: 994411 at https://phish-bank.example/login Bearer mySecretJwt123',
            },
          ],
          preferredProvider: 'auto',
          consent: true,
        }),
      }),
    );

    const json = (await res.json()) as {
      success: boolean;
      data: { provider: string; fallbackUsed: boolean; reply: string };
    };

    expect(res.status).toBe(200);
    expect(json.data.provider).toBe('openai');
    expect(json.data.fallbackUsed).toBe(true);
    expect(capturedBodies).toHaveLength(2);
    for (const body of capturedBodies) {
      expect(body).not.toContain('994411');
      expect(body).not.toContain('mySecretJwt123');
      expect(body).toContain('hxxps://');
    }
  });

  it('supports OpenRouter with automatic secret redaction and fallback', async () => {
    vi.stubEnv('OPENROUTER_API_KEY', 'fake-openrouter-key');
    const capturedBodies: string[] = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      capturedBodies.push(String(init?.body ?? ''));
      if (url.includes('openrouter.ai/api/v1/chat/completions')) {
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: 'Do not install unknown APK files.' } }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('unexpected', { status: 500 });
    });

    const res = await POST(
      new Request('http://localhost:3000/api/assistant', {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
          'x-forwarded-for': '198.51.100.12',
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'OTP: 123456 APK link https://apk.example/app.apk' }],
          preferredProvider: 'openrouter',
          consent: true,
        }),
      }),
    );

    const json = (await res.json()) as {
      success: boolean;
      data: { provider: string; reply: string };
    };
    expect(res.status).toBe(200);
    expect(json.data.provider).toBe('openrouter');
    expect(capturedBodies[0]).not.toContain('123456');
    expect(capturedBodies[0]).toContain('hxxps://');
  });

  it('does not truncate AI assistant replies longer than 160 characters while still defanging URLs', async () => {
    vi.stubEnv('OPENROUTER_API_KEY', 'fake-openrouter-key');
    const longReply = `${'Security advice detail. '.repeat(12)}Avoid https://phish.example/reset immediately.`;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('openrouter.ai/api/v1/chat/completions')) {
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: longReply } }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('unexpected', { status: 500 });
    });

    const res = await POST(
      new Request('http://localhost:3000/api/assistant', {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
          'x-forwarded-for': '198.51.100.13',
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Give me detailed phishing protection steps.' }],
          preferredProvider: 'openrouter',
          consent: true,
        }),
      }),
    );

    const json = (await res.json()) as {
      success: boolean;
      data: { reply: string };
    };
    expect(res.status).toBe(200);
    expect(json.data.reply.length).toBeGreaterThan(250);
    expect(json.data.reply).toContain('hxxps://phish.example/reset');
    expect(json.data.reply).not.toContain('https://phish.example/reset');
  });

  it('retries Gemini with gemini-3.5-flash-lite when configured model returns 404', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'fake-gemini-key');
    vi.stubEnv('GEMINI_MODEL', 'gemini-2.5-flash');
    vi.stubEnv('OPENROUTER_API_KEY', '');
    vi.stubEnv('OPENAI_API_KEY', '');
    vi.stubEnv('OLLAMA_API_KEY', '');
    vi.stubEnv('OLLAMA_BASE_URL', '');

    const calledUrls: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      calledUrls.push(url);
      if (url.includes('gemini-2.5-flash')) {
        return new Response('model not found', { status: 404 });
      }
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'Call 1930 immediately.' }] } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    const res = await POST(
      new Request('http://localhost:3000/api/assistant', {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
          'x-forwarded-for': '198.51.100.14',
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Suspicious call claiming police arrest' }],
          preferredProvider: 'gemini',
          consent: true,
        }),
      }),
    );

    const json = (await res.json()) as {
      success: boolean;
      data: { provider: string; model: string; reply: string };
    };
    expect(res.status).toBe(200);
    expect(json.data.provider).toBe('gemini');
    expect(json.data.model).toBe('gemini-3.5-flash-lite');
    expect(calledUrls.some((u) => u.includes('gemini-3.5-flash-lite'))).toBe(true);
  });

  it('cools down 402/429 AI providers in auto mode and streams real upstream SSE deltas', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'fake-gemini-key');
    vi.stubEnv('OPENROUTER_API_KEY', 'fake-openrouter-key');
    vi.stubEnv('OPENAI_API_KEY', '');
    vi.stubEnv('OLLAMA_API_KEY', '');
    vi.stubEnv('OLLAMA_BASE_URL', '');

    let geminiCalls = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('generativelanguage.googleapis.com')) {
        geminiCalls += 1;
        return new Response('quota exceeded', { status: 429 });
      }
      if (url.includes('openrouter.ai/api/v1/chat/completions')) {
        const sse =
          'data: {"choices":[{"delta":{"content":"First "}}]}\n\n' +
          'data: {"choices":[{"delta":{"content":"https:/"}}]}\n\n' +
          'data: {"choices":[{"delta":{"content":"/evil.example/steal ok"}}]}\n\n' +
          'data: [DONE]\n\n';
        return new Response(sse, {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        });
      }
      return new Response('unexpected', { status: 500 });
    });

    const req = (ip: string) =>
      new Request('http://localhost:3000/api/assistant', {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
          'x-forwarded-for': ip,
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Explain phishing briefly' }],
          preferredProvider: 'auto',
          consent: true,
          stream: true,
        }),
      });

    const first = await (await POST(req('198.51.100.51'))).text();
    expect(first).toContain('"text":"First "');
    expect(first).toContain('hxxps://evil.example/steal');
    expect(first).not.toContain('https://evil.example/steal');
    expect(first).toContain('"provider":"openrouter"');
    expect(geminiCalls).toBe(1);

    // Second auto request skips cooling-down Gemini provider completely
    const second = await (await POST(req('198.51.100.52'))).text();
    expect(second).toContain('"provider":"openrouter"');
    expect(geminiCalls).toBe(1);
  });

  it('rejects cross-origin POST requests with 403', async () => {
    const res = await POST(
      new Request('https://cybersentinel.in/api/assistant', {
        method: 'POST',
        headers: {
          host: 'cybersentinel.in',
          origin: 'https://evil.example',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'hello' }],
        }),
      }),
    );
    expect(res.status).toBe(403);
  });

  it('forwards image attachments to OpenRouter and handles SSE stream abort cleanly', async () => {
    vi.stubEnv('OPENROUTER_API_KEY', 'fake-openrouter-key');
    const capturedBodies: string[] = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      capturedBodies.push(String(init?.body ?? ''));
      if (url.includes('openrouter.ai/api/v1/chat/completions')) {
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: 'Screenshot analyzed safely.' } }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('unexpected', { status: 500 });
    });

    const imgRes = await POST(
      new Request('http://localhost:3000/api/assistant', {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
          'x-forwarded-for': '198.51.100.60',
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Check this screenshot for phishing' }],
          preferredProvider: 'openrouter',
          consent: true,
          attachments: [
            {
              id: 'att-1',
              name: 'scam.png',
              kind: 'image',
              mimeType: 'image/png',
              sizeBytes: 64,
              imageDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
            },
          ],
        }),
      }),
    );
    expect(imgRes.status).toBe(200);
    expect(capturedBodies[0]).toContain('image_url');
    expect(capturedBodies[0]).toContain('data:image/png;base64,iVBORw0KGgo=');

    const abortController = new AbortController();
    const sseRes = await POST(
      new Request('http://localhost:3000/api/assistant', {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
          'x-forwarded-for': '198.51.100.61',
        },
        signal: abortController.signal,
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Give local advice' }],
          preferredProvider: 'local',
          consent: false,
          stream: true,
        }),
      }),
    );
    expect(sseRes.status).toBe(200);
    abortController.abort();
    await sseRes.body?.cancel();
  });
});
