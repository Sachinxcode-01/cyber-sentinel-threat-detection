import { StatusBadge } from '@/components/ui/status-badge';
import type { MetricSummary } from '@/types/dashboard';
import { cn } from '@/lib/utils';

interface MetricCardProps {
  metric: MetricSummary;
  className?: string;
}

export function MetricCard({ metric, className }: MetricCardProps) {
  const tone =
    metric.deltaTone === 'positive'
      ? 'primary'
      : metric.deltaTone === 'caution'
        ? 'caution'
        : metric.deltaTone === 'critical'
          ? 'critical'
          : 'neutral';

  return (
    <section
      aria-label={metric.title}
      className={cn(
        'cs-card-metric flex min-h-[112px] flex-col justify-between p-3.5 transition-colors hover:border-[#243B3E]',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[11.5px] font-normal leading-snug text-[#9A9E9F]">{metric.title}</h3>
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-1.5">
        <span
          className={cn(
            'cs-metric-value text-[20px] xl:text-[24px]',
            metric.unavailable && 'text-[#8A9496]',
          )}
        >
          {metric.value}
        </span>

        {metric.deltaLabel && (
          <StatusBadge tone={tone} className="shrink-0 whitespace-nowrap text-[9.5px]">
            {metric.deltaLabel}
          </StatusBadge>
        )}
      </div>
    </section>
  );
}
