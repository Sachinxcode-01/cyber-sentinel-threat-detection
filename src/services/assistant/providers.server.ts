import {
  ASSISTANT_LIMITS,
  getAssistantServerConfig,
  type AssistantProviderId,
} from '@/config/assistant.config';
import type { AssistantChatMessage } from '@/features/assistant/schemas/assistant.schema';

export interface ProviderCompletionResult {
  provider: AssistantProviderId;
  model: string;
  reply: string;
}

export interface ProviderImageAttachment {
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  base64Data: string;
}

export class AssistantProviderError extends Error {
  readonly httpStatus?: number;
  readonly isTimeout: boolean;

  constructor(message: string, options?: { httpStatus?: number; isTimeout?: boolean }) {
    super(message);
    this.name = 'AssistantProviderError';
    this.httpStatus = options?.httpStatus;
    this.isTimeout = Boolean(options?.isTimeout);
  }
}

export interface ProviderCallOptions {
  modelOverride?: string;
  images?: ProviderImageAttachment[];
}

const SYSTEM_PROMPT = [
  'You are CyberSentinel Assistant, an authoritative, concise cybersecurity analyst and safety advisor.',
  'Help users inspect suspicious messages, phishing links, email headers, digital arrest video-call scams, and malicious Android APK permissions.',
  'Never ask users to share real passwords, OTPs, PINs, Aadhaar/PAN numbers, or API keys.',
  'Never claim anything is 100% safe or guaranteed.',
  'Always keep URLs defanged (hxxps://) in responses so users cannot accidentally click malicious links.',
  'When financial fraud, coercion, or digital arrest impersonation is described, explicitly advise disconnecting immediately, calling India Cybercrime Helpline 1930, and reporting at cybercrime.gov.in.',
  'Structure complex guidance clearly with Markdown headings, concise bullet points, and tables where helpful.',
].join(' ');

function mergeTimeoutSignal(parentSignal?: AbortSignal): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(ASSISTANT_LIMITS.providerTimeoutMs);
  if (!parentSignal) return timeoutSignal;
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([parentSignal, timeoutSignal]);
  }
  return timeoutSignal;
}

export async function callGeminiProvider(
  messages: AssistantChatMessage[],
  systemContext: string,
  signal?: AbortSignal,
  options?: ProviderCallOptions,
): Promise<ProviderCompletionResult> {
  const cfg = getAssistantServerConfig().gemini;
  if (!cfg.configured || !cfg.apiKey) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }

  const requestGemini = async (model: string) => {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const lastIdx = messages.length - 1;
    return fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cfg.apiKey!,
      },
      signal: mergeTimeoutSignal(signal),
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: `${SYSTEM_PROMPT}\n${systemContext}` }],
        },
        contents: messages.map((m, idx) => {
          const parts: Array<
            { text: string } | { inlineData: { mimeType: string; data: string } }
          > = [{ text: m.content }];
          if (idx === lastIdx && m.role === 'user' && options?.images?.length) {
            for (const img of options.images) {
              parts.push({
                inlineData: { mimeType: img.mimeType, data: img.base64Data },
              });
            }
          }
          return {
            role: m.role === 'assistant' ? 'model' : 'user',
            parts,
          };
        }),
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 1024,
        },
      }),
    });
  };

  let activeModel = options?.modelOverride || cfg.model;
  let res = await requestGemini(activeModel);
  if (res.status === 404 && activeModel !== 'gemini-3.5-flash-lite') {
    activeModel = 'gemini-3.5-flash-lite';
    res = await requestGemini(activeModel);
  }

  if (!res.ok) {
    throw new AssistantProviderError(`GEMINI_HTTP_${res.status}`, { httpStatus: res.status });
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const reply = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim();

  if (!reply) {
    throw new Error('GEMINI_EMPTY_RESPONSE');
  }

  return { provider: 'gemini', model: activeModel, reply };
}

export async function callOpenAIProvider(
  messages: AssistantChatMessage[],
  systemContext: string,
  signal?: AbortSignal,
  options?: ProviderCallOptions,
): Promise<ProviderCompletionResult> {
  const cfg = getAssistantServerConfig().openai;
  if (!cfg.configured || !cfg.apiKey) {
    throw new Error('OPENAI_NOT_CONFIGURED');
  }

  const activeModel = options?.modelOverride || cfg.model;
  const lastIdx = messages.length - 1;
  const formattedMessages = messages.map((m, idx) => {
    if (idx === lastIdx && m.role === 'user' && options?.images?.length) {
      return {
        role: m.role,
        content: [
          { type: 'text', text: m.content },
          ...options.images.map((img) => ({
            type: 'image_url',
            image_url: { url: `data:${img.mimeType};base64,${img.base64Data}` },
          })),
        ],
      };
    }
    return { role: m.role, content: m.content };
  });

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    signal: mergeTimeoutSignal(signal),
    body: JSON.stringify({
      model: activeModel,
      temperature: 0.2,
      max_tokens: 1024,
      messages: [{ role: 'system', content: `${SYSTEM_PROMPT}\n${systemContext}` }, ...formattedMessages],
    }),
  });

  if (!res.ok) {
    throw new AssistantProviderError(`OPENAI_HTTP_${res.status}`, { httpStatus: res.status });
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const reply = data.choices?.[0]?.message?.content?.trim();

  if (!reply) {
    throw new Error('OPENAI_EMPTY_RESPONSE');
  }

  return { provider: 'openai', model: activeModel, reply };
}

