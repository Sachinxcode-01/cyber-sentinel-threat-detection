'use client';

import { ClipboardCheck, Layers, MessageSquareText, MessagesSquare } from 'lucide-react';
import type { DigitalArrestAssessmentMode } from '@/core/digital-arrest/types';
import { cn } from '@/lib/utils';

const MODES: Array<{
  id: DigitalArrestAssessmentMode;
  label: string;
  hint: string;
  icon: typeof MessageSquareText;
}> = [
  {
    id: 'message',
    label: 'Suspicious Message',
    hint: 'Analyze a notice, SMS, or WhatsApp message',
    icon: MessageSquareText,
  },
  {
    id: 'transcript',
    label: 'Call / Chat Transcript',
    hint: 'Analyze multi-turn caller & recipient lines',
    icon: MessagesSquare,
  },
  {
    id: 'questionnaire',
    label: 'Guided Questionnaire',
    hint: 'Answer 8 structured situation questions',
    icon: ClipboardCheck,
  },
  {
    id: 'combined',
    label: 'Combined Assessment',
    hint: 'Text/transcript + guided questionnaire',
    icon: Layers,
  },
];

interface AssessmentModeSelectorProps {
  mode: DigitalArrestAssessmentMode;
  onChange: (mode: DigitalArrestAssessmentMode) => void;
}

export function AssessmentModeSelector({ mode, onChange }: AssessmentModeSelectorProps) {
  return (
    <div
      role="group"
      aria-label="Digital Arrest Assessment Mode"
      className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4"
    >
      {MODES.map((item) => {
        const Icon = item.icon;
        const active = mode === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(item.id)}
            className={cn(
              'rounded-lg border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA]',
              active
                ? 'border-[#19C0BA] bg-[#132728] text-[#FBFBFB]'
                : 'border-[#1B2D30] bg-[#081012] text-[#9A9E9F] hover:border-[#2B4347] hover:text-[#E6EBEB]',
            )}
          >
            <div className="flex items-center gap-2">
              <Icon
                className={cn('h-3.5 w-3.5 shrink-0', active ? 'text-[#37E5DB]' : 'text-[#8A9496]')}
                aria-hidden="true"
              />
              <span className="text-[12px] font-medium">{item.label}</span>
            </div>
            <p className="mt-1 text-[10.5px] leading-snug text-[#8A9496]">{item.hint}</p>
          </button>
        );
      })}
    </div>
  );
}
