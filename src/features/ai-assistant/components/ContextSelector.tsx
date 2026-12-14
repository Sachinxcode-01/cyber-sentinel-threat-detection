'use client';

import { Compass, Lock } from 'lucide-react';
import type { AssistantContextScope } from '@/features/assistant/schemas/assistant.schema';
import type { AssistantPageContextMeta } from '@/features/ai-assistant/types/assistant-window.types';
import { cn } from '@/lib/utils';

const CONTEXT_OPTIONS: Array<{
  value: AssistantContextScope;
  label: string;
  description: string;
  requiresAuth?: boolean;
}> = [
  {
    value: 'current-page',
    label: 'Current page',
    description: 'Uses safe route metadata and active scanner guidance',
  },
  {
    value: 'current-assessment',
    label: 'Current assessment',
    description: 'Attaches latest redacted risk score and indicators',
  },
  {
    value: 'saved-reports',
    label: 'My saved reports',
    description: 'Authorized synced summaries from your signed-in account',
    requiresAuth: true,
  },
  {
    value: 'scan-history',
    label: 'My scan history',
    description: 'Recent redacted session assessments',
  },
  {
    value: 'personal-analytics',
    label: 'My personal analytics',
    description: 'Aggregated session telemetry counts (non-PII)',
  },
  {
    value: 'general',
    label: 'General conversation',
    description: 'No page or assessment context attached',
  },
];

interface ContextSelectorProps {
  value: AssistantContextScope;
  isAuthenticated: boolean;
  pageContext: AssistantPageContextMeta;
  hasActiveScan: boolean;
  compact?: boolean;
  onChange: (scope: AssistantContextScope) => void;
}

export function ContextSelector({
  value,
  isAuthenticated,
  pageContext,
  hasActiveScan,
  compact = false,
  onChange,
}: ContextSelectorProps) {
  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', compact ? 'text-[11px]' : 'text-[12px]')}>
      <label
        htmlFor={compact ? 'floating-context-select' : 'workspace-context-select'}
        className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#8A9496]"
      >
        <Compass className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
        <span>Context:</span>
      </label>

      <select
        id={compact ? 'floating-context-select' : 'workspace-context-select'}
        aria-label="Assistant context scope"
        value={value}
        onChange={(e) => onChange(e.target.value as AssistantContextScope)}
        className="cs-auth-input h-7 max-w-51.25 cursor-pointer rounded-md border bg-[#070D0E] px-2 text-[11px] text-[#E6EBEB] focus:outline-none"
      >
        {CONTEXT_OPTIONS.map((opt) => (
          <option
            key={opt.value}
            value={opt.value}
            disabled={opt.requiresAuth && !isAuthenticated}
          >
            {opt.label}
            {opt.requiresAuth && !isAuthenticated ? ' (Sign in required)' : ''}
          </option>
        ))}
      </select>

      {value === 'current-page' && (
        <span className="truncate rounded-md border border-[#18292B] bg-[#081214] px-2 py-0.5 text-[10px] text-[#9CC7C8]">
          {pageContext.pageTitle}
        </span>
      )}

      {value === 'current-assessment' && (
        <span className="rounded-md border border-[#18292B] bg-[#081214] px-2 py-0.5 text-[10px] text-[#9CC7C8]">
          {hasActiveScan ? 'Redacted scan attached' : 'No active scan yet'}
        </span>
      )}

      {value === 'saved-reports' && !isAuthenticated && (
        <span className="inline-flex items-center gap-1 rounded-md border border-[#4A1C20] bg-[#2B1215] px-2 py-0.5 text-[10px] text-[#FCA5A5]">
          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
          Sign in required
        </span>
      )}
    </div>
  );
}
