import { AlertTriangle, HelpCircle, ShieldCheck, ShieldX } from 'lucide-react';
import { StatusBadge } from '@/components/ui/status-badge';
import type { AuthMechanismStatus, EmailAuthenticationAssessment } from '@/core/email/types';

function badgeToneForStatus(
  status: AuthMechanismStatus,
): 'primary' | 'critical' | 'high' | 'caution' | 'neutral' {
  if (status === 'reported-pass') return 'primary';
  if (status === 'reported-fail' || status === 'permerror') return 'critical';
  if (status === 'softfail' || status === 'temperror') return 'caution';
  return 'neutral';
}

function formatStatusLabel(status: AuthMechanismStatus): string {
  switch (status) {
    case 'reported-pass':
      return 'Reported pass';
    case 'reported-fail':
      return 'Reported fail';
    case 'softfail':
      return 'Softfail';
    case 'neutral':
      return 'Neutral';
    case 'none':
      return 'None';
    case 'temperror':
      return 'Temporary error';
    case 'permerror':
      return 'Permanent error';
    case 'unavailable':
      return 'Unavailable';
    default:
      return 'Unknown';
  }
}

export function AuthenticationPanel({
  auth,
}: {
  auth: EmailAuthenticationAssessment;
}) {
  const mechanisms = [auth.spf, auth.dkim, auth.dmarc];

  return (
    <section aria-label="Reported Email Authentication Results" className="cs-card p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">{auth.provenanceLabel}</h2>
        </div>
        <StatusBadge tone={auth.hasAuthenticationResultsHeader ? 'primary' : 'neutral'}>
          {auth.hasAuthenticationResultsHeader ? 'Parsed from Header' : 'Headers Unavailable'}
        </StatusBadge>
      </div>

      <p className="mb-3 rounded-lg border border-[#1B2D30] bg-[#081012] p-2.5 text-[11px] leading-relaxed text-[#9A9E9F]">
        {auth.disclaimer}
      </p>

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
        {mechanisms.map((m) => (
          <div
            key={m.mechanism}
            className="rounded-lg border border-[#182628] bg-[#081012] p-3 text-[11.5px]"
          >
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="cs-mono-meta font-medium text-[#FBFBFB]">{m.mechanism}</span>
              <StatusBadge tone={badgeToneForStatus(m.status)}>
                {formatStatusLabel(m.status)}
              </StatusBadge>
            </div>
            {m.domain && (
              <p className="cs-mono-meta mb-1 truncate text-[10.5px] text-[#37E5DB]">
                Scope: {m.domain}
              </p>
            )}
            <p className="text-[11px] leading-snug text-[#9A9E9F]">{m.explanation}</p>
          </div>
        ))}
      </div>

      {auth.anomalies.length > 0 && (
        <div className="mt-3 rounded-lg border border-[#3F3412] bg-[#1F1A0B]/70 p-2.5 text-[11px] text-[#FDE047]">
          <ul className="space-y-1">
            {auth.anomalies.map((a) => (
              <li key={a} className="flex items-start gap-1.5">
                {a.includes('fail') ? (
                  <ShieldX className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{a}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!auth.hasAuthenticationResultsHeader && (
        <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#7D8587]">
          <HelpCircle className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
          <span>
            Unavailable authentication headers do not increase risk score and do not imply the
            message is unsafe or safe.
          </span>
        </p>
      )}
    </section>
  );
}
