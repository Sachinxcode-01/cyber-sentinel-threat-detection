import { Bug, Globe, Radar, ShieldCheck } from 'lucide-react';
import { DashboardCardHeader } from '@/components/dashboard/DashboardCardHeader';
import { StatusBadge } from '@/components/ui/status-badge';
import type { DetectionEngineSummary } from '@/types/dashboard';
import { cn } from '@/lib/utils';

interface DetectionEnginePanelProps {
  data: DetectionEngineSummary;
  isIllustrative: boolean;
}

const COVERAGE_ICONS = [Bug, Radar, ShieldCheck, Globe];

export function DetectionEnginePanel({ data, isIllustrative }: DetectionEnginePanelProps) {
  const tiles = [
    {
      label: 'High Risk',
      badge: data.highRisk.status,
      tone: isIllustrative ? ('critical' as const) : ('neutral' as const),
      value: data.highRisk.count,
    },
    {
      label: 'Medium',
      badge: data.medium.status,
      tone: isIllustrative ? ('primary' as const) : ('neutral' as const),
      value: data.medium.count,
    },
    {
      label: 'Low',
      badge: data.low.status,
      tone: isIllustrative ? ('primary' as const) : ('neutral' as const),
      value: data.low.count,
    },
    {
      label: 'Resolved',
      badge: data.resolved.status,
      tone: isIllustrative ? ('primary' as const) : ('neutral' as const),
      value: data.resolved.count,
    },
  ];

  return (
    <section aria-label="Scam Detection Engine" className="cs-card flex flex-col gap-3 p-3.5">
      <DashboardCardHeader
        title="Scam Detection Engine"
        href="/intelligence"
        hrefLabel="Open Threat Intelligence"
        badgeText={isIllustrative ? 'Sample' : undefined}
      />

      {/* 2x2 Threat Classification Tiles */}
      <div className="grid grid-cols-2 gap-2">
        {tiles.map((tile) => (
          <div
            key={tile.label}
            className="flex flex-col justify-between rounded-[8px] border border-[#182325] bg-[#0D1416] px-2.5 py-2"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10.5px] text-[#8E9597]">{tile.label}</span>
              <StatusBadge tone={tile.tone} className="text-[9px]">
                {tile.badge}
              </StatusBadge>
            </div>
            <span className="cs-mono-meta mt-1.5 text-[16px] font-medium text-[#FBFBFB]">
              {tile.value}
            </span>
          </div>
        ))}
      </div>

      {/* Analysis Coverage Horizontal Bars */}
      <div className="pt-1">
        <h3 className="mb-2.5 text-[11.5px] font-medium text-[#DDE3E4]">Analysis Coverage</h3>
        <div className="space-y-2.5">
          {data.coverage.map((item, idx) => {
            const Icon = COVERAGE_ICONS[idx % COVERAGE_ICONS.length] ?? ShieldCheck;
            return (
              <div key={item.id} className="flex items-center gap-2.5">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] border border-[#1A282A] bg-[#0E1719] text-[#8A9294]">
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center justify-between gap-2 text-[10.5px]">
                    <span className="truncate text-[#C5CCCD]">{item.label}</span>
                    <span className="cs-mono-meta text-[#9A9E9F]">{item.percent}%</span>
                  </div>
                  <div className="cs-hatched-track h-[5px] w-full overflow-hidden rounded-full">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-300',
                        item.tone === 'caution' ? 'bg-[#D8A85A]' : 'bg-[#2CE0D6]',
                      )}
                      style={{ width: `${Math.max(0, Math.min(100, item.percent))}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
