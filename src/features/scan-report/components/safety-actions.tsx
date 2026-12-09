import Link from 'next/link';
import { PhoneCall, ShieldCheck } from 'lucide-react';
import { StatusBadge } from '@/components/ui/status-badge';
import type { RiskLevel, SafetyRecommendation, ThreatCategory } from '@/core/detection/types';

interface SafetyActionsProps {
  recommendations: SafetyRecommendation[];
  riskLevel: RiskLevel;
  categories: ThreatCategory[];
  emergencyHref?: string;
}

export function SafetyActions({
  recommendations,
  riskLevel,
  categories,
  emergencyHref = '/emergency',
}: SafetyActionsProps) {
  const showEmergencyShortcut =
    riskLevel === 'critical' || riskLevel === 'high' || categories.includes('digital-arrest');

  return (
    <section aria-label="Recommended Safety Actions" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Safety Recommendations</h2>
        </div>

        {showEmergencyShortcut && (
          <Link
            href={emergencyHref}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#4A1C20] bg-[#2B1215] px-2.5 py-1 text-[11px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#3B191D] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#EF4444]"
          >
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Emergency Help &amp; Helpline 1930</span>
          </Link>
        )}
      </div>

      <ul className="space-y-2.5">
        {recommendations.map((rec) => {
          const tone =
            rec.priority === 'immediate'
              ? 'critical'
              : rec.priority === 'high'
                ? 'high'
                : 'primary';

          return (
            <li
              key={rec.id}
              className="rounded-lg border border-[#182628] bg-[#081012] p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[12.5px] font-medium text-[#FBFBFB]">{rec.title}</h3>
                <StatusBadge tone={tone} className="uppercase">
                  {rec.priority}
                </StatusBadge>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#9A9E9F]">
                {rec.description}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
