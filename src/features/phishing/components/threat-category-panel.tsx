import { Layers, ShieldAlert } from 'lucide-react';
import { StatusBadge } from '@/components/ui/status-badge';
import type { CommunicationAssessment } from '@/core/detection/types';

function formatCategoryLabel(cat: string): string {
  return cat.replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function ThreatCategoryPanel({
  assessment,
}: {
  assessment: CommunicationAssessment;
}) {
  return (
    <section aria-label="Multi-Label Threat Categories and Coverage" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Communication Classification &amp; Coverage</h2>
        </div>
        <StatusBadge tone="primary" className="uppercase">
          Channel: {assessment.channel} ({assessment.channelSource})
        </StatusBadge>
      </div>

      <div className="space-y-3 text-[11.5px]">
        <div>
          <p className="mb-1.5 text-[10.5px] uppercase tracking-wider text-[#8A9496]">
            Multi-Label Threat Categories
          </p>
          <div className="flex flex-wrap gap-1.5">
            {assessment.categories.map((cat) => (
              <span
                key={cat}
                className={
                  cat === 'insufficient-evidence' || cat === 'unknown'
                    ? 'rounded-md border border-[#1C292B] bg-[#0B1416] px-2.5 py-1 text-[11px] text-[#9A9E9F]'
                    : 'rounded-md border border-[#1E3B3E] bg-[#102325] px-2.5 py-1 text-[11px] font-medium text-[#37E5DB]'
                }
              >
                {formatCategoryLabel(cat)}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-[#162325] pt-2.5 sm:grid-cols-3">
          <div className="rounded border border-[#182628] bg-[#081012] p-2">
            <p className="text-[10px] text-[#7D8587]">Content Rules</p>
            <p className="cs-mono-meta mt-0.5 text-[#E6EBEB]">{assessment.coverage.contentAnalysis}</p>
          </div>
          <div className="rounded border border-[#182628] bg-[#081012] p-2">
            <p className="text-[10px] text-[#7D8587]">Sender Identity</p>
            <p className="cs-mono-meta mt-0.5 text-[#E6EBEB]">{assessment.coverage.senderAnalysis}</p>
          </div>
          <div className="rounded border border-[#182628] bg-[#081012] p-2">
            <p className="text-[10px] text-[#7D8587]">Header Auth</p>
            <p className="cs-mono-meta mt-0.5 text-[#E6EBEB]">
              {assessment.coverage.headerAuthentication}
            </p>
          </div>
        </div>

        {assessment.coverage.missingInputs.length > 0 && (
          <div className="rounded-lg border border-[#3F3412] bg-[#1D180B]/70 p-2.5 text-[11px] text-[#FDE047]">
            <p className="mb-1 flex items-center gap-1.5 font-medium">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Incomplete Coverage Notice (does not increase risk score)</span>
            </p>
            <ul className="space-y-0.5 text-[#E5D38A]">
              {assessment.coverage.missingInputs.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
