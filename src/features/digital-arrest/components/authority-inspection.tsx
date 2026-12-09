import { ExternalLink, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { AuthorityInspectionResult } from '@/core/digital-arrest/types';

export function AuthorityInspection({ inspection }: { inspection: AuthorityInspectionResult }) {
  return (
    <section aria-label="Authority Claim Inspection" className="cs-card p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {inspection.hasCoerciveImpersonation ? (
            <ShieldAlert className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
          ) : (
            <ShieldCheck className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          )}
          <h2 className="cs-card-title">Claimed Authority &amp; Context Inspection</h2>
        </div>
        <span className="cs-mono-meta rounded border border-[#193335] bg-[#0B1618] px-2 py-0.5 text-[10px] text-[#9AC8C9]">
          Officer ID Verification: Not Supported
        </span>
      </div>

      <p className="mb-3 rounded-lg border border-[#2C2113] bg-[#161108] p-2.5 text-[11px] leading-relaxed text-[#E5C585]">
        {inspection.disclaimer}
      </p>

      {inspection.matches.length === 0 ? (
        <p className="text-[12px] text-[#8A9496]">
          No specific law-enforcement, regulatory, or courier agency names were matched in the text.
        </p>
      ) : (
        <ul className="space-y-2">
          {inspection.matches.map((match) => (
            <li
              key={match.entry.id}
              className="rounded-lg border border-[#182628] bg-[#081012] p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[12.5px] font-medium text-[#FBFBFB]">
                    {match.entry.name}
                  </span>
                  <span className="ml-2 text-[10.5px] text-[#8A9496]">
                    ({match.entry.category})
                  </span>
                </div>
                <span
                  className={
                    match.contextClassification === 'coercive-impersonation'
                      ? 'cs-mono-meta rounded border border-[#5B1D24] bg-[#260B0E] px-2 py-0.5 text-[10px] text-[#FCA5A5]'
                      : 'cs-mono-meta rounded border border-[#193335] bg-[#0B1618] px-2 py-0.5 text-[10px] text-[#37E5DB]'
                  }
                >
                  {match.contextClassification === 'coercive-impersonation'
                    ? 'Coercive Context'
                    : match.contextClassification === 'protective-or-educational'
                      ? 'Protective / Educational Ref'
                      : 'Reference Only'}
                </span>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#C5CDCE]">
                {match.entry.legitimateContactNote}
              </p>
              <p className="mt-1 text-[11px] text-[#9A9E9F]">{match.entry.neverDoes}</p>
              <a
                href={match.entry.officialVerifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-[#37E5DB] hover:underline"
              >
                <span>Official Portal: {match.entry.officialVerifyUrl}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
