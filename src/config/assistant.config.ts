import { readOptionalEnvValue } from '@/config/env-utils';

export type AssistantProviderId = 'gemini' | 'openai' | 'openrouter' | 'ollama';
export type AssistantProviderPreference = 'auto' | AssistantProviderId | 'local';

export const ASSISTANT_LIMITS = {
  maxMessageLength: 2000,
  maxMessagesPerRequest: 12,
  maxBodyBytes: 24 * 1024,
  providerTimeoutMs: 15_000,
} as const;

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

  const geminiKey = readOptionalEnvValue(envSource, 'GEMINI_API_KEY');
  const openaiKey = readOptionalEnvValue(envSource, 'OPENAI_API_KEY');
  const openrouterKey = readOptionalEnvValue(envSource, 'OPENROUTER_API_KEY');
  const ollamaKey = readOptionalEnvValue(envSource, 'OLLAMA_API_KEY');
  const ollamaUrlRaw = readOptionalEnvValue(envSource, 'OLLAMA_BASE_URL');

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
      model: readOptionalEnvValue(envSource, 'GEMINI_MODEL') ?? 'gemini-flash-latest',
    },
    openai: {
      configured: Boolean(openaiKey),
      apiKey: openaiKey,
      model: readOptionalEnvValue(envSource, 'OPENAI_MODEL') ?? 'gpt-4o-mini',
    },
    openrouter: {
      configured: Boolean(openrouterKey),
      apiKey: openrouterKey,
      model: readOptionalEnvValue(envSource, 'OPENROUTER_MODEL') ?? 'openrouter/auto',
    },
    ollama: {
      configured: Boolean(ollamaBaseUrl),
      baseUrl: ollamaBaseUrl,
      apiKey: ollamaKey,
      model: readOptionalEnvValue(envSource, 'OLLAMA_MODEL') ?? 'llama3.2',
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
