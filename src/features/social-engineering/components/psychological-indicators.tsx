import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { ManipulationIndicator } from '@/core/detection/types';

export function PsychologicalIndicators({
  indicators,
}: {
  indicators: ManipulationIndicator[];
}) {
  const active = indicators.filter((i) => i.score > 0);

  return (
    <section aria-label="Observed Communication Tactics Summary" className="cs-card p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="cs-card-title">Observed Communication Pressure Tactics</h2>
        <span className="text-[10.5px] text-[#7D8587]">Evidence-backed indicators</span>
      </div>

      {active.length === 0 ? (
        <div className="flex items-start gap-2 rounded-lg border border-[#182628] bg-[#081012] p-3 text-[11.5px] text-[#9A9E9F]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
          <span>
            No pressure or manipulation tactics detected. Always confirm unexpected requests
            independently.
          </span>
        </div>
      ) : (
        <ul className="space-y-2 text-[11.5px]">
          {active.slice(0, 5).map((item) => (
            <li
              key={item.dimension}
              className="flex items-start gap-2 rounded-lg border border-[#182628] bg-[#081012] p-2.5"
            >
              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F59E0B]"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-[#E6EBEB]">
                  {item.label}{' '}
                  <span className="cs-mono-meta text-[10.5px] text-[#37E5DB]">
                    ({item.score}/100)
                  </span>
                </p>
                <p className="mt-0.5 text-[#9A9E9F]">{item.description}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
