import { KeyRound, ShieldAlert } from 'lucide-react';
import type { FullUrlAnalysisResult } from '@/core/url/types';

export function QueryAnalysis({ analysis }: { analysis: FullUrlAnalysisResult }) {
  const { queryInfo, eligibility } = analysis;

  return (
    <section aria-label="Query Parameters and Privacy Inspection" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Query Parameters &amp; Sensitive Data Guard</h2>
        </div>
        <span className="cs-mono-meta text-[10px] text-[#7D8587]">
          {queryInfo.totalParams} param(s)
        </span>
      </div>

      {queryInfo.redactedParams.length === 0 ? (
        <p className="rounded-[8px] border border-[#182628] bg-[#081012] p-3 text-[11.5px] text-[#9A9E9F]">
          No query parameters present in this URL.
        </p>
      ) : (
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {queryInfo.redactedParams.map((q, idx) => (
              <span
                key={`${q.key}-${idx}`}
                className="cs-mono-meta rounded border border-[#1B2B2D] bg-[#081012] px-2 py-1 text-[10.5px] text-[#D8E0E0]"
              >
                {q.key}={q.redacted ? '[REDACTED]' : q.value}
              </span>
            ))}
          </div>

          {queryInfo.hasRedirectParams && (
            <p className="flex items-start gap-1.5 rounded border border-[#3F3412] bg-[#1E180A] px-2.5 py-1.5 text-[11px] text-[#FDE047]">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Redirect-style parameter(s) detected ({queryInfo.redirectParamKeys.join(', ')}).
                Verify the destination target before opening.
              </span>
            </p>
          )}
        </div>
      )}

      {eligibility.hasSensitiveComponents && (
        <div className="mt-2.5 rounded-[8px] border border-[#3F3412] bg-[#1E180A] p-2.5 text-[11px] text-[#FDE047]">
          <p className="font-medium">Sensitive URL Protection Active</p>
          <p className="mt-0.5 text-[#E5D38A]">
            {eligibility.sensitiveReasons.join('. ')}. External reputation lookups are skipped by
            default so private tokens or identifiers are never transmitted.
          </p>
        </div>
      )}
    </section>
  );
}
