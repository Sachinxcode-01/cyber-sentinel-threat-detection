'use client';

import { useState } from 'react';
import type { ActivityHistogramPoint } from '@/types/dashboard';

interface ScamActivityChartProps {
  histogram: ActivityHistogramPoint[];
  rangeStart: string;
  rangeEnd: string;
  waveMin: string;
  waveMid: string;
  waveMax: string;
  isIllustrative: boolean;
}

export function ScamActivityChart({
  histogram,
  rangeStart,
  rangeEnd,
  waveMin,
  waveMid,
  waveMax,
  isIllustrative,
}: ScamActivityChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const count = Math.max(histogram.length, 1);
  const w = 188;
  const barH = 74;
  const waveH = 68;
  const step = w / count;

  const activeStartIdx = Math.floor(count * 0.22);
  const activeEndIdx = Math.floor(count * 0.78);
  const startX = activeStartIdx * step;
  const endX = activeEndIdx * step;

  // Build smooth SVG area path for lower wave chart
  const wavePoints = histogram.map((pt, i) => {
    const x = i * step + step * 0.5;
    const norm = Math.max(0, Math.min(100, pt.wave)) / 100;
    const y = waveH - 6 - norm * (waveH - 14);
    return { x, y, value: pt.wave };
  });

  const wavePath = wavePoints.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    const prev = wavePoints[idx - 1];
    if (!prev) return acc;
    const cx = ((prev.x + pt.x) / 2).toFixed(1);
    return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }, '');

  const areaPath =
    wavePoints.length > 0
      ? `${wavePath} L ${wavePoints[wavePoints.length - 1]?.x.toFixed(1)} ${waveH - 4} L ${wavePoints[0]?.x.toFixed(1)} ${waveH - 4} Z`
      : '';

  const hoveredPoint = hoveredIdx !== null ? histogram[hoveredIdx] : null;
  const isEmpty = !isIllustrative && histogram.every((pt) => pt.value === 0 && pt.wave === 0);

  if (isEmpty) {
    return (
      <div
        role="img"
        aria-label="Scam detection activity empty state"
        className="flex h-44 flex-col items-center justify-center rounded-lg border border-dashed border-[#19282B] bg-[#070E10]/70 px-3 text-center"
      >
        <p className="text-[11.5px] font-medium text-[#C5CDCE]">No session activity yet</p>
        <p className="mt-1 text-[10.5px] leading-relaxed text-[#7D8587]">
          Run a scan below to populate real-time activity histograms, or preview Sample Data.
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col gap-3">
      {hoveredPoint && (
        <div className="pointer-events-none absolute -top-1 right-0 z-10 rounded-[5px] border border-[#1E3B3E] bg-[#0B1416] px-2 py-0.5 text-[10px] text-[#E6EBEB]">
          Slot {hoveredPoint.slot}: <span className="text-[#19C0BA]">{hoveredPoint.value}</span>
          {isIllustrative ? ' (sample)' : ''}
        </div>
      )}

      {/* Upper dense vertical bar histogram */}
      <div>
        <svg
          viewBox={`0 0 ${w} ${barH + 14}`}
          className="h-22 w-full overflow-visible"
          role="img"
          aria-label="Scam detection activity histogram"
        >
          {histogram.map((pt, idx) => {
            const x = idx * step + 1;
            const norm = Math.max(0, Math.min(100, pt.value)) / 100;
            const h = Math.max(3, norm * (barH - 12));
            const y = barH - h;
            const inWindow = idx >= activeStartIdx && idx <= activeEndIdx;
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={pt.slot}
                tabIndex={0}
                role="img"
                aria-label={`Slot ${pt.slot}: ${pt.value}${isIllustrative ? ' (sample)' : ''}`}
                className="cursor-pointer focus:outline-none"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
              >
                <rect
                  x={x}
                  y={y}
                  width={Math.max(1.8, step - 3)}
                  height={h}
                  rx={0.75}
                  fill={
                    pt.value === 0
                      ? '#152224'
                      : isHovered
                        ? '#37E5DB'
                        : inWindow
                          ? '#19C0BA'
                          : '#1E4345'
                  }
                  opacity={pt.value === 0 ? 0.4 : inWindow ? 0.92 : 0.65}
                />
              </g>
            );
          })}

          {/* Baseline */}
          <line x1={0} y1={barH} x2={w} y2={barH} stroke="#1B2B2D" strokeWidth={1} />

          {/* Dashed selection window markers */}
          <line
            x1={startX}
            y1={10}
            x2={startX}
            y2={barH}
            stroke="#5F6A6C"
            strokeWidth={0.9}
            strokeDasharray="2.5 2.5"
          />
          <polygon points={`${startX - 2.5},8 ${startX + 2.5},8 ${startX},12`} fill="#D8E0E0" />
          <text
            x={startX}
            y={barH + 11}
            textAnchor="middle"
            fill="#7D8587"
            fontSize="7.5"
            className="cs-mono-meta"
          >
            {rangeStart}
          </text>

          <line
            x1={endX}
            y1={10}
            x2={endX}
            y2={barH}
            stroke="#5F6A6C"
            strokeWidth={0.9}
            strokeDasharray="2.5 2.5"
          />
          <polygon points={`${endX - 2.5},8 ${endX + 2.5},8 ${endX},12`} fill="#D8E0E0" />
          <text
            x={endX}
            y={barH + 11}
            textAnchor="middle"
            fill="#7D8587"
            fontSize="7.5"
            className="cs-mono-meta"
          >
            {rangeEnd}
          </text>
        </svg>
      </div>

      {/* Lower smooth wave area distribution */}
      <div>
        <svg
          viewBox={`0 0 ${w} ${waveH + 14}`}
          className="h-20.5 w-full overflow-visible"
          role="img"
          aria-label="Scam detection wave distribution"
        >
          <defs>
            <linearGradient id="cs-wave-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#37E5DB" stopOpacity="0.92" />
              <stop offset="65%" stopColor="#19C0BA" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#091D20" stopOpacity="0.06" />
            </linearGradient>
          </defs>

          {areaPath && <path d={areaPath} fill="url(#cs-wave-fill)" />}
          {wavePath && (
            <path d={wavePath} fill="none" stroke="#37E5DB" strokeWidth={1.3} strokeOpacity={0.9} />
          )}

          {/* Center cursor line */}
          <line
            x1={w * 0.5}
            y1={8}
            x2={w * 0.5}
            y2={waveH - 4}
            stroke="#5F6A6C"
            strokeWidth={0.9}
            strokeDasharray="2.5 2.5"
          />
          <text
            x={w * 0.5}
            y={6}
            textAnchor="middle"
            fill="#9A9E9F"
            fontSize="7.5"
            className="cs-mono-meta"
          >
            {waveMid}
          </text>
          <polygon
            points={`${w * 0.5 - 2.5},${waveH - 1} ${w * 0.5 + 2.5},${waveH - 1} ${w * 0.5},${waveH - 5}`}
            fill="#D8E0E0"
          />

          <text x={2} y={waveH + 10} fill="#7D8587" fontSize="7.5" className="cs-mono-meta">
            {waveMin}
          </text>
          <text
            x={w - 2}
            y={waveH + 10}
            textAnchor="end"
            fill="#7D8587"
            fontSize="7.5"
            className="cs-mono-meta"
          >
            {waveMax}
          </text>
        </svg>
      </div>
    </div>
  );
}
