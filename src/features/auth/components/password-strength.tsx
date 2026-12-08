'use client';

import { evaluatePasswordStrength } from '@/features/auth/services/auth.service';
import { cn } from '@/lib/utils';

interface PasswordStrengthProps {
  password: string;
  id?: string;
}

const BAR_COLORS: Record<number, string> = {
  0: 'bg-[#182628]',
  1: 'bg-[#EF4444]',
  2: 'bg-[#EAB308]',
  3: 'bg-[#19C0BA]',
  4: 'bg-[#37E5DB]',
};

export function PasswordStrength({ password, id }: PasswordStrengthProps) {
  const result = evaluatePasswordStrength(password);

  return (
    <div id={id} className="mt-1.5 space-y-1" aria-live="polite">
      <div className="grid grid-cols-4 gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={cn(
              'h-1 rounded-full transition-colors duration-150',
              result.score >= segment ? BAR_COLORS[result.score] : 'bg-[#142022]',
            )}
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 text-[10.5px]">
        <span className="text-[#8A9496]">{result.guidance}</span>
        <span
          className={cn(
            'cs-mono-meta shrink-0 font-medium',
            result.score >= 3
              ? 'text-[#37E5DB]'
              : result.score === 2
                ? 'text-[#FDE047]'
                : result.score === 1
                  ? 'text-[#FCA5A5]'
                  : 'text-[#7D8587]',
          )}
        >
          {result.label}
        </span>
      </div>
    </div>
  );
}
