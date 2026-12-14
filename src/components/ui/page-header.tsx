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
          className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)] transition-colors hover:text-[var(--primary)] focus-visible:rounded-md focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-3xl">
          {eyebrow && <p className="cs-section-eyebrow-text mb-1">{eyebrow}</p>}
          <h1 className="cs-title-page">{title}</h1>
          <p className="cs-subtitle-page mt-1">{description}</p>
        </div>
        {badge && <div className="shrink-0">{badge}</div>}
      </div>
    </header>
  );
}
