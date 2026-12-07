import { Languages, ShieldAlert } from 'lucide-react';
import type { FullUrlAnalysisResult } from '@/core/url/types';

export function UnicodeAnalysis({ analysis }: { analysis: FullUrlAnalysisResult }) {
  const { unicodeInfo, parsed } = analysis;

  return (
    <section aria-label="Unicode and Homograph Analysis" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Languages className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Unicode &amp; Homograph Inspection</h2>
        </div>
        <span className="cs-mono-meta text-[10px] text-[#7D8587]">
          Scripts: {unicodeInfo.scriptsDetected.join(', ') || 'None'}
        </span>
      </div>

      <dl className="grid grid-cols-1 gap-2 text-[11.5px] sm:grid-cols-2">
        <div className="rounded-[7px] border border-[#182628] bg-[#081012] p-2.5">
          <dt className="text-[10.5px] text-[#6E7678]">ASCII / Punycode Hostname</dt>
          <dd className="cs-mono-meta mt-0.5 break-all text-[#E6EBEB]">
            {unicodeInfo.asciiHostname || parsed.asciiHostname}
          </dd>
        </div>
        <div className="rounded-[7px] border border-[#182628] bg-[#081012] p-2.5">
          <dt className="text-[10.5px] text-[#6E7678]">Decoded Unicode Hostname</dt>
          <dd className="cs-mono-meta mt-0.5 break-all text-[#37E5DB]">
            {unicodeInfo.unicodeHostname || parsed.unicodeHostname}
          </dd>
        </div>
      </dl>

      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10.5px]">
        <span className="cs-mono-meta rounded border border-[#1B2B2D] bg-[#0B1416] px-2 py-0.5 text-[#B8C0C1]">
          Punycode: {unicodeInfo.isPunycode ? 'Yes' : 'No'}
        </span>
        <span className="cs-mono-meta rounded border border-[#1B2B2D] bg-[#0B1416] px-2 py-0.5 text-[#B8C0C1]">
          Mixed-Script Labels: {unicodeInfo.hasMixedScriptLabels ? 'Detected' : 'None'}
        </span>
        <span className="cs-mono-meta rounded border border-[#1B2B2D] bg-[#0B1416] px-2 py-0.5 text-[#B8C0C1]">
          Invisible / Bidi Controls:{' '}
          {unicodeInfo.hasInvisibleChars || unicodeInfo.hasBidiChars ? 'Detected' : 'None'}
        </span>
      </div>

      {unicodeInfo.confusableMatches.length > 0 && (
        <div className="mt-2.5 space-y-1.5 rounded-[8px] border border-[#4A1C20] bg-[#1E0E10] p-2.5 text-[11px]">
          <p className="flex items-center gap-1.5 font-medium text-[#FCA5A5]">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Visually Confusable Characters Detected (UTS #39 Defensive Check)</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {unicodeInfo.confusableMatches.map((m, idx) => (
              <span
                key={`${m.codePoint}-${idx}`}
                className="cs-mono-meta rounded border border-[#5E2326] bg-[#2B1215] px-2 py-0.5 text-[10.5px] text-[#FCA5A5]"
              >
                &ldquo;{m.character}&rdquo; ({m.codePoint}, {m.script}) resembles &lsquo;
                {m.lookalikeAscii}&rsquo;
              </span>
            ))}
          </div>
        </div>
      )}

      {unicodeInfo.explanation && (
        <p className="mt-2.5 text-[11px] leading-relaxed text-[#C5CDCE]">
          {unicodeInfo.explanation}
        </p>
      )}

      <p className="mt-2 text-[10.5px] text-[#7D8587]">
        Internationalized domain names (IDNs) are legitimately used worldwide in multilingual
        scripts; non-ASCII characters alone do not indicate malicious intent.
      </p>
    </section>
  );
}
