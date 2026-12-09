import type { ReactNode } from 'react';
import { AnimatedHeading } from '@/features/landing/animations/AnimatedHeading';
import { cn } from '@/lib/utils';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  action?: ReactNode;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  action,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        'mb-8 flex flex-col gap-4 sm:mb-10',
        align === 'left' && action ? 'lg:flex-row lg:items-end lg:justify-between' : '',
        className,
      )}
    >
      <AnimatedHeading
        eyebrow={eyebrow}
        title={title}
        description={description}
        align={align}
      />
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
