import { Clock } from 'lucide-react';
import type { IncidentTimelineStage, TranscriptTurn } from '@/core/digital-arrest/types';
import { cn } from '@/lib/utils';

export function IncidentTimeline({
  stages,
  turns,
}: {
  stages: IncidentTimelineStage[];
  turns: TranscriptTurn[];
}) {
  return (
    <section aria-label="Digital Arrest Escalation Timeline" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Incident Escalation Timeline</h2>
        </div>
        {turns.length > 0 && (
          <span className="cs-mono-meta text-[10.5px] text-[#8A9496]">
            {turns.length} transcript turn{turns.length === 1 ? '' : 's'} analyzed
          </span>
        )}
      </div>

      <ol className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-4">
        {stages.map((st) => {
          const active = st.status !== 'not-observed';
          return (
            <li
              key={st.id}
              className={cn(
                'rounded-lg border p-3',
                st.status === 'observed'
                  ? 'border-[#5B1D24] bg-[#1A0C0E]'
                  : st.status === 'reported'
                    ? 'border-[#3F2A14] bg-[#191208]'
                    : 'border-[#182628] bg-[#081012]',
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11.5px] font-semibold text-[#FBFBFB]">{st.stage}</span>
                <span
                  className={cn(
                    'cs-mono-meta rounded px-1.5 py-0.5 text-[9.5px] uppercase',
                    st.status === 'observed'
                      ? 'bg-[#3B1518] text-[#FCA5A5]'
                      : st.status === 'reported'
                        ? 'bg-[#2B1F0B] text-[#FDE047]'
                        : 'bg-[#0E181A] text-[#7D8587]',
                  )}
                >
                  {st.status === 'observed'
                    ? 'Detected'
                    : st.status === 'reported'
                      ? 'Reported'
                      : 'Not Seen'}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#9A9E9F]">{st.summary}</p>
              {active && st.evidenceSnippets.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {st.evidenceSnippets.map((snippet) => (
                    <span
                      key={snippet}
                      className="cs-mono-meta max-w-full truncate rounded border border-[#2C181A] bg-[#0D0708] px-1.5 py-0.5 text-[10px] text-[#FDA4AF]"
                    >
                      {snippet}
                    </span>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
