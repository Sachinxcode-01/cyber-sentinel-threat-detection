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

const SYSTEM_PROMPT = [
  'You are CyberSentinel Assistant, a concise, practical cybersecurity advisor.',
  'Help users verify suspicious messages, phishing links, digital arrest video-call scams, and malicious APK requests.',
  'Never ask users to share real passwords, OTPs, PINs, Aadhaar/PAN numbers, or API keys.',
  'Never claim anything is 100% safe or guaranteed.',
  'When financial fraud, coercion, or digital arrest impersonation is described, explicitly advise disconnecting immediately, calling India Cybercrime Helpline 1930, and reporting at cybercrime.gov.in.',
  'Keep responses structured with clear bullet steps.',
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
): Promise<ProviderCompletionResult> {
  const cfg = getAssistantServerConfig().gemini;
  if (!cfg.configured || !cfg.apiKey) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }

  const requestGemini = async (model: string) => {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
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
        contents: messages.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 700,
        },
      }),
    });
  };

  let activeModel = cfg.model;
  let res = await requestGemini(activeModel);
  if (res.status === 404 && activeModel !== 'gemini-flash-latest') {
    activeModel = 'gemini-flash-latest';
    res = await requestGemini(activeModel);
  }

  if (!res.ok) {
    throw new Error(`GEMINI_HTTP_${res.status}`);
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
): Promise<ProviderCompletionResult> {
  const cfg = getAssistantServerConfig().openai;
  if (!cfg.configured || !cfg.apiKey) {
    throw new Error('OPENAI_NOT_CONFIGURED');
  }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    signal: mergeTimeoutSignal(signal),
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.2,
      max_tokens: 700,
      messages: [
        { role: 'system', content: `${SYSTEM_PROMPT}\n${systemContext}` },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`OPENAI_HTTP_${res.status}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const reply = data.choices?.[0]?.message?.content?.trim();

  if (!reply) {
    throw new Error('OPENAI_EMPTY_RESPONSE');
  }

  return { provider: 'openai', model: cfg.model, reply };
}

export async function callOpenRouterProvider(
  messages: AssistantChatMessage[],
  systemContext: string,
  signal?: AbortSignal,
): Promise<ProviderCompletionResult> {
  const cfg = getAssistantServerConfig().openrouter;
  if (!cfg.configured || !cfg.apiKey) {
    throw new Error('OPENROUTER_NOT_CONFIGURED');
  }

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
      'X-Title': 'CyberSentinel',
    },
    signal: mergeTimeoutSignal(signal),
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.2,
      max_tokens: 700,
      messages: [
        { role: 'system', content: `${SYSTEM_PROMPT}\n${systemContext}` },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`OPENROUTER_HTTP_${res.status}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const reply = data.choices?.[0]?.message?.content?.trim();

  if (!reply) {
    throw new Error('OPENROUTER_EMPTY_RESPONSE');
  }

  return { provider: 'openrouter', model: cfg.model, reply };
}

export async function callOllamaProvider(
  messages: AssistantChatMessage[],
  systemContext: string,
  signal?: AbortSignal,
): Promise<ProviderCompletionResult> {
  const cfg = getAssistantServerConfig().ollama;
  if (!cfg.configured || !cfg.baseUrl) {
    throw new Error('OLLAMA_NOT_CONFIGURED');
  }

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
      model: cfg.model,
      stream: false,
      messages: [
        { role: 'system', content: `${SYSTEM_PROMPT}\n${systemContext}` },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`OLLAMA_HTTP_${res.status}`);
  }

  const data = (await res.json()) as {
    message?: { content?: string };
  };
  const reply = data.message?.content?.trim();

  if (!reply) {
    throw new Error('OLLAMA_EMPTY_RESPONSE');
  }

  return { provider: 'ollama', model: cfg.model, reply };
}
