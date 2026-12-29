import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  description: string;
  backHref?: string;
  backLabel?: string;
  eyebrow?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  backHref = '/dashboard',
  backLabel = 'Back to Operations Center',
  eyebrow,
  badge,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={backHref}
          className="group inline-flex items-center gap-1.5 text-[12px] text-(--text-secondary) transition-colors hover:text-primary focus-visible:rounded-md focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
        >
          <ArrowLeft
            className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
            aria-hidden="true"
          />
          <span>{backLabel}</span>
        </Link>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-3xl">
          {eyebrow && <p className="cs-section-eyebrow-text cs-subtitle-rise mb-1">{eyebrow}</p>}
          <h1 className="cs-title-page cs-text-rise">{title}</h1>
          <div
            aria-hidden="true"
            className="cs-rule-draw mt-2 h-px w-12 bg-linear-to-r from-[#19C0BA] to-transparent"
          />
          <p className="cs-subtitle-page cs-subtitle-rise mt-2">{description}</p>
        </div>
        {badge && <div className="shrink-0">{badge}</div>}
      </div>
    </header>
  );
}
