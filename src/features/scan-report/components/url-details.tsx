import { Link2Off, ShieldAlert } from 'lucide-react';
import type { AnalyzedUrlDetails } from '@/core/detection/types';

export function UrlDetails({ urls }: { urls: AnalyzedUrlDetails[] }) {
  if (urls.length === 0) return null;

  return (
    <section aria-label="Extracted URL Structural Inspection" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link2Off className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Extracted URL Structural Inspection (Defanged)</h2>
        </div>
        <span className="text-[10.5px] text-[#7D8587]">
          Links are non-clickable and never fetched
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {urls.map((url) => (
          <article
            key={url.id}
            className="rounded-[8px] border border-[#182628] bg-[#081012] p-3 text-[11.5px]"
          >
            <p className="cs-mono-meta mb-2 break-all rounded border border-[#193033] bg-[#050B0D] px-2.5 py-1.5 text-[11px] text-[#37E5DB]">
              {url.rawDefanged}
            </p>

            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
              <div>
                <dt className="text-[#8A9496]">Protocol</dt>
                <dd className="cs-mono-meta text-[#E6EBEB]">{url.protocol}</dd>
              </div>
              <div>
                <dt className="text-[#8A9496]">Registrable Domain</dt>
                <dd className="cs-mono-meta truncate text-[#E6EBEB]">
                  {url.registrableDomain ?? 'N/A'}
                </dd>
              </div>
              <div>
                <dt className="text-[#8A9496]">Hostname</dt>
                <dd className="cs-mono-meta truncate text-[#E6EBEB]">{url.hostname}</dd>
              </div>
              <div>
                <dt className="text-[#8A9496]">Subdomain</dt>
                <dd className="cs-mono-meta truncate text-[#E6EBEB]">
                  {url.subdomain ?? '(none)'}
                </dd>
              </div>
              <div>
                <dt className="text-[#8A9496]">Port</dt>
                <dd className="cs-mono-meta text-[#E6EBEB]">{url.port ?? 'default'}</dd>
              </div>
              <div>
                <dt className="text-[#8A9496]">Path</dt>
                <dd className="cs-mono-meta truncate text-[#E6EBEB]">{url.path}</dd>
              </div>
            </dl>

            {url.redactedQueryParams.length > 0 && (
              <div className="mt-2.5 border-t border-[#152224] pt-2">
                <p className="mb-1 text-[10px] uppercase tracking-wider text-[#8A9496]">
                  Query Parameters (Sensitive Values Redacted)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {url.redactedQueryParams.map((q, idx) => (
                    <span
                      key={`${q.key}-${idx}`}
                      className="cs-mono-meta rounded border border-[#1B2B2D] bg-[#0B1416] px-1.5 py-0.5 text-[10px] text-[#B8C0C1]"
                    >
                      {q.key}={q.redacted ? '[REDACTED]' : q.value}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {url.warnings.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#152224] pt-2">
                {url.warnings.map((w) => (
                  <span
                    key={w}
                    className="inline-flex items-center gap-1 rounded border border-[#3F3412] bg-[#211B0C] px-2 py-0.5 text-[10px] text-[#FDE047]"
                  >
                    <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{w}</span>
                  </span>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>

      <p className="mt-3 text-[11px] text-[#7D8587]">
        Structural analysis note: HTTPS does not prove legitimacy, shortened URLs alone do not
        establish malicious intent, and brand words in domains are evaluated locally without
        automatic external lookups. Use the URL Security Scanner for interactive anatomy and
        consented reputation checks.
      </p>
    </section>
  );
}
