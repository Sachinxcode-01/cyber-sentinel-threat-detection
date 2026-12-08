'use client';

import { useState } from 'react';
import type { RadarDimension } from '@/types/dashboard';

interface RiskAssessmentRadarProps {
  overallScore: string;
  subtitle: string;
  dimensions: RadarDimension[];
  isIllustrative: boolean;
}

export function RiskAssessmentRadar({
  overallScore,
  subtitle,
  dimensions,
  isIllustrative,
}: RiskAssessmentRadarProps) {
  const [hoveredDim, setHoveredDim] = useState<RadarDimension | null>(null);

  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 72;
  const rings = [0.33, 0.66, 1];
  const count = dimensions.length;

  // Round SVG coordinates to 2 decimals so SSR and client trig results match during hydration
  const round = (n: number) => Math.round(n * 100) / 100;
  const angleFor = (idx: number) => (Math.PI * 2 * idx) / count - Math.PI / 2;

  const polygonPoints = dimensions
    .map((dim, idx) => {
      const r = (Math.max(0, Math.min(100, dim.score)) / 100) * maxR;
      const a = angleFor(idx);
      return `${round(cx + r * Math.cos(a))},${round(cy + r * Math.sin(a))}`;
    })
    .join(' ');

  // Perimeter tick marks echoing the reference radial gauge
  const ticks = Array.from({ length: 48 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 48;
    const inner = maxR + 6;
    const outer = i % 4 === 0 ? maxR + 12 : maxR + 9;
    return {
      x1: round(cx + inner * Math.cos(a)),
      y1: round(cy + inner * Math.sin(a)),
      x2: round(cx + outer * Math.cos(a)),
      y2: round(cy + outer * Math.sin(a)),
      major: i % 4 === 0,
    };
  });

  return (
    <div className="relative flex flex-col items-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-48 w-full max-w-61"
        role="img"
        aria-label="Latest Risk Assessment 6-axis radar"
      >
        <defs>
          <linearGradient id="cs-radar-poly" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#37E5DB" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#19C0BA" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="cs-sweep-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#19C0BA" stopOpacity="0" />
            <stop offset="100%" stopColor="#37E5DB" stopOpacity="0.22" />
          </linearGradient>
        </defs>

        {/* Outer perimeter ticks */}
        {ticks.map((t, i) => (
          <line
            key={i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.major ? '#2D585B' : '#182A2C'}
            strokeWidth={t.major ? 1.1 : 0.75}
          />
        ))}

        {/* Concentric radar rings */}
        {rings.map((ratio, idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={round(maxR * ratio)}
            fill="none"
            stroke="#1A3437"
            strokeWidth={0.9}
          />
        ))}

        {/* Restrained animated radar sweep wedge */}
        <g className="cs-radar-sweep" style={{ transformOrigin: `${cx}px ${cy}px` }}>
          <path
            d={`M ${cx} ${cy} L ${cx} ${cy - maxR} A ${maxR} ${maxR} 0 0 1 ${round(cx + maxR * 0.65)} ${round(cy - maxR * 0.76)} Z`}
            fill="url(#cs-sweep-grad)"
          />
        </g>

        {/* Axis spoke lines + labels */}
        {dimensions.map((dim, idx) => {
          const a = angleFor(idx);
          const lx = round(cx + maxR * Math.cos(a));
          const ly = round(cy + maxR * Math.sin(a));
          const tx = round(cx + (maxR + 25) * Math.cos(a));
          const ty = round(cy + (maxR + 22) * Math.sin(a) + 3);

          const anchor =
            Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';

          return (
            <g key={dim.key}>
              <line
                x1={cx}
                y1={cy}
                x2={lx}
                y2={ly}
                stroke="#182C2E"
                strokeWidth={0.85}
              />
              <text
                x={tx}
                y={ty}
                textAnchor={anchor}
                fill={hoveredDim?.key === dim.key ? '#37E5DB' : '#858E90'}
                fontSize="8.5"
                className="cursor-pointer transition-colors"
                onMouseEnter={() => setHoveredDim(dim)}
                onMouseLeave={() => setHoveredDim(null)}
              >
                {dim.shortLabel}
              </text>
            </g>
          );
        })}

        {/* Active data polygon */}
        {dimensions.some((d) => d.score > 0) && (
          <polygon
            points={polygonPoints}
            fill="url(#cs-radar-poly)"
            stroke="#2FE3DA"
            strokeWidth={1.4}
          />
        )}

        {/* Interactive vertices */}
        {dimensions.map((dim, idx) => {
          const r = (Math.max(0, Math.min(100, dim.score)) / 100) * maxR;
          const a = angleFor(idx);
          const vx = round(cx + r * Math.cos(a));
          const vy = round(cy + r * Math.sin(a));
          return (
            <circle
              key={dim.key}
              cx={vx}
              cy={vy}
              r={hoveredDim?.key === dim.key ? 4.2 : 2.8}
              fill={dim.score > 0 ? '#37E5DB' : '#294042'}
              stroke="#040A0B"
              strokeWidth={1}
              className="cursor-pointer"
              tabIndex={0}
              aria-label={`${dim.label}: ${dim.score}%`}
              onMouseEnter={() => setHoveredDim(dim)}
              onMouseLeave={() => setHoveredDim(null)}
              onFocus={() => setHoveredDim(dim)}
              onBlur={() => setHoveredDim(null)}
            />
          );
        })}

        {/* Center score readout matching reference radar */}
        <circle cx={cx} cy={cy} r={24} fill="#081012" fillOpacity={0.86} stroke="#172A2C" />
        <text
          x={cx}
          y={cy + 3}
          textAnchor="middle"
          fill="#FBFBFB"
          fontSize="16"
          fontWeight="500"
          className="cs-mono-meta"
        >
          {overallScore}
        </text>
      </svg>

      {/* Subtitle or interactive dimension tooltip */}
      <div className="min-h-6.5 w-full text-center">
        {hoveredDim ? (
          <p className="truncate text-[10.5px] text-[#37E5DB]">
            {hoveredDim.label}: <span className="font-medium">{hoveredDim.score}/100</span>
            {isIllustrative ? ' (Sample)' : ''}
          </p>
        ) : (
          <p className="text-[10.5px] text-[#7D8587]">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
