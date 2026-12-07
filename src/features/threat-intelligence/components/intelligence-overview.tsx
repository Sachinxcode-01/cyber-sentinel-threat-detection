'use client';

import type { ProviderStatusMetadata } from '@/services/intelligence/providers/provider.interface';
import type { SanitizedIntelligenceRecord } from '@/stores/session-scan.store';

interface IntelligenceOverviewProps {
  records: SanitizedIntelligenceRecord[];
  providers: ProviderStatusMetadata[];
  totalUrlScans: number;
}

export function IntelligenceOverview({
  records,
  providers,
  totalUrlScans,
}: IntelligenceOverviewProps) {
  const completedChecks = records.filter(
    (r) => r.assessmentStatus === 'complete' || r.assessmentStatus === 'partial',
  ).length;
  const listedUrls = records.filter((r) =>
    r.providerStatuses.some((p) => p.status === 'listed'),
  ).length;
  const noMatchChecks = records.filter(
    (r) =>
      r.providerStatuses.some((p) => p.status === 'no-match') &&
      !r.providerStatuses.some((p) => p.status === 'listed'),
  ).length;
  const incompleteChecks = records.filter(
    (r) => r.assessmentStatus === 'partial' || r.assessmentStatus === 'unavailable',
  ).length;
  const configuredExternal = providers.filter(
    (p) => p.providerId !== 'local-rules-engine' && p.availabilityState === 'configured',
  ).length;

  const cards = [
    {
      label: 'Completed Reputation Checks',
      value: String(completedChecks),
      meta: `${totalUrlScans} total session URL scan(s)`,
    },
    {
      label: 'Provider-Listed URLs',
      value: String(listedUrls),
      meta: 'Verified threat-list matches',
    },
    {
      label: 'No-Match Checks',
      value: String(noMatchChecks),
      meta: 'Not proof of safety',
    },
    {
      label: 'Incomplete / Partial Checks',
      value: String(incompleteChecks),
      meta: `${configuredExternal}/2 external providers configured`,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <section key={card.label} className="cs-card-metric p-4">
          <p className="text-[11px] text-[#9A9E9F]">{card.label}</p>
          <p className="cs-metric-value mt-2">{card.value}</p>
          <p className="mt-1 text-[10.5px] text-[#7D8587]">{card.meta}</p>
        </section>
      ))}
    </div>
  );
}
