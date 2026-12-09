import { Landmark, ShieldAlert } from 'lucide-react';
import type { DetectionFinding, ExtractedIocs } from '@/core/detection/types';

export function FinancialRiskPanel({
  findings,
  iocs,
}: {
  findings: DetectionFinding[];
  iocs?: ExtractedIocs;
}) {
  const financialFindings = findings.filter(
    (f) =>
      f.signalGroup === 'financial-demand' ||
      f.signalGroup === 'financial-handle-coercion' ||
      f.signalGroup === 'crypto-scam-indicator' ||
      f.signalGroup === 'payment-redirection',
  );

  const hasHandles = Boolean(
    (iocs?.upiIds.length ?? 0) > 0 ||
      (iocs?.bankAccounts.length ?? 0) > 0 ||
      (iocs?.ifscCodes.length ?? 0) > 0 ||
      (iocs?.cryptoAddresses.length ?? 0) > 0,
  );

  return (
    <section aria-label="Financial Coercion Inspection" className="cs-card p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Landmark className="h-4 w-4 text-[#F97316]" aria-hidden="true" />
          <h2 className="cs-card-title">Financial Coercion &amp; Escrow Demands</h2>
        </div>
        <span className="cs-mono-meta text-[10px] text-[#9A9E9F]">
          {financialFindings.length} indicator{financialFindings.length === 1 ? '' : 's'}
        </span>
      </div>

      {financialFindings.length === 0 && !hasHandles ? (
        <p className="text-[12px] text-[#8A9496]">
          No direct escrow transfer, safe-custody deposit, UPI handle, or crypto wallet demands were
          detected. Never transfer funds if someone asks later.
        </p>
      ) : (
        <div className="space-y-2.5">
          {financialFindings.map((f) => (
            <div
              key={f.id}
              className="rounded-lg border border-[#3F2A14] bg-[#160F08] p-2.5 text-[11.5px]"
            >
              <div className="flex items-center gap-1.5 font-medium text-[#FBBF24]">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{f.title}</span>
              </div>
              <p className="mt-1 text-[#D8E0E0]">{f.description}</p>
            </div>
          ))}

          {hasHandles && iocs && (
            <div className="flex flex-wrap gap-1.5 pt-1 text-[10.5px]">
              {iocs.upiIds.map((u) => (
                <span
                  key={u}
                  className="cs-mono-meta rounded border border-[#3F2A14] bg-[#1F150A] px-2 py-0.5 text-[#FBBF24]"
                >
                  UPI: {u}
                </span>
              ))}
              {iocs.bankAccounts.map((b) => (
                <span
                  key={b}
                  className="cs-mono-meta rounded border border-[#3F2A14] bg-[#1F150A] px-2 py-0.5 text-[#FBBF24]"
                >
                  A/C: {b}
                </span>
              ))}
              {iocs.ifscCodes.map((ifsc) => (
                <span
                  key={ifsc}
                  className="cs-mono-meta rounded border border-[#3F2A14] bg-[#1F150A] px-2 py-0.5 text-[#FBBF24]"
                >
                  IFSC: {ifsc}
                </span>
              ))}
              {iocs.cryptoAddresses.map((c) => (
                <span
                  key={c.address}
                  className="cs-mono-meta rounded border border-[#3D1C22] bg-[#1F0E12] px-2 py-0.5 text-[#FDA4AF]"
                >
                  {c.currency}: {c.address.slice(0, 14)}…
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
