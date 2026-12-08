'use client';

import type { InputTypePreference } from '@/core/detection/types';
import { cn } from '@/lib/utils';

const OPTIONS: { id: InputTypePreference; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'text', label: 'Text' },
  { id: 'url', label: 'URL' },
  { id: 'apk', label: 'APK/App' },
  { id: 'mixed', label: 'Mixed' },
];

interface InputTypeSelectorProps {
  value: InputTypePreference;
  onChange: (value: InputTypePreference) => void;
  disabled?: boolean;
}

export function InputTypeSelector({ value, onChange, disabled }: InputTypeSelectorProps) {
  return (
    <div
      role="group"
      aria-label="Input type"
      className="inline-flex items-center rounded-[6px] border border-[#17282A] bg-[#081012] p-0.5"
    >
      {OPTIONS.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              'rounded-[4px] px-2 py-0.5 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50',
              active
                ? 'bg-[#132728] text-[#37E5DB]'
                : 'text-[#7D8587] hover:text-[#DDE4E4]',
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
