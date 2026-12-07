import { Building2, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { FullUrlAnalysisResult } from '@/core/url/types';

export function ImpersonationPanel({ analysis }: { analysis: FullUrlAnalysisResult }) {
  const { brandInfo } = analysis;

  return (
    <section aria-label="Domain Impersonation Analysis" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Brand Impersonation Heuristics</h2>
        </div>
        <span className="cs-mono-meta text-[10px] text-[#7D8587]">
          Catalog v{brandInfo.datasetVersion}
        </span>
      </div>

      {brandInfo.isOfficialVerifiedDomain && brandInfo.matchedOfficialOrganization ? (
        <div className="flex items-start gap-2 rounded-[8px] border border-[#1B4A4A] bg-[#0B2324] p-3 text-[11.5px] text-[#37E5DB]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium">
              Matches Verified Official Domain ({brandInfo.matchedOfficialOrganization})
            </p>
            <p className="mt-0.5 text-[11px] text-[#B8C0C1]">
              Exact registrable domain match in the curated reference dataset. Still inspect path,
              query parameters, and message context carefully.
            </p>
          </div>
        </div>
      ) : brandInfo.matches.length === 0 ? (
        <p className="rounded-[8px] border border-[#182628] bg-[#081012] p-3 text-[11.5px] text-[#9A9E9F]">
          No lookalike or brand-impersonation indicators matched our curated banking, government,
          payment, or technology reference catalog.
        </p>
      ) : (
        <div className="space-y-2.5">
          {brandInfo.matches.map((match, idx) => (
            <article
              key={`${match.brand}-${match.matchType}-${idx}`}
              className="rounded-[8px] border border-[#4A1C20] bg-[#1E0E10] p-3 text-[11.5px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#FCA5A5]">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {match.organization} ({match.category})
                  </span>
                </span>
                <span className="cs-mono-meta rounded border border-[#5E2326] bg-[#2B1215] px-1.5 py-0.5 text-[10px] uppercase text-[#FCA5A5]">
                  {match.matchType}
                </span>
              </div>
              <p className="mt-1.5 text-[#E6EBEB]">{match.explanation}</p>
              <p className="mt-1.5 text-[10.5px] text-[#9A9E9F]">
                Verified official domains:{' '}
                <span className="cs-mono-meta text-[#37E5DB]">
                  {match.officialDomains.join(', ')}
                </span>{' '}
                ({match.verificationSource})
              </p>
            </article>
          ))}
        </div>
      )}

      <p className="mt-2.5 text-[10.5px] text-[#7D8587]">
        Heuristic disclaimer: Brand similarity alone is a warning indicator, not definitive proof of
        impersonation. The verified-domain list is incomplete and never acts as a sole allowlist.
      </p>
    </section>
  );
}
