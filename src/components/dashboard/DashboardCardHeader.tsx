import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DashboardCardHeaderProps {
  title: string;
  href?: string;
  hrefLabel?: string;
  badgeText?: string;
  className?: string;
}

export function DashboardCardHeader({
  title,
  href,
  hrefLabel,
  badgeText,
  className,
}: DashboardCardHeaderProps) {
  return (
    <div className={cn('flex items-center justify-between gap-2', className)}>
      <div className="flex min-w-0 items-center gap-1.5">
        <h2 className="cs-card-title truncate">{title}</h2>
        {badgeText && (
          <span className="shrink-0 rounded border border-[#193335] bg-[#0D1E20] px-1 py-0.5 text-[8.5px] font-medium uppercase tracking-wider text-[#19C0BA]">
            {badgeText}
          </span>
        )}
      </div>

      {href ? (
        <Link
          href={href}
          aria-label={hrefLabel ?? `Open ${title}`}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] text-[#7D8587] transition-colors hover:bg-[#132224] hover:text-[#19C0BA] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
        >
          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
        </Link>
      ) : null}
    </div>
  );
}
