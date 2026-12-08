export type AssistantProviderId = 'gemini' | 'openai' | 'openrouter' | 'ollama';
export type AssistantProviderPreference = 'auto' | AssistantProviderId | 'local';

export const ASSISTANT_LIMITS = {
  maxMessageLength: 2000,
  maxMessagesPerRequest: 12,
  maxBodyBytes: 24 * 1024,
  providerTimeoutMs: 15_000,
} as const;

const PLACEHOLDER_MARKERS = ['REPLACE_WITH_', 'YOUR_', '•'];

function readOptionalEnv(
  envSource: Record<string, string | undefined>,
  key: string,
): string | null {
  const val = envSource[key]?.trim();
  if (!val) return null;
  if (PLACEHOLDER_MARKERS.some((marker) => val.includes(marker))) {
    return null;
  }
  return val;
}

export interface AssistantServerConfig {
  gemini: { configured: boolean; apiKey: string | null; model: string };
  openai: { configured: boolean; apiKey: string | null; model: string };
  openrouter: { configured: boolean; apiKey: string | null; model: string };
  ollama: { configured: boolean; baseUrl: string | null; apiKey: string | null; model: string };
}

export function getAssistantServerConfig(
  envSource: Record<string, string | undefined> = process.env,
): AssistantServerConfig {
  if (typeof window !== 'undefined') {
    throw new Error('getAssistantServerConfig() must only execute on the server.');
  }

  const geminiKey = readOptionalEnv(envSource, 'GEMINI_API_KEY');
  const openaiKey = readOptionalEnv(envSource, 'OPENAI_API_KEY');
  const openrouterKey = readOptionalEnv(envSource, 'OPENROUTER_API_KEY');
  const ollamaKey = readOptionalEnv(envSource, 'OLLAMA_API_KEY');
  const ollamaUrlRaw = readOptionalEnv(envSource, 'OLLAMA_BASE_URL');

  let ollamaBaseUrl: string | null = null;
  if (ollamaUrlRaw) {
    try {
      const parsed = new URL(ollamaUrlRaw);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        ollamaBaseUrl = parsed.toString().replace(/\/+$/, '');
      }
    } catch {
      ollamaBaseUrl = null;
    }
  } else if (ollamaKey) {
    ollamaBaseUrl = 'https://ollama.com';
  }

  return {
    gemini: {
      configured: Boolean(geminiKey),
      apiKey: geminiKey,
      model: readOptionalEnv(envSource, 'GEMINI_MODEL') ?? 'gemini-2.5-flash',
    },
    openai: {
      configured: Boolean(openaiKey),
      apiKey: openaiKey,
      model: readOptionalEnv(envSource, 'OPENAI_MODEL') ?? 'gpt-4o-mini',
    },
    openrouter: {
      configured: Boolean(openrouterKey),
      apiKey: openrouterKey,
      model: readOptionalEnv(envSource, 'OPENROUTER_MODEL') ?? 'openrouter/auto',
    },
    ollama: {
      configured: Boolean(ollamaBaseUrl),
      baseUrl: ollamaBaseUrl,
      apiKey: ollamaKey,
      model: readOptionalEnv(envSource, 'OLLAMA_MODEL') ?? 'llama3.2',
    },
  };
}

export function getPublicAssistantProviderStatus(
  envSource: Record<string, string | undefined> = process.env,
): Record<AssistantProviderId, { configured: boolean; model: string }> {
  const cfg = getAssistantServerConfig(envSource);
  return {
    gemini: { configured: cfg.gemini.configured, model: cfg.gemini.model },
    openai: { configured: cfg.openai.configured, model: cfg.openai.model },
    openrouter: { configured: cfg.openrouter.configured, model: cfg.openrouter.model },
    ollama: { configured: cfg.ollama.configured, model: cfg.ollama.model },
  };
}
