'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface TextRevealProps {
  lines: readonly string[];
  as?: 'h1' | 'h2' | 'h3' | 'p';
  className?: string;
  lineClassName?: string;
  shimmerLastLine?: boolean;
  delay?: number;
  children?: ReactNode;
}

export function TextReveal({
  lines,
  as: Tag = 'h1',
  className,
  lineClassName,
  shimmerLastLine = false,
  delay = 0.06,
}: TextRevealProps) {
  return (
    <Tag className={cn('overflow-visible', className)}>
      {lines.map((line, index) => {
        const isLast = index === lines.length - 1;
        return (
          <span
            key={line}
            className={cn('block overflow-hidden pb-[0.06em] -mb-[0.06em]', lineClassName)}
          >
            <span
              className="cs-line-rise block"
              style={{ animationDelay: `${Math.round((delay + index * 0.09) * 1000)}ms` }}
            >
              {shimmerLastLine && isLast ? (
                <span className="cs-text-shimmer">{line}</span>
              ) : (
                line
              )}
            </span>
          </span>
        );
      })}
    </Tag>
  );
}
