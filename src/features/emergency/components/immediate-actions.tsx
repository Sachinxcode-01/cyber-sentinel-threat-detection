import { AlertTriangle, CheckCircle2, FileText, XCircle } from 'lucide-react';
import type { EmergencyDecision } from '@/core/digital-arrest/types';

export function ImmediateActions({ decision }: { decision: EmergencyDecision }) {
  return (
    <section aria-label="Situation-Specific Immediate Actions" className="space-y-3">
      <div className="cs-card border-[#2B3B3E] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="cs-mono-meta text-[10.5px] uppercase tracking-wider text-[#37E5DB]">
              Emergency Policy Decision: {decision.severity.replace('-', ' ')}
            </p>
            <h2 className="mt-0.5 text-[14px] font-semibold text-[#FBFBFB]">{decision.headline}</h2>
            <p className="mt-1 text-[12px] text-[#9A9E9F]">{decision.summary}</p>
          </div>
        </div>
      </div>

      {decision.actionPlans.map((plan) => (
        <article
          key={plan.situationId}
          className="cs-card border-[#3A2224] p-4"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />
              <h3 className="text-[13px] font-semibold text-[#FBFBFB]">{plan.title}</h3>
            </div>
            <span className="cs-mono-meta rounded border border-[#5B1D24] bg-[#260B0E] px-2 py-0.5 text-[10px] uppercase text-[#FCA5A5]">
              {plan.urgencyLevel === 'critical-emergency' ? 'Immediate Action' : 'Urgent Containment'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <div className="rounded-lg border border-[#182628] bg-[#081012] p-3">
              <div className="mb-2 flex items-center gap-1.5 text-[11.5px] font-medium text-[#37E5DB]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Do This Right Now</span>
              </div>
              <ol className="list-decimal space-y-1.5 pl-4 text-[11.5px] leading-relaxed text-[#D8E0E0]">
                {plan.immediateSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="rounded-lg border border-[#2C181A] bg-[#120A0B] p-3">
              <div className="mb-2 flex items-center gap-1.5 text-[11.5px] font-medium text-[#FCA5A5]">
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Do Not Do</span>
              </div>
              <ul className="list-disc space-y-1.5 pl-4 text-[11.5px] leading-relaxed text-[#D8C5C6]">
                {plan.doNotDo.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-[#182628] bg-[#081012] p-3">
              <div className="mb-2 flex items-center gap-1.5 text-[11.5px] font-medium text-[#FBBF24]">
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Preserve This Evidence</span>
              </div>
              <ul className="list-disc space-y-1.5 pl-4 text-[11.5px] leading-relaxed text-[#C5CDCE]">
                {plan.evidenceToPreserve.map((ev) => (
                  <li key={ev}>{ev}</li>
                ))}
              </ul>
            </div>
          </div>

          <p className="mt-2.5 text-[11.5px] text-[#9A9E9F]">{plan.officialNote}</p>
        </article>
      ))}
    </section>
  );
}
