'use client';

import { RiskBreakdown } from '@/components/risk/risk-breakdown';
import { RiskGauge } from '@/components/risk/risk-gauge';
import { RiskRadar } from '@/components/risk/risk-radar';
import type { ScanResult } from '@/core/detection/types';
import { getRiskLevelMeta } from '@/core/scoring/risk-levels';

export function ThreatSummary({ result }: { result: ScanResult }) {
  const meta = getRiskLevelMeta(result.riskLevel);
  const vectors = result.vectorScores
    ? [
        { label: 'Phishing', score: result.vectorScores.phishing },
        { label: 'URL Deception', score: result.vectorScores.urlDeception },
        { label: 'Authority Coercion', score: result.vectorScores.authorityCoercion },
        { label: 'Malicious App', score: result.vectorScores.maliciousApp },
        { label: 'Social Engineering', score: result.vectorScores.socialEngineering },
      ]
    : null;
  const iocs = result.extractedIocs;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <section
          aria-label="Risk Gauge and Summary"
          className="cs-card flex flex-col justify-between p-4 lg:col-span-4"
        >
          <h2 className="cs-card-title mb-2">Threat Risk Assessment</h2>
          <RiskGauge score={result.riskScore} riskLevel={result.riskLevel} scanId={result.scanId} />
          <p className="mt-3 rounded-lg border border-[#182628] bg-[#081012] p-2.5 text-[11.5px] leading-relaxed text-[#B8C0C1]">
            {meta.summary}
          </p>
        </section>

        <section
          aria-label="6-Axis Threat Signal Radar"
          className="cs-card flex flex-col justify-between p-4 lg:col-span-4"
        >
          <h2 className="cs-card-title mb-1">Signal Profile Radar</h2>
          <RiskRadar scan={result} />
        </section>

        <section
          aria-label="Explainable Score Breakdown"
          className="cs-card flex flex-col justify-between p-4 lg:col-span-4"
        >
          <h2 className="cs-card-title mb-2.5">Explainable Score Contributions</h2>
          <RiskBreakdown
            contributions={result.scoreContributions}
            modifiers={result.contextualModifiers}
            totalScore={result.riskScore}
          />
        </section>
      </div>

      {(vectors || (result.explanations && result.explanations.length > 0) || iocs) && (
        <section
          aria-label="Vector Confidence and Extracted IoCs"
          className="cs-card grid grid-cols-1 gap-4 p-4 lg:grid-cols-12"
        >
          {vectors && (
            <div className="space-y-2 lg:col-span-4">
              <h3 className="text-[12px] font-medium text-[#E6EBEB]">
                Threat Vector Confidence (0–100%)
              </h3>
              <div className="space-y-2">
                {vectors.map((v) => (
                  <div key={v.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#9A9E9F]">{v.label}</span>
                      <span className="cs-mono-meta text-[#37E5DB]">{v.score}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0F1B1D]">
                      <div
                        className="h-full rounded-full bg-[#2CE0D6] transition-all duration-300"
                        style={{ width: `${v.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2 lg:col-span-4">
            <h3 className="text-[12px] font-medium text-[#E6EBEB]">
              Why Flagged (Plain-English Summary)
            </h3>
            {result.explanations && result.explanations.length > 0 ? (
              <ul className="space-y-1.5 text-[11.5px] text-[#C5CDCE]">
                {result.explanations.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2CE0D6]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[11.5px] text-[#7D8587]">
                No threat indicators triggered in local or external checks.
              </p>
            )}
          </div>

          <div className="space-y-2 lg:col-span-4">
            <h3 className="text-[12px] font-medium text-[#E6EBEB]">
              Extracted IoCs &amp; Entities
            </h3>
            <div className="flex flex-wrap gap-1.5 text-[10.5px]">
              {iocs?.domains.map((d) => (
                <span
                  key={d.domain}
                  className="cs-mono-meta rounded border border-[#1C2F32] bg-[#0A1517] px-2 py-0.5 text-[#9AC8C9]"
                >
                  {d.domain}
                  {d.ageDays !== null ? ` (${d.ageDays}d old)` : ''}
                </span>
              ))}
              {iocs?.upiIds.map((u) => (
                <span
                  key={u}
                  className="cs-mono-meta rounded border border-[#3F2A14] bg-[#1F150A] px-2 py-0.5 text-[#FBBF24]"
                >
                  UPI: {u}
                </span>
              ))}
              {iocs?.bankAccounts.map((b) => (
                <span
                  key={b}
                  className="cs-mono-meta rounded border border-[#3F2A14] bg-[#1F150A] px-2 py-0.5 text-[#FBBF24]"
                >
                  A/C: {b}
                </span>
              ))}
              {iocs?.ifscCodes.map((ifsc) => (
                <span
                  key={ifsc}
                  className="cs-mono-meta rounded border border-[#3F2A14] bg-[#1F150A] px-2 py-0.5 text-[#FBBF24]"
                >
                  IFSC: {ifsc}
                </span>
              ))}
              {iocs?.cryptoAddresses.map((c) => (
                <span
                  key={c.address}
                  className="cs-mono-meta rounded border border-[#3D1C22] bg-[#1F0E12] px-2 py-0.5 text-[#FDA4AF]"
                >
                  {c.currency}: {c.address.slice(0, 14)}…
                </span>
              ))}
              {iocs?.claimedAgencies.map((ag) => (
                <span
                  key={ag}
                  className="rounded border border-[#3D1C22] bg-[#1F0E12] px-2 py-0.5 text-[#FDA4AF]"
                >
                  Agency: {ag}
                </span>
              ))}
              {iocs?.badgeOrCaseNumbers.map((ref) => (
                <span
                  key={ref}
                  className="cs-mono-meta rounded border border-[#1E3B3E] bg-[#0C1B1D] px-2 py-0.5 text-[#D8E0E0]"
                >
                  {ref}
                </span>
              ))}
              {iocs?.phoneNumbers.map((phone) => (
                <span
                  key={phone}
                  className="cs-mono-meta rounded border border-[#1E3B3E] bg-[#0C1B1D] px-2 py-0.5 text-[#D8E0E0]"
                >
                  Tel: {phone}
                </span>
              ))}
              {iocs?.suspiciousIps.map((ip) => (
                <span
                  key={ip}
                  className="cs-mono-meta rounded border border-[#5B1D24] bg-[#260B0E] px-2 py-0.5 text-[#FCA5A5]"
                >
                  IP: {ip}
                </span>
              ))}
              {iocs?.apkPermissions.map((p) => (
                <span
                  key={p}
                  className="cs-mono-meta rounded border border-[#1E3B3E] bg-[#0D1E20] px-2 py-0.5 text-[#37E5DB]"
                >
                  {p}
                </span>
              ))}
              {iocs?.c2Webhooks.map((w) => (
                <span
                  key={w}
                  className="cs-mono-meta max-w-full truncate rounded border border-[#5B1D24] bg-[#260B0E] px-2 py-0.5 text-[#FCA5A5]"
                >
                  C2: {w}
                </span>
              ))}
              {iocs?.sha256Hashes.map((h) => (
                <span
                  key={h}
                  className="cs-mono-meta rounded border border-[#1E3B3E] bg-[#091315] px-2 py-0.5 text-[#9AC8C9]"
                >
                  SHA256: {h.slice(0, 12)}…
                </span>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
