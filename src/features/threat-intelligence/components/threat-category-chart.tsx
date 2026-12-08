'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export interface ThreatCategoryDatum {
  category: string;
  count: number;
}

export function ThreatCategoryChart({ data }: { data: ThreatCategoryDatum[] }) {
  return (
    <section aria-label="Session Threat Category Analytics" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="cs-card-title">Session Threat Category Distribution</h2>
        <span className="text-[10.5px] text-[#7D8587]">
          Genuine session detections only (zero fabricated telemetry)
        </span>
      </div>

      {data.length === 0 ? (
        <div className="flex h-48 items-center justify-center rounded-lg border border-[#182628] bg-[#081012] p-4 text-center text-[12px] text-[#7D8587]">
          No URL or threat intelligence detections recorded in this session yet. Run a scan in the
          URL Security Scanner to populate genuine category analytics.
        </div>
      ) : (
        <div
          className="h-52 w-full"
          role="img"
          aria-label={`Session threat categories: ${data.map((d) => `${d.category} ${d.count}`).join(', ')}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
              <CartesianGrid stroke="#152224" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="category"
                tick={{ fill: '#9A9E9F', fontSize: 10 }}
                axisLine={{ stroke: '#1C292B' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#7D8587', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(25, 192, 186, 0.08)' }}
                contentStyle={{
                  backgroundColor: '#0B1214',
                  borderColor: '#1C292B',
                  borderRadius: '8px',
                  fontSize: '11px',
                  color: '#FBFBFB',
                }}
              />
              <Bar dataKey="count" fill="#19C0BA" radius={[4, 4, 0, 0]} maxBarSize={38} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
