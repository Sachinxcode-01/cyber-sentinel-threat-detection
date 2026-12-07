'use client';

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { isSafeExternalHttpUrl } from '@/core/security/safe-url';
import type {
  ReputationResult,
  ReputationStatus,
} from '@/services/intelligence/providers/provider.interface';
import { cn } from '@/lib/utils';

const STATUS_STYLE: Record<
  ReputationStatus,
  { label: string; className: string; icon: typeof CheckCircle2 }
> = {
  listed: {
    label: 'Threat Listed',
    className: 'border-[#5A1D22] bg-[#2B1215] text-[#FCA5A5]',
    icon: ShieldAlert,
  },
  'no-match': {
    label: 'No Match Returned',
    className: 'border-[#1B4A4A] bg-[#0B2324] text-[#37E5DB]',
    icon: CheckCircle2,
  },
  unavailable: {
    label: 'Unavailable',
    className: 'border-[#3F3412] bg-[#211B0C] text-[#FDE047]',
    icon: AlertTriangle,
  },
  'not-checked': {
    label: 'Not Checked',
    className: 'border-[#252D2F] bg-[#0E1416] text-[#9A9E9F]',
    icon: Info,
  },
  'rate-limited': {
    label: 'Rate Limited',
    className: 'border-[#543213] bg-[#291808] text-[#FB923C]',
    icon: AlertTriangle,
  },
  error: {
    label: 'Provider Error',
    className: 'border-[#4A1C20] bg-[#2B1215] text-[#FCA5A5]',
    icon: XCircle,
  },
};

export function ReputationResults({ results }: { results: ReputationResult[] }) {
  if (results.length === 0) return null;

  return (
    <section aria-label="Provider-Specific Reputation Findings" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="cs-card-title">Provider-Specific Reputation Results</h2>
        <span className="text-[10.5px] text-[#7D8587]">
          Each provider is evaluated and reported independently
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {results.map((item) => {
          const meta = STATUS_STYLE[item.status];
          const Icon = meta.icon;

          return (
            <article
              key={item.providerId}
              className="flex flex-col justify-between rounded-[8px] border border-[#182628] bg-[#081012] p-3.5 text-[11.5px]"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-medium text-[#FBFBFB]">{item.providerName}</h3>
                    <span className="cs-mono-meta text-[10px] uppercase text-[#7D8587]">
                      Scope: {item.scope}
                      {item.cached ? ' · Cached Result' : ''}
                    </span>
                  </div>

                  <span
                    className={cn(
                      'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border px-2 py-0.5 text-[10.5px] font-medium',
                      meta.className,
                    )}
                  >
                    <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{meta.label}</span>
                  </span>
                </div>

                {item.statusDetail && (
                  <p className="mt-2 text-[11.5px] leading-relaxed text-[#C5CDCE]">
                    {item.statusDetail}
                  </p>
                )}

                {item.threatCategories.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {item.threatCategories.map((cat) => (
                      <span
                        key={cat}
                        className="rounded border border-[#5A1D22] bg-[#2B1215] px-2 py-0.5 text-[10px] font-medium text-[#FCA5A5]"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                )}

                {(item.listingTimestamp || item.urlStatus) && (
                  <div className="mt-2 grid grid-cols-2 gap-2 rounded border border-[#142022] bg-[#050B0D] px-2.5 py-1.5 text-[10.5px]">
                    {item.listingTimestamp && (
                      <div>
                        <span className="text-[#6E7678]">First Listed: </span>
                        <span className="cs-mono-meta text-[#E6EBEB]">{item.listingTimestamp}</span>
                      </div>
                    )}
                    {item.urlStatus && (
                      <div>
                        <span className="text-[#6E7678]">URL Status: </span>
                        <span className="cs-mono-meta uppercase text-[#E6EBEB]">
                          {item.urlStatus}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-3 space-y-1.5 border-t border-[#152224] pt-2 text-[10.5px] text-[#7D8587]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
                    <span>
                      {item.checkedAt
                        ? `Checked ${new Date(item.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                        : 'Not queried'}
                    </span>
                  </span>

                  {item.sourceUrl && isSafeExternalHttpUrl(item.sourceUrl) && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#19C0BA] hover:text-[#37E5DB]"
                    >
                      <span>Provider Reference</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>

                {item.attribution && (
                  <p className="text-[10px] text-[#6E7678]">Attribution: {item.attribution}</p>
                )}

                {item.limitations.length > 0 && (
                  <p className="text-[10px] leading-snug text-[#7D8587]">{item.limitations[0]}</p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
