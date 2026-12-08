import { AtSign, ShieldAlert, ShieldCheck } from 'lucide-react';
import { RiskBadge } from '@/components/risk/risk-badge';
import type { SenderAssessment } from '@/core/email/types';

export function SenderIdentityPanel({ sender }: { sender: SenderAssessment }) {
  return (
    <section aria-label="Sender Identity Inspection" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AtSign className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Sender Identity Inspection</h2>
        </div>

        {sender.isOfficialVerifiedSenderDomain ? (
          <span className="inline-flex items-center gap-1 rounded border border-[#193B3D] bg-[#0D1E20] px-2 py-0.5 text-[10.5px] text-[#37E5DB]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Curated Official Domain ({sender.verifiedOrganizationName})</span>
          </span>
        ) : (
          <span className="cs-mono-meta text-[10.5px] text-[#7D8587]">
            {sender.registrableDomain ?? 'No sender domain'}
          </span>
        )}
      </div>

      <dl className="grid grid-cols-1 gap-2.5 text-[11.5px] sm:grid-cols-2">
        <div className="rounded-lg border border-[#182628] bg-[#081012] p-2.5">
          <dt className="text-[10.5px] text-[#8A9496]">Display Name</dt>
          <dd className="mt-0.5 wrap-break-word font-medium text-[#E6EBEB]">
            {sender.displayName ?? '(Not provided)'}
          </dd>
        </div>
        <div className="rounded-lg border border-[#182628] bg-[#081012] p-2.5">
          <dt className="text-[10.5px] text-[#8A9496]">Sender Address (Masked Local Part)</dt>
          <dd className="cs-mono-meta mt-0.5 break-all text-[#37E5DB]">
            {sender.maskedSenderAddress ?? '(Not provided)'}
          </dd>
        </div>
        <div className="rounded-lg border border-[#182628] bg-[#081012] p-2.5">
          <dt className="text-[10.5px] text-[#8A9496]">Registrable Sender Domain</dt>
          <dd className="cs-mono-meta mt-0.5 text-[#E6EBEB]">
            {sender.registrableDomain ?? '(Unavailable)'}
          </dd>
        </div>
        <div className="rounded-lg border border-[#182628] bg-[#081012] p-2.5">
          <dt className="text-[10.5px] text-[#8A9496]">Reply-To Destination</dt>
          <dd className="cs-mono-meta mt-0.5 break-all text-[#E6EBEB]">
            {sender.maskedReplyToAddress ?? '(Matches From or not set)'}
          </dd>
        </div>
      </dl>

      {sender.mismatches.length > 0 && (
        <div className="mt-3 space-y-2">
          {sender.mismatches.map((m, idx) => (
            <div
              key={`${m.kind}-${idx}`}
              className="rounded-lg border border-[#2C2414] bg-[#16120B] p-2.5 text-[11.5px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-medium text-[#FBFBFB]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                  <span>{m.title}</span>
                </span>
                <RiskBadge level={m.severity} />
              </div>
              <p className="mt-1 text-[#C5CDCE]">{m.explanation}</p>
              <p className="mt-1 text-[10.5px] text-[#8A9496]">{m.contextualNote}</p>
            </div>
          ))}
        </div>
      )}

      <ul className="mt-3 space-y-1 border-t border-[#162325] pt-2 text-[10.5px] text-[#7D8587]">
        {sender.limitations.map((lim) => (
          <li key={lim}>• {lim}</li>
        ))}
      </ul>
    </section>
  );
}
