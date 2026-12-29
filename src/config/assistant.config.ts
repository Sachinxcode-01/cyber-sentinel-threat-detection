import { readOptionalEnvValue } from '@/config/env-utils';

export type AssistantProviderId = 'gemini' | 'openai' | 'openrouter' | 'ollama';
export type AssistantProviderPreference = 'auto' | AssistantProviderId | 'local';

export interface AssistantModelOption {
  id: string;
  label: string;
  provider: AssistantProviderId | 'local';
  supportsVision?: boolean;
  description: string;
}

export const ASSISTANT_MODEL_CATALOG: readonly AssistantModelOption[] = [
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite (Recommended)',
    provider: 'gemini',
    supportsVision: true,
    description: 'Fast, current multimodal security guidance',
  },
  {
    id: 'gemini-3.1-flash-lite',
    label: 'Gemini 3.1 Flash-Lite',
    provider: 'gemini',
    supportsVision: true,
    description: 'Low-latency reasoning and fast triage',
  },
  {
    id: 'gemini-flash-lite-latest',
    label: 'Gemini Flash-Lite (Latest)',
    provider: 'gemini',
    supportsVision: true,
    description: 'Rolling latest Gemini Flash-Lite alias',
  },
  {
    id: 'openrouter/auto',
    label: 'OpenRouter Auto',
    provider: 'openrouter',
    supportsVision: false,
    description: 'Automatic multi-model routing via OpenRouter',
  },
  {
    id: 'anthropic/claude-3.5-sonnet',
    label: 'Claude 3.5 Sonnet (OR)',
    provider: 'openrouter',
    supportsVision: false,
    description: 'Structured incident analysis via OpenRouter',
  },
  {
    id: 'gpt-4o-mini',
    label: 'GPT-4o Mini',
    provider: 'openai',
    supportsVision: true,
    description: 'Fast OpenAI triage model',
  },
  {
    id: 'gpt-4o',
    label: 'GPT-4o',
    provider: 'openai',
    supportsVision: true,
    description: 'High-capability OpenAI security analyst',
  },
  {
    id: 'llama3.2',
    label: 'Llama 3.2 (Ollama)',
    provider: 'ollama',
    supportsVision: false,
    description: 'Self-hosted Ollama or Ollama Cloud (credits required)',
  },
  {
    id: 'qwen2.5',
    label: 'Qwen 2.5 (Ollama)',
    provider: 'ollama',
    supportsVision: false,
    description: 'Code & URL inspection model (self-hosted Ollama)',
  },
  {
    id: 'deterministic-rules',
    label: 'Deterministic Local Engine',
    provider: 'local',
    supportsVision: false,
    description: '100% offline rule-based CyberSentinel guidance',
  },
] as const;

export const ASSISTANT_LIMITS = {
  maxMessageLength: 2000,
  maxMessagesPerRequest: 12,
  maxBodyBytes: 512 * 1024,
  maxAttachmentsPerRequest: 3,
  maxTextAttachmentLength: 4000,
  maxImageAttachmentDataUrlLength: 320 * 1024,
  providerTimeoutMs: 18_000,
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
      model: readOptionalEnvValue(envSource, 'GEMINI_MODEL') ?? 'gemini-3.5-flash-lite',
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
