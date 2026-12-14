'use client';

import { motion } from 'motion/react';
import { Cpu, ShieldCheck } from 'lucide-react';
import {
  ASSISTANT_MODEL_CATALOG,
  type AssistantProviderPreference,
} from '@/config/assistant.config';
import type { ProviderStatusMap } from '@/features/ai-assistant/types/assistant-window.types';
import { cn } from '@/lib/utils';

interface ModelSelectorProps {
  preferredProvider: AssistantProviderPreference;
  preferredModel: string;
  providerStatus: ProviderStatusMap | null;
  consent: boolean;
  compact?: boolean;
  onProviderChange: (provider: AssistantProviderPreference) => void;
  onModelChange: (model: string) => void;
  onConsentChange: (consent: boolean) => void;
}

export function ModelSelector({
  preferredProvider,
  preferredModel,
  providerStatus,
  consent,
  compact = false,
  onProviderChange,
  onModelChange,
  onConsentChange,
}: ModelSelectorProps) {
  const configuredCount = providerStatus
    ? Object.values(providerStatus).filter((p) => p.configured).length
    : 0;

  const filteredModels = ASSISTANT_MODEL_CATALOG.filter((m) => {
    if (preferredProvider === 'auto') return true;
    if (preferredProvider === 'local') return m.provider === 'local';
    return m.provider === preferredProvider;
  });

  const handleModelSelect = (nextModel: string) => {
    onModelChange(nextModel);
    const entry = ASSISTANT_MODEL_CATALOG.find((m) => m.id === nextModel);
    if (entry && entry.provider !== preferredProvider && preferredProvider !== 'auto') {
      onProviderChange(entry.provider);
    }
  };

  return (
    <div className={cn('space-y-2', compact ? 'text-[11px]' : 'text-[12px]')}>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div>
          <label
            htmlFor={compact ? 'floating-provider-select' : 'workspace-provider-select'}
            className="mb-1 flex items-center justify-between text-[10.5px] font-medium text-[#9A9E9F]"
          >
            <span>AI Provider</span>
            <motion.span
              key={configuredCount}
              initial={{ opacity: 0.6 }}
              animate={{ opacity: 1 }}
              className={cn(
                'inline-flex items-center gap-1 font-mono text-[10px]',
                configuredCount > 0 ? 'text-[#37E5DB]' : 'text-[#8A9496]',
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  configuredCount > 0 ? 'bg-[#37E5DB]' : 'bg-[#647476]',
                )}
                aria-hidden="true"
              />
              {configuredCount > 0 ? `${configuredCount} active` : 'Local only'}
            </motion.span>
          </label>
          <select
            id={compact ? 'floating-provider-select' : 'workspace-provider-select'}
            value={preferredProvider}
            onChange={(e) => {
              const nextProv = e.target.value as AssistantProviderPreference;
              onProviderChange(nextProv);
              if (nextProv === 'local') {
                onModelChange('deterministic-rules');
              } else if (nextProv !== 'auto') {
                const firstForProv = ASSISTANT_MODEL_CATALOG.find((m) => m.provider === nextProv);
                if (firstForProv) onModelChange(firstForProv.id);
              }
            }}
            className="cs-auth-input h-8 w-full cursor-pointer rounded-lg border bg-[#070D0E] px-2 text-[11.5px] text-[#FBFBFB] focus:outline-none"
          >
            <option value="auto">Auto Routing</option>
            <option value="gemini">
              Google Gemini {providerStatus?.gemini.configured ? '●' : '(Unconfigured)'}
            </option>
            <option value="openrouter">
              OpenRouter {providerStatus?.openrouter.configured ? '●' : '(Unconfigured)'}
            </option>
            <option value="openai">
              OpenAI {providerStatus?.openai.configured ? '●' : '(Unconfigured)'}
            </option>
            <option value="ollama">
              Ollama {providerStatus?.ollama.configured ? '●' : '(Unconfigured)'}
            </option>
            <option value="local">Local Rules Only</option>
          </select>
        </div>

        <div>
          <label
            htmlFor={compact ? 'floating-model-select' : 'workspace-model-select'}
            className="mb-1 flex items-center gap-1 text-[10.5px] font-medium text-[#9A9E9F]"
          >
            <Cpu className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
            <span>Model</span>
          </label>
          <select
            id={compact ? 'floating-model-select' : 'workspace-model-select'}
            value={preferredModel}
            onChange={(e) => handleModelSelect(e.target.value)}
            className="cs-auth-input h-8 w-full cursor-pointer rounded-lg border bg-[#070D0E] px-2 text-[11.5px] text-[#FBFBFB] focus:outline-none"
          >
            {filteredModels.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[#172628] bg-[#071012] p-2 text-[10.5px] leading-snug text-[#9A9E9F]">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => onConsentChange(e.target.checked)}
          className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer rounded border border-[#233B3E] bg-[#070D0E] accent-[#19C0BA]"
        />
        <span className="flex-1">
          <span className="inline-flex items-center gap-1 font-medium text-[#D2DADB]">
            <ShieldCheck className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
            Allow redacted cloud AI prompts
          </span>
          <span className="block text-[10px] text-[#7D8587]">
            OTPs, tokens, and URLs are scrubbed automatically. Unchecked stays 100% local.
          </span>
        </span>
      </label>
    </div>
  );
}
