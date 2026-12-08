import { Globe2 } from 'lucide-react';
import type { FullUrlAnalysisResult } from '@/core/url/types';

export function DomainInspection({ analysis }: { analysis: FullUrlAnalysisResult }) {
  const { parsed, domainInfo, isShortener } = analysis;

  return (
    <section aria-label="Domain Inspection" className="cs-card p-4">
      <div className="mb-3 flex items-center gap-2">
        <Globe2 className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
        <h2 className="cs-card-title">Domain &amp; Host Classification</h2>
      </div>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-[11.5px]">
        <div>
          <dt className="text-[#8A9496]">Registrable Domain</dt>
          <dd className="cs-mono-meta truncate text-[#FBFBFB]">
            {domainInfo.registrableDomain ?? 'None (IP or local host)'}
          </dd>
        </div>
        <div>
          <dt className="text-[#8A9496]">Public Suffix (TLD)</dt>
          <dd className="cs-mono-meta text-[#E6EBEB]">
            {domainInfo.publicSuffix ? `.${domainInfo.publicSuffix}` : 'N/A'}
          </dd>
        </div>
        <div>
          <dt className="text-[#8A9496]">Subdomain</dt>
          <dd className="cs-mono-meta truncate text-[#E6EBEB]">
            {domainInfo.subdomain ?? '(none)'}
          </dd>
        </div>
        <div>
          <dt className="text-[#8A9496]">Subdomain Depth</dt>
          <dd className="cs-mono-meta text-[#E6EBEB]">{domainInfo.subdomainDepth}</dd>
        </div>
        <div>
          <dt className="text-[#8A9496]">IP Host Classification</dt>
          <dd className="cs-mono-meta text-[#E6EBEB]">
            {parsed.ipAddress.isIp
              ? `IPv${parsed.ipAddress.version} (${parsed.ipAddress.classification})`
              : parsed.ipAddress.isInternalOrRestricted
                ? parsed.ipAddress.classification
                : 'Domain Host'}
          </dd>
        </div>
        <div>
          <dt className="text-[#8A9496]">URL Shortener</dt>
          <dd className="cs-mono-meta text-[#E6EBEB]">
            {isShortener ? 'Known Shortener' : 'No'}
          </dd>
        </div>
      </dl>

      {parsed.ipAddress.explanation && (
        <p className="mt-2.5 rounded border border-[#3F3412] bg-[#1E180A] px-2.5 py-1.5 text-[11px] text-[#FDE047]">
          {parsed.ipAddress.explanation}
        </p>
      )}

      <p className="mt-2.5 text-[10.5px] text-[#7D8587]">
        Unfamiliar domains not present in our verified brand catalog are not treated as malicious
        by default.
      </p>
    </section>
  );
}
