'use client';

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ThreatCategory } from '@/core/detection/types';

interface ThreatDistributionChartProps {
  categoryCounts: Record<ThreatCategory, number>;
  isIllustrative: boolean;
}

const CATEGORY_LABELS: Array<{ key: ThreatCategory; label: string; color: string }> = [
  { key: 'phishing', label: 'Phishing', color: '#37E5DB' },
  { key: 'deceptive-url', label: 'Deceptive URL', color: '#19C0BA' },
  { key: 'digital-arrest', label: 'Digital Arrest', color: '#F97316' },
  { key: 'malicious-application', label: 'Malicious App', color: '#EAB308' },
  { key: 'financial-fraud', label: 'Financial Fraud', color: '#29DED5' },
  { key: 'social-engineering', label: 'Social Eng.', color: '#368075' },
];

export function ThreatDistributionChart({
  categoryCounts,
  isIllustrative,
}: ThreatDistributionChartProps) {
  const data = CATEGORY_LABELS.map((item) => ({
    name: item.label,
    count: categoryCounts[item.key] ?? 0,
    color: item.color,
  }));

  const hasAny = data.some((d) => d.count > 0);

  return (
    <div className="space-y-2">
      {!hasAny ? (
        <div className="flex h-44 items-center justify-center rounded-lg border border-[#182628] bg-[#070E10] px-4 text-center text-[12px] text-[#8A9496]">
          No live session scans completed yet. Run a scan in the interactive demo above or switch to
          Illustrative Sample Mode to inspect chart distributions.
        </div>
      ) : (
        <div
          className="h-44 w-full"
          role="img"
          aria-label={`Threat category distribution bar chart (${isIllustrative ? 'illustrative sample data' : 'live session data'})`}
        >
          <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={160}>
            <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <XAxis
                dataKey="name"
                tickLine={false}
                axisLine={{ stroke: '#182426' }}
                tick={{ fill: '#9A9E9F', fontSize: 10 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fill: '#8A9496', fontSize: 10 }}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(25, 192, 186, 0.08)' }}
                contentStyle={{
                  backgroundColor: '#0B1113',
                  border: '1px solid #1C292B',
                  borderRadius: '6px',
                  fontSize: '11px',
                  color: '#FBFBFB',
                }}
              />
              <Bar dataKey="count" radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false}>
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
