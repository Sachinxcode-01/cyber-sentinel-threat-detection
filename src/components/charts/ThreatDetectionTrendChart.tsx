'use client';

import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TrendBarPoint } from '@/types/dashboard';

interface ThreatDetectionTrendChartProps {
  totalLabel: string;
  unitLabel: string;
  bars: TrendBarPoint[];
}

export function ThreatDetectionTrendChart({
  totalLabel,
  unitLabel,
  bars,
}: ThreatDetectionTrendChartProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline gap-2">
        <span className="cs-mono-meta text-[17px] font-medium tracking-tight text-[#FBFBFB]">
          {totalLabel}
        </span>
        <span className="text-[11px] text-[#7D8587]">{unitLabel}</span>
      </div>

      <div className="h-[104px] w-full">
        <ResponsiveContainer width="100%" height="100%" minWidth={180} minHeight={96}>
          <BarChart data={bars} margin={{ top: 6, right: 2, left: -24, bottom: 0 }} barCategoryGap={3}>
            <XAxis
              dataKey="time"
              tickLine={false}
              axisLine={{ stroke: '#182426' }}
              tick={{ fill: '#646C6E', fontSize: 9 }}
              interval={4}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#646C6E', fontSize: 9 }}
              tickFormatter={(v: number) => (v === 0 ? '0' : v >= 600 ? '1M' : '500K')}
              ticks={[0, 400, 800]}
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
    </div>
  );
}
