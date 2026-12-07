import type { ContextualModifier, ScoreContribution } from '@/core/detection/types';

interface RiskBreakdownProps {
  contributions: ScoreContribution[];
  modifiers: ContextualModifier[];
  totalScore: number;
}

export function RiskBreakdown({ contributions, modifiers, totalScore }: RiskBreakdownProps) {
  if (contributions.length === 0 && modifiers.length === 0) {
    return (
      <div className="rounded-[8px] border border-[#182628] bg-[#091214] p-3.5 text-[12px] text-[#9A9E9F]">
        No weighted risk signals were triggered. Score remains <span className="cs-mono-meta text-[#37E5DB]">0 / 100</span>.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2.5">
        {contributions.map((item) => {
          const widthPct = Math.max(6, Math.min(100, Math.round((item.appliedWeight / 30) * 100)));
          return (
            <div
              key={item.signalGroup}
              className="rounded-[8px] border border-[#182628] bg-[#091214] px-3 py-2.5"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2 text-[11.5px]">
                <span className="font-medium text-[#E6EBEB]">{item.label}</span>
                <div className="flex items-center gap-1.5">
                  {item.capped && (
                    <span className="rounded border border-[#1D3538] bg-[#0E1E20] px-1.5 py-0.5 text-[9.5px] text-[#8E9698]">
                      capped from +{item.rawWeight}
                    </span>
                  )}
                  <span className="cs-mono-meta font-medium text-[#37E5DB]">
                    +{item.appliedWeight} pts
                  </span>
                </div>
              </div>
              <div className="cs-hatched-track h-[5px] w-full overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full bg-[#19C0BA]"
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {modifiers.length > 0 && (
        <div className="space-y-2 border-t border-[#162325] pt-2.5">
          <p className="text-[10.5px] font-medium uppercase tracking-wider text-[#7D8587]">
            Contextual Combination Modifiers
          </p>
          {modifiers.map((mod) => (
            <div
              key={mod.id}
              className="rounded-[8px] border border-[#2C2414] bg-[#16120B] px-3 py-2 text-[11.5px]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-[#F59E0B]">{mod.label}</span>
                <span className="cs-mono-meta font-medium text-[#F59E0B]">
                  +{mod.bonusWeight} pts
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#9A9E9F]">{mod.reason}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-[#162325] pt-2 text-[11.5px]">
        <span className="text-[#9A9E9F]">Bounded Deterministic Total (0–100)</span>
        <span className="cs-mono-meta font-medium text-[#FBFBFB]">{totalScore} / 100</span>
      </div>
    </div>
  );
}
