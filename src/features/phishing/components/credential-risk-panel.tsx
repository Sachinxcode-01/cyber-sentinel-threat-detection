import { KeyRound, ShieldCheck } from 'lucide-react';
import { StatusBadge } from '@/components/ui/status-badge';
import type { SensitiveDataIndicator, SensitiveDataIntent } from '@/core/detection/types';

const INTENT_META: Record<
  SensitiveDataIntent,
  { label: string; tone: 'critical' | 'high' | 'primary' | 'neutral' }
> = {
  'coercive-demand': { label: 'Coercive Demand', tone: 'critical' },
  'suspicious-request': { label: 'Suspicious Request', tone: 'high' },
  'protective-warning': { label: 'Protective Guidance', tone: 'primary' },
  informational: { label: 'Informational Mention', tone: 'neutral' },
};

export function CredentialRiskPanel({
  indicators,
}: {
  indicators: SensitiveDataIndicator[];
}) {
  return (
    <section aria-label="Credential Solicitation Indicators" className="cs-card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Credential &amp; Sensitive Data Context</h2>
        </div>
        <span className="cs-mono-meta text-[10.5px] text-[#7D8587]">
          {indicators.length} term{indicators.length === 1 ? '' : 's'} analyzed
        </span>
      </div>

      {indicators.length === 0 ? (
        <div className="flex items-start gap-2 rounded-lg border border-[#182628] bg-[#081012] p-3 text-[12px] text-[#9A9E9F]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
          <span>
            No requests for passwords, OTPs, ATM/UPI PINs, CVVs, or recovery codes were detected.
          </span>
        </div>
      ) : (
        <ul className="space-y-2">
          {indicators.map((item) => {
            const meta = INTENT_META[item.intent];
            return (
              <li
                key={item.id}
                className="rounded-lg border border-[#182628] bg-[#081012] p-2.5 text-[11.5px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="cs-mono-meta font-medium uppercase text-[#E6EBEB]">
                    {item.kind.replace(/-/g, ' ')}
                  </span>
                  <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                </div>
                <p className="mt-1 text-[#9A9E9F]">{item.explanation}</p>
                <p className="cs-mono-meta mt-1.5 rounded bg-[#050A0B] px-2 py-1 text-[10.5px] text-[#B8C0C1]">
                  {item.maskedSnippet}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
