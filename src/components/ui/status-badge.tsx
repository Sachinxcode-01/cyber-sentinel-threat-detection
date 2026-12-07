import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type BadgeTone = 'primary' | 'caution' | 'high' | 'critical' | 'neutral';

const TONE_CLASSES: Record<BadgeTone, string> = {
  primary: 'bg-[#102627] text-[#19C0BA] border-[#1B3A3C]',
  caution: 'bg-[#26200D] text-[#EAB308] border-[#3F3412]',
  high: 'bg-[#2A180B] text-[#F97316] border-[#482610]',
  critical: 'bg-[#2B1215] text-[#EF4444] border-[#4A1C20]',
  neutral: 'bg-[#12191B] text-[#9A9E9F] border-[#1F2A2C]',
};

interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function StatusBadge({ tone = 'neutral', className, children, ...props }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[10px] font-medium leading-none tracking-tight',
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