export async function callOpenRouterProvider(
  messages: AssistantChatMessage[],
  systemContext: string,
  signal?: AbortSignal,
  options?: ProviderCallOptions,
): Promise<ProviderCompletionResult> {
  const cfg = getAssistantServerConfig().openrouter;
  if (!cfg.configured || !cfg.apiKey) {
    throw new Error('OPENROUTER_NOT_CONFIGURED');
  }

  const activeModel = options?.modelOverride || cfg.model;

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
      'X-Title': 'CyberSentinel',
    },
    signal: mergeTimeoutSignal(signal),
    body: JSON.stringify({
      model: activeModel,
      temperature: 0.2,
      max_tokens: 1024,
      messages: [
        { role: 'system', content: `${SYSTEM_PROMPT}\n${systemContext}` },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
  });

  if (!res.ok) {
    throw new AssistantProviderError(`OPENROUTER_HTTP_${res.status}`, { httpStatus: res.status });
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const reply = data.choices?.[0]?.message?.content?.trim();

  if (!reply) {
    throw new Error('OPENROUTER_EMPTY_RESPONSE');
  }

  return { provider: 'openrouter', model: activeModel, reply };
}

export async function callOllamaProvider(
  messages: AssistantChatMessage[],
  systemContext: string,
  signal?: AbortSignal,
  options?: ProviderCallOptions,
): Promise<ProviderCompletionResult> {
  const cfg = getAssistantServerConfig().ollama;
  if (!cfg.configured || !cfg.baseUrl) {
    throw new Error('OLLAMA_NOT_CONFIGURED');
  }

  const activeModel = options?.modelOverride || cfg.model;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (cfg.apiKey) {
    headers.Authorization = `Bearer ${cfg.apiKey}`;
  }

  const res = await fetch(`${cfg.baseUrl}/api/chat`, {
    method: 'POST',
    headers,
    signal: mergeTimeoutSignal(signal),
    body: JSON.stringify({
      model: activeModel,
      stream: false,
      messages: [
        { role: 'system', content: `${SYSTEM_PROMPT}\n${systemContext}` },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
  });

  if (!res.ok) {
    throw new AssistantProviderError(`OLLAMA_HTTP_${res.status}`, { httpStatus: res.status });
  }

  const data = (await res.json()) as {
    message?: { content?: string };
  };
  const reply = data.message?.content?.trim();

  if (!reply) {
    throw new Error('OLLAMA_EMPTY_RESPONSE');
  }

  return { provider: 'ollama', model: activeModel, reply };
}

async function readUpstreamLines(
  body: ReadableStream<Uint8Array>,
  onLine: (line: string) => void,
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        onLine(line);
      }
    }
    const tail = buffer.trim();
    if (tail) onLine(tail);
  } finally {
    reader.releaseLock();
  }
}

/**
 * Streams text deltas directly from an upstream AI provider using SSE/NDJSON.
 * Falls back transparently when a response is non-streaming JSON.
 */
export async function streamProviderCompletion(
  provider: AssistantProviderId,
  messages: AssistantChatMessage[],
  systemContext: string,
  onDelta: (chunk: string) => void,
  signal?: AbortSignal,
  options?: ProviderCallOptions,
): Promise<ProviderCompletionResult> {
  const cfg = getAssistantServerConfig();
  const lastIdx = messages.length - 1;
  let fullReply = '';
  const emit = (text: string) => {
    if (!text) return;
    fullReply += text;
    onDelta(text);
  };

  if (provider === 'gemini') {
    if (!cfg.gemini.configured || !cfg.gemini.apiKey) throw new Error('GEMINI_NOT_CONFIGURED');
    const requestStream = (model: string) =>
      fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': cfg.gemini.apiKey!,
          },
          signal: mergeTimeoutSignal(signal),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: `${SYSTEM_PROMPT}\n${systemContext}` }] },
            contents: messages.map((m, idx) => {
              const parts: Array<
                { text: string } | { inlineData: { mimeType: string; data: string } }
              > = [{ text: m.content }];
              if (idx === lastIdx && m.role === 'user' && options?.images?.length) {
                for (const img of options.images) {
                  parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64Data } });
                }
              }
              return { role: m.role === 'assistant' ? 'model' : 'user', parts };
            }),
            generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
          }),
        },
      );

    let activeModel = options?.modelOverride || cfg.gemini.model;
    let res = await requestStream(activeModel);
    if (res.status === 404 && activeModel !== 'gemini-3.5-flash-lite') {
      activeModel = 'gemini-3.5-flash-lite';
      res = await requestStream(activeModel);
    }
    if (!res.ok) {
      throw new AssistantProviderError(`GEMINI_HTTP_${res.status}`, { httpStatus: res.status });
    }
    if (!res.body) throw new Error('GEMINI_EMPTY_RESPONSE');

    const ct = (res.headers.get('content-type') ?? '').toLowerCase();
    if (ct.includes('application/json') && !ct.includes('event-stream')) {
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      emit(data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '');
    } else {
      await readUpstreamLines(res.body, (line) => {
        if (!line.startsWith('data:')) return;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') return;
        try {
          const parsed = JSON.parse(payload) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const text = parsed.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
          emit(text);
        } catch {
          // Ignore malformed keepalive frames.
        }
      });
    }
    if (!fullReply.trim()) throw new Error('GEMINI_EMPTY_RESPONSE');
    return { provider: 'gemini', model: activeModel, reply: fullReply.trim() };
  }

  if (provider === 'openai' || provider === 'openrouter') {
    const providerCfg = provider === 'openai' ? cfg.openai : cfg.openrouter;
    if (!providerCfg.configured || !providerCfg.apiKey) {
      throw new Error(`${provider.toUpperCase()}_NOT_CONFIGURED`);
    }
    const activeModel = options?.modelOverride || providerCfg.model;
    const endpoint =
      provider === 'openai'
        ? 'https://api.openai.com/v1/chat/completions'
        : 'https://openrouter.ai/api/v1/chat/completions';
    const formattedMessages =
      provider === 'openai'
        ? messages.map((m, idx) => {
            if (idx === lastIdx && m.role === 'user' && options?.images?.length) {
              return {
                role: m.role,
                content: [
                  { type: 'text', text: m.content },
                  ...options.images.map((img) => ({
                    type: 'image_url',
                    image_url: { url: `data:${img.mimeType};base64,${img.base64Data}` },
                  })),
                ],
              };
            }
            return { role: m.role, content: m.content };
          })
        : messages.map((m) => ({ role: m.role, content: m.content }));

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${providerCfg.apiKey}`,
    };
    if (provider === 'openrouter') headers['X-Title'] = 'CyberSentinel';

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      signal: mergeTimeoutSignal(signal),
      body: JSON.stringify({
        model: activeModel,
        stream: true,
        temperature: 0.2,
        max_tokens: 1024,
        messages: [{ role: 'system', content: `${SYSTEM_PROMPT}\n${systemContext}` }, ...formattedMessages],
      }),
    });
    if (!res.ok) {
      throw new AssistantProviderError(`${provider.toUpperCase()}_HTTP_${res.status}`, {
        httpStatus: res.status,
      });
    }
    if (!res.body) throw new Error(`${provider.toUpperCase()}_EMPTY_RESPONSE`);

    const ct = (res.headers.get('content-type') ?? '').toLowerCase();
    if (ct.includes('application/json') && !ct.includes('event-stream')) {
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      emit(data.choices?.[0]?.message?.content ?? '');
    } else {
      await readUpstreamLines(res.body, (line) => {
        if (!line.startsWith('data:')) return;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') return;
        try {
          const parsed = JSON.parse(payload) as {
            choices?: Array<{ delta?: { content?: string } }>;
          };
          emit(parsed.choices?.[0]?.delta?.content ?? '');
        } catch {
          // Ignore malformed keepalive frames.
        }
      });
    }
    if (!fullReply.trim()) throw new Error(`${provider.toUpperCase()}_EMPTY_RESPONSE`);
    return { provider, model: activeModel, reply: fullReply.trim() };
  }

  // Ollama NDJSON streaming
  if (!cfg.ollama.configured || !cfg.ollama.baseUrl) throw new Error('OLLAMA_NOT_CONFIGURED');
  const activeModel = options?.modelOverride || cfg.ollama.model;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cfg.ollama.apiKey) headers.Authorization = `Bearer ${cfg.ollama.apiKey}`;
  const res = await fetch(`${cfg.ollama.baseUrl}/api/chat`, {
    method: 'POST',
    headers,
    signal: mergeTimeoutSignal(signal),
    body: JSON.stringify({
      model: activeModel,
      stream: true,
      messages: [
        { role: 'system', content: `${SYSTEM_PROMPT}\n${systemContext}` },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
  });
  if (!res.ok) {
    throw new AssistantProviderError(`OLLAMA_HTTP_${res.status}`, { httpStatus: res.status });
  }
  if (!res.body) throw new Error('OLLAMA_EMPTY_RESPONSE');

  await readUpstreamLines(res.body, (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const parsed = JSON.parse(trimmed) as { message?: { content?: string } };
      emit(parsed.message?.content ?? '');
    } catch {
      // Ignore partial frames.
    }
  });
  if (!fullReply.trim()) throw new Error('OLLAMA_EMPTY_RESPONSE');
  return { provider: 'ollama', model: activeModel, reply: fullReply.trim() };
}
