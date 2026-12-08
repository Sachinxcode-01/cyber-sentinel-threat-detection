import { Building2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { RiskBadge } from '@/components/risk/risk-badge';
import type { CommunicationAssessment, ExtractedIocs } from '@/core/detection/types';

export function ImpersonationPanel({
  assessment,
  iocs,
}: {
  assessment?: CommunicationAssessment;
  iocs?: ExtractedIocs;
}) {
  const sender = assessment?.senderAssessment;
  const agencies = iocs?.claimedAgencies ?? [];
  const mismatches = sender?.mismatches ?? [];
  const brandFindings = (assessment?.findings ?? []).filter(
    (f) =>
      f.signalGroup === 'brand-impersonation' ||
      f.signalGroup === 'sender-impersonation' ||
      f.signalGroup === 'authority-impersonation' ||
      f.signalGroup === 'support-impersonation',
  );

  return (
    <section aria-label="Brand and Authority Impersonation Analysis" className="cs-card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Brand &amp; Authority Impersonation</h2>
        </div>
        {sender?.isOfficialVerifiedSenderDomain && (
          <span className="inline-flex items-center gap-1 rounded border border-[#193B3D] bg-[#0D1E20] px-2 py-0.5 text-[10px] text-[#37E5DB]">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            <span>Official Sender Domain ({sender.verifiedOrganizationName})</span>
          </span>
        )}
      </div>

      {mismatches.length === 0 && agencies.length === 0 && brandFindings.length === 0 ? (
        <p className="rounded-lg border border-[#182628] bg-[#081012] p-3 text-[12px] text-[#9A9E9F]">
          No brand, support-desk, or government authority impersonation indicators were detected in
          this submission.
        </p>
      ) : (
        <div className="space-y-2.5">
          {agencies.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#8A9496]">Referenced Agencies:</span>
              {agencies.map((ag) => (
                <span
                  key={ag}
                  className="rounded border border-[#4A1C20] bg-[#241013] px-2 py-0.5 text-[10.5px] font-medium text-[#FDA4AF]"
                >
                  {ag}
                </span>
              ))}
            </div>
          )}

          {mismatches.map((m, idx) => (
            <div
              key={`${m.kind}-${idx}`}
              className="rounded-lg border border-[#182628] bg-[#081012] p-3 text-[11.5px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-[#FBFBFB]">{m.title}</span>
                <RiskBadge level={m.severity} />
              </div>
              <p className="mt-1 text-[#B8C0C1]">{m.explanation}</p>
              <p className="mt-1 text-[10.5px] text-[#7D8587]">{m.contextualNote}</p>
            </div>
          ))}

          {brandFindings.map((f) => (
            <div
              key={f.id}
              className="flex items-start gap-2 rounded-lg border border-[#182628] bg-[#081012] p-3 text-[11.5px]"
            >
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F59E0B]" aria-hidden="true" />
              <div>
                <p className="font-medium text-[#E6EBEB]">{f.title}</p>
                <p className="mt-0.5 text-[#9A9E9F]">{f.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
