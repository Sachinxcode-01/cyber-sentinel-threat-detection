import {
  AlertTriangle,
  Info,
  OctagonAlert,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { RiskLevel } from '@/core/detection/types';
import { getRiskLevelMeta } from '@/core/scoring/risk-levels';
import { cn } from '@/lib/utils';

const LEVEL_STYLES: Record<RiskLevel, { classes: string; Icon: typeof ShieldCheck }> = {
  low: {
    classes: 'border-[#1B3A3C] bg-[#0D2123] text-[#37E5DB]',
    Icon: ShieldCheck,
  },
  caution: {
    classes: 'border-[#3F3412] bg-[#26200D] text-[#EAB308]',
    Icon: Info,
  },
  suspicious: {
    classes: 'border-[#4A2F10] bg-[#291B0B] text-[#F59E0B]',
    Icon: AlertTriangle,
  },
  high: {
    classes: 'border-[#482610] bg-[#2A180B] text-[#F97316]',
    Icon: ShieldAlert,
  },
  critical: {
    classes: 'border-[#4A1C20] bg-[#2B1215] text-[#EF4444]',
    Icon: OctagonAlert,
  },
};

interface RiskBadgeProps {
  level: RiskLevel;
  showRange?: boolean;
  className?: string;
}

export function RiskBadge({ level, showRange = false, className }: RiskBadgeProps) {
  const meta = getRiskLevelMeta(level);
  const { classes, Icon } = LEVEL_STYLES[level];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[5px] border px-2 py-0.5 text-[11px] font-medium leading-tight',
        classes,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.shortLabel}</span>
      {showRange && <span className="cs-mono-meta opacity-80">({meta.rangeLabel})</span>}
    </span>
  );
}
