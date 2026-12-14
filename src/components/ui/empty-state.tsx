import Link from 'next/link';
import type { ReactNode } from 'react';
import { AlertTriangle, RotateCcw, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  actionHref?: string;
  actionLabel?: string;
  onAction?: () => void;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  actionHref,
  actionLabel,
  onAction,
  action,
  className,
}: EmptyStateProps) {
  return (
    <section
      className={cn(
        'cs-card flex flex-col items-center justify-center p-6 text-center',
        className,
      )}
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[#1E3B3E] bg-[#0B191B] text-(--primary-bright)">
        {icon ?? <ShieldCheck className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h2 className="text-[14px] font-medium text-(--text-primary)">{title}</h2>
      <p className="mt-1 max-w-md text-[12px] leading-relaxed text-(--text-secondary)">
        {description}
      </p>
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-(--primary-bright) transition-colors hover:bg-[#193537] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
        >
          {actionLabel}
        </Link>
      )}
      {!actionHref && onAction && actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-(--primary-bright) transition-colors hover:bg-[#193537] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
        >
          {actionLabel}
        </button>
      )}
      {action && <div className="mt-4">{action}</div>}
    </section>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
  retryLabel = 'Retry',
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#4A1C20] bg-[#1D0D0F] px-4 py-3 text-[12px] text-[#FCA5A5]',
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />
        <div>
          <p className="font-medium text-[#FEE2E2]">{title}</p>
          <p className="mt-0.5 text-[#FCA5A5]">{message}</p>
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#5B2127] bg-[#2B1215] px-2.5 py-1 text-[11.5px] font-medium text-[#FEE2E2] transition-colors hover:bg-[#3D191D] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#EF4444]"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}

export function LoadingSkeleton({
  rows = 3,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn('space-y-2.5', className)} aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="h-14 animate-pulse rounded-lg border border-[#182628] bg-[#0B1113]/85"
        />
      ))}
    </div>
  );
}
