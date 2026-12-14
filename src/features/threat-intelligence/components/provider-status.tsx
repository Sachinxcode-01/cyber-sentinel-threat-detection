'use client';

import { AlertTriangle, CheckCircle2, Clock, MinusCircle, ServerOff } from 'lucide-react';
import type { ProviderStatusMetadata } from '@/services/intelligence/providers/provider.interface';
import { cn } from '@/lib/utils';

const STATE_BADGE: Record<
  ProviderStatusMetadata['availabilityState'],
  { label: string; className: string; icon: typeof CheckCircle2 }
> = {
  configured: {
    label: 'Configured',
    className: 'border-[#1B4A4A] bg-[#0B2324] text-[#37E5DB]',
    icon: CheckCircle2,
  },
  'not-configured': {
    label: 'Not Configured',
    className: 'border-[#3F3412] bg-[#211B0C] text-[#FDE047]',
    icon: MinusCircle,
  },
  disabled: {
    label: 'Disabled',
    className: 'border-[#252D2F] bg-[#0E1416] text-[#9A9E9F]',
    icon: ServerOff,
  },
  'rate-limited': {
    label: 'Rate Limited',
    className: 'border-[#543213] bg-[#291808] text-[#FB923C]',
    icon: AlertTriangle,
  },
  'temporarily-unavailable': {
    label: 'Temporarily Unavailable',
    className: 'border-[#4A1C20] bg-[#2B1215] text-[#FCA5A5]',
    icon: AlertTriangle,
  },
};

export function ProviderStatusCards({
  providers,
  isLoading = false,
}: {
  providers: ProviderStatusMetadata[];
  isLoading?: boolean;
}) {
  if (isLoading && providers.length === 0) {
    return (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="cs-card h-36 animate-pulse p-4" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {providers.map((provider) => {
        const isConfiguredUntested =
          provider.availabilityState === 'configured' && !provider.lastSuccessfulCheckAt;
        const meta = isConfiguredUntested
          ? {
              label: 'Configured (Untested)',
              className: 'border-[#1B4A4A] bg-[#0B2324] text-[#9AC8C9]',
              icon: Clock,
            }
          : provider.availabilityState === 'configured'
            ? {
                label: 'Operational & Verified',
                className: STATE_BADGE.configured.className,
                icon: STATE_BADGE.configured.icon,
              }
            : STATE_BADGE[provider.availabilityState];
        const Icon = meta.icon;
        const lastCheck = provider.lastSuccessfulCheckAt
          ? new Date(provider.lastSuccessfulCheckAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })
          : 'No verified check yet';

        return (
          <article key={provider.providerId} className="cs-card flex flex-col justify-between p-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[12.5px] font-medium text-[#FBFBFB]">
                  {provider.providerName}
                </h3>
                <span
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border px-2 py-0.5 text-[10px] font-medium',
                    meta.className,
                  )}
                >
                  <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{meta.label}</span>
                </span>
              </div>

              <p className="mt-2 text-[11px] leading-relaxed text-[#9A9E9F]">
                {provider.dataSharedSummary}
              </p>
            </div>

            <div className="mt-3 space-y-1 border-t border-[#152224] pt-2.5 text-[10.5px] text-[#7D8587]">
              <div className="flex items-center justify-between gap-2">
                <span>Lookup Scope</span>
                <span className="cs-mono-meta uppercase text-[#B8C0C1]">{provider.scope}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
                  <span>Last Success</span>
                </span>
                <span className="cs-mono-meta text-[#B8C0C1]">{lastCheck}</span>
              </div>
              <p className="pt-1 text-[10px] text-[#8A9496]">{provider.commercialNote}</p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
