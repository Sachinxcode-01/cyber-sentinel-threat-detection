'use client';

import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import type { ApplicationRadarDimension } from '@/core/application/types';

gsap.registerPlugin(useGSAP);

interface ApplicationRiskRadarProps {
  overallScore: number;
  dimensions: ApplicationRadarDimension[];
  scanId: string;
}

export function ApplicationRiskRadar({
  overallScore,
  dimensions,
  scanId,
}: ApplicationRiskRadarProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const polyRef = useRef<SVGPolygonElement>(null);
  const [hovered, setHovered] = useState<ApplicationRadarDimension | null>(null);

  const size = 248;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 72;
  const rings = [0.33, 0.66, 1];
  const count = dimensions.length;

  const round = (n: number) => Math.round(n * 100) / 100;
  const angleFor = (idx: number) => (Math.PI * 2 * idx) / count - Math.PI / 2;

  const polygonPoints = dimensions
    .map((dim, idx) => {
      const val = dim.assessed && dim.score !== null ? dim.score : 0;
      const r = (Math.max(0, Math.min(100, val)) / 100) * maxR;
      const a = angleFor(idx);
      return `${round(cx + r * Math.cos(a))},${round(cy + r * Math.sin(a))}`;
    })
    .join(' ');

  useGSAP(
    () => {
      if (!polyRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          polyRef.current,
          { opacity: 0.25, scale: 0.72, transformOrigin: '50% 50%' },
          { opacity: 1, scale: 1, duration: 0.45, ease: 'power2.out' },
        );
      });
      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [scanId] },
  );

  const hasAssessedPositive = dimensions.some((d) => d.assessed && (d.score ?? 0) > 0);

  return (
    <div ref={containerRef} className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-52 w-full max-w-64"
        role="img"
        aria-label={`Application risk radar showing ${overallScore} out of 100 across 6 analytical dimensions`}
      >
        <defs>
          <linearGradient id="cs-app-radar-poly" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#37E5DB" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#19C0BA" stopOpacity="0.1" />
          </linearGradient>
        </defs>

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

        {dimensions.map((dim, idx) => {
          const a = angleFor(idx);
          const lx = round(cx + maxR * Math.cos(a));
          const ly = round(cy + maxR * Math.sin(a));
          const tx = round(cx + (maxR + 24) * Math.cos(a));
          const ty = round(cy + (maxR + 20) * Math.sin(a) + 3);
          const anchor =
            Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';

          return (
            <g key={dim.key}>
              <line
                x1={cx}
                y1={cy}
                x2={lx}
                y2={ly}
                stroke={dim.assessed ? '#1B3336' : '#122022'}
                strokeDasharray={dim.assessed ? undefined : '2 2'}
                strokeWidth={0.85}
              />
              <text
                x={tx}
                y={ty}
                textAnchor={anchor}
                fill={
                  hovered?.key === dim.key
                    ? '#37E5DB'
                    : dim.assessed
                      ? '#9AA4A6'
                      : '#586264'
                }
                fontSize="8.5"
                className="cursor-pointer transition-colors"
                onMouseEnter={() => setHovered(dim)}
                onMouseLeave={() => setHovered(null)}
              >
                {dim.shortLabel}
              </text>
            </g>
          );
        })}

        {hasAssessedPositive && (
          <polygon
            ref={polyRef}
            points={polygonPoints}
            fill="url(#cs-app-radar-poly)"
            stroke="#2FE3DA"
            strokeWidth={1.4}
          />
        )}

        {dimensions.map((dim, idx) => {
          const val = dim.assessed && dim.score !== null ? dim.score : 0;
          const r = (Math.max(0, Math.min(100, val)) / 100) * maxR;
          const a = angleFor(idx);
          const vx = round(cx + r * Math.cos(a));
          const vy = round(cy + r * Math.sin(a));
          return (
            <circle
              key={dim.key}
              cx={vx}
              cy={vy}
              r={hovered?.key === dim.key ? 4.2 : 2.8}
              fill={!dim.assessed ? '#1D2C2E' : val > 0 ? '#37E5DB' : '#195E5B'}
              stroke="#040A0B"
              strokeWidth={1}
              className="cursor-pointer"
              tabIndex={0}
              aria-label={
                dim.assessed ? `${dim.label}: ${dim.score}/100` : `${dim.label}: Not assessed`
              }
              onMouseEnter={() => setHovered(dim)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(dim)}
              onBlur={() => setHovered(null)}
            />
          );
        })}

        <circle cx={cx} cy={cy} r={22} fill="#081012" fillOpacity={0.9} stroke="#172A2C" />
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fill="#FBFBFB"
          fontSize="15"
          fontWeight="500"
          className="cs-mono-meta"
        >
          {overallScore}
        </text>
      </svg>

      {/* Accessible text summary & interactive tooltip */}
      <div className="mb-2 min-h-6 w-full text-center">
        {hovered ? (
          <p className="truncate text-[10.5px] text-[#37E5DB]">
            {hovered.label}:{' '}
            <span className="font-medium">
              {hovered.assessed ? `${hovered.score}/100` : 'Not assessed'}
            </span>
          </p>
        ) : (
          <p className="text-[10.5px] text-[#7D8587]">
            Hover or focus an axis · Unassessed axes remain unmarked
          </p>
        )}
      </div>

      <ul className="grid w-full grid-cols-2 gap-1.5 text-[10px]">
        {dimensions.map((dim) => (
          <li
            key={dim.key}
            className="flex items-center justify-between rounded border border-[#162527] bg-[#070E10] px-2 py-1"
          >
            <span className="truncate text-[#9A9E9F]">{dim.shortLabel}</span>
            <span
              className={
                dim.assessed
                  ? 'cs-mono-meta font-medium text-[#37E5DB]'
                  : 'cs-mono-meta text-[#6B7476]'
              }
            >
              {dim.assessed ? `${dim.score}` : 'Not assessed'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
