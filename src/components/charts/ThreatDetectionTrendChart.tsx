'use client';

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TrendBarPoint } from '@/types/dashboard';

interface ThreatDetectionTrendChartProps {
  totalLabel: string;
  unitLabel: string;
  bars: TrendBarPoint[];
  isIllustrative?: boolean;
}

export function ThreatDetectionTrendChart({
  totalLabel,
  unitLabel,
  bars,
  isIllustrative = false,
}: ThreatDetectionTrendChartProps) {
  const maxVal = Math.max(...bars.map((b) => b.events), 0);
  const sampleTop = Math.max(800, Math.ceil(maxVal * 1.15));
  const sampleMid = Math.round(sampleTop / 2);
  const liveTop = Math.max(2, Math.ceil(maxVal * 1.25));
  const liveMid = Math.max(1, Math.round(liveTop / 2));
  const yTicks = isIllustrative ? [0, sampleMid, sampleTop] : [0, liveMid, liveTop];
  const yFormatter = isIllustrative
    ? (v: number) =>
        v === 0 ? '0' : v >= 1000 ? `${(v / 1000).toFixed(1)}K` : v >= 600 ? '1M' : '500K'
    : (v: number) => String(v);
  const isEmpty = !isIllustrative && maxVal === 0;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="cs-mono-meta text-[17px] font-medium tracking-tight text-[#FBFBFB]">
            {totalLabel}
          </span>
          <span className="text-[11px] text-[#7D8587]">{unitLabel}</span>
        </div>
        {isEmpty && (
          <span className="text-[10px] text-[#7D8587]">Awaiting session scans</span>
        )}
      </div>

      {isEmpty ? (
        <div
          role="img"
          aria-label="Threat detection trend empty state"
          className="flex h-26 items-center justify-center rounded-lg border border-dashed border-[#182729] bg-[#070E10]/70 px-3 text-center text-[11px] text-[#7D8587]"
        >
          No scans recorded in this window (zero scans is not proof of safety).
        </div>
      ) : (
        <div className="h-26 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={180} minHeight={96}>
            <BarChart
              data={bars}
              margin={{ top: 6, right: 2, left: -24, bottom: 0 }}
              barCategoryGap={3}
            >
              <XAxis
                dataKey="time"
                tickLine={false}
                axisLine={{ stroke: '#182426' }}
                tick={{ fill: '#8A9496', fontSize: 9 }}
                interval={4}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fill: '#8A9496', fontSize: 9 }}
                domain={isIllustrative ? [0, sampleTop] : [0, liveTop]}
                tickFormatter={yFormatter}
                ticks={yTicks}
              />
              <Tooltip
                cursor={{ fill: 'rgba(25, 192, 186, 0.08)' }}
                contentStyle={{
                  backgroundColor: '#0B1113',
                  border: '1px solid #1C292B',
                  borderRadius: '6px',
                  fontSize: '11px',
                  color: '#FBFBFB',
                  padding: '6px 8px',
                }}
                labelStyle={{ color: '#9A9E9F', marginBottom: 2 }}
              />
              <Bar dataKey="events" radius={[2, 2, 0, 0]} maxBarSize={5} isAnimationActive={false}>
                {bars.map((entry, idx) => (
                  <Cell
                    key={entry.time || idx}
                    fill={entry.events === 0 ? '#162224' : entry.peak ? '#29E2D8' : '#184A4D'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
