import { CheckCircle2, FileWarning } from 'lucide-react';
import { RiskBadge } from '@/components/risk/risk-badge';
import type { DetectionFinding } from '@/core/detection/types';

export function EvidencePanel({ findings }: { findings: DetectionFinding[] }) {
  return (
    <section aria-label="Detected Threat Indicators" className="cs-card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="cs-card-title">Detected Indicators &amp; Evidence</h2>
        <span className="cs-mono-meta rounded border border-[#193335] bg-[#0D1E20] px-2 py-0.5 text-[10px] text-[#19C0BA]">
          {findings.length} {findings.length === 1 ? 'finding' : 'findings'}
        </span>
      </div>

      {findings.length === 0 ? (
        <div className="flex items-start gap-2.5 rounded-[8px] border border-[#182B2D] bg-[#091416] p-3.5 text-[12px] text-[#B8C0C1]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
          <div>
            <p className="font-medium text-[#E6EBEB]">No suspicious rule indicators matched</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[#9A9E9F]">
              No phishing lures, deceptive URL structures, digital arrest coercion cues, or
              application permission risks were triggered. Remember: an absence of matched rules
              does not guarantee legitimacy.
            </p>
          </div>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {findings.map((finding) => (
            <li
              key={finding.id}
              className="rounded-[8px] border border-[#182628] bg-[#081012] p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RiskBadge level={finding.severity} />
                  <h3 className="text-[12.5px] font-medium text-[#FBFBFB]">{finding.title}</h3>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-[#7D8587]">
                  <span className="cs-mono-meta rounded border border-[#1A2A2C] bg-[#0C1618] px-1.5 py-0.5">
                    {finding.ruleId}
                  </span>
                  <span className="rounded border border-[#1A2A2C] bg-[#0C1618] px-1.5 py-0.5 uppercase">
                    {finding.category}
                  </span>
                  <span className="cs-mono-meta text-[#37E5DB]">+{finding.weight}w</span>
                </div>
              </div>

              <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#9A9E9F]">
                {finding.description}
              </p>

              <div className="mt-2 flex items-start gap-1.5 rounded-[6px] border border-[#152224] bg-[#050A0B] px-2.5 py-1.5 text-[11px]">
                <FileWarning
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#19C0BA]"
                  aria-hidden="true"
                />
                <span className="cs-mono-meta break-all text-[#D8E0E0]">{finding.evidence}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
