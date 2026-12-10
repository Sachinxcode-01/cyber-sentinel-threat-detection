'use client';

import Link from 'next/link';
import {
  FileArchive,
  GitCompareArrows,
  Hash,
  KeyRound,
  Link2,
  MessageSquareWarning,
  ShieldCheck,
} from 'lucide-react';
import type { ApplicationAnalysisMode } from '@/core/application/types';
import { cn } from '@/lib/utils';

const MODES: Array<{
  id: ApplicationAnalysisMode;
  label: string;
  shortDesc: string;
  icon: typeof FileArchive;
}> = [
  {
    id: 'apk-file',
    label: 'APK File Inspection',
    shortDesc: 'Local static manifest & cert check',
    icon: FileArchive,
  },
  {
    id: 'install-url',
    label: 'Application Link',
    shortDesc: 'Zero-fetch install URL check',
    icon: Link2,
  },
  {
    id: 'permissions',
    label: 'Permission Assessment',
    shortDesc: 'Contextual permission matrix',
    icon: KeyRound,
  },
  {
    id: 'file-hash',
    label: 'File Hash (SHA-256)',
    shortDesc: 'Optional hash-only reputation',
    icon: Hash,
  },
  {
    id: 'install-message',
    label: 'Install Prompt Message',
    shortDesc: 'Sideload & remote-access cues',
    icon: MessageSquareWarning,
  },
];

interface AnalysisModeSelectorProps {
  mode: ApplicationAnalysisMode;
  onChange: (mode: ApplicationAnalysisMode) => void;
  disabled?: boolean;
}

export function AnalysisModeSelector({
  mode,
  onChange,
  disabled = false,
}: AnalysisModeSelectorProps) {
  return (
    <div className="space-y-2.5">
      <div
        role="group"
        aria-label="Application analysis mode"
        className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1"
      >
        {MODES.map((item) => {
          const Icon = item.icon;
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onChange(item.id)}
              className={cn(
                'flex min-h-11 items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50',
                active
                  ? 'border-[#19C0BA] bg-[#132728] text-[#FBFBFB]'
                  : 'border-[#1B2D30] bg-[#081012] text-[#9A9E9F] hover:border-[#254448] hover:text-[#E6EBEB]',
              )}
            >
              <Icon
                className={cn('h-4 w-4 shrink-0', active ? 'text-[#37E5DB]' : 'text-[#7D8587]')}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-medium">{item.label}</p>
                <p className="truncate text-[10.5px] text-[#7D8587]">{item.shortDesc}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-1.5 pt-1">
        <Link
          href="/scan/application/permissions"
          className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[#1B2D30] bg-[#091315] px-2.5 py-1.5 text-[11px] font-medium text-[#37E5DB] transition-colors hover:border-[#19C0BA] hover:bg-[#0F2123]"
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">Permissions</span>
        </Link>
        <Link
          href="/scan/application/compare"
          className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[#1B2D30] bg-[#091315] px-2.5 py-1.5 text-[11px] font-medium text-[#37E5DB] transition-colors hover:border-[#19C0BA] hover:bg-[#0F2123]"
        >
          <GitCompareArrows className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">Compare APKs</span>
        </Link>
      </div>
    </div>
  );
}
