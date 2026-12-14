'use client';

import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { SequenceTimelinePoint, TimeRangeFilter } from '@/types/dashboard';

const TIME_RANGES: TimeRangeFilter[] = ['Last 24 Hours', 'Last 7 Days', 'Last 30 Days'];

interface DetectionSequenceChartProps {
  alertsValue: string;
  alertsLabel: string;
  resolvedValue: string;
  resolvedLabel: string;
  windowLabel: string;
  points: SequenceTimelinePoint[];
  isIllustrative: boolean;
  onSelectWindow?: (range: TimeRangeFilter) => void;
}

export function DetectionSequenceChart({
  alertsValue,
  alertsLabel,
  resolvedValue,
  resolvedLabel,
  windowLabel,
  points,
  isIllustrative,
  onSelectWindow,
}: DetectionSequenceChartProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const w = 480;
  const h = 112;
  const baselineY = 58;
  const cols = 16;
  const activeNodeIdx = points.findIndex((p) => p.activeNode);
  const defaultIdx =
    activeNodeIdx >= 0 ? activeNodeIdx : Math.min(1, Math.max(points.length - 1, 0));
  const activeCol = Math.min(
    Math.max(selectedIdx ?? defaultIdx, 0),
    Math.max(points.length - 1, 0),
  );
  const activeX = points.length > 1 ? 42 + (activeCol / (points.length - 1)) * (w - 84) : w * 0.35;

  const activePoint = points[activeCol];

  return (
    <div className="flex flex-col justify-between gap-2.5">
      {/* KPI & Window Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 rounded-full border-[1.8px] border-[#19C0BA]"
          />
          <span className="cs-mono-meta text-[19px] font-medium text-[#FBFBFB]">{alertsValue}</span>
          <span className="text-[11px] text-[#7D8587]">{alertsLabel}</span>
        </div>

        {onSelectWindow ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Select detection sequence window (${windowLabel})`}
                className="inline-flex items-center gap-1 rounded-md border border-[#1B282A] bg-[#0D1517] px-2.5 py-1 text-[11px] text-[#B8C0C1] transition-colors hover:border-[#19C0BA] hover:text-[#FBFBFB] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
              >
                <span>{windowLabel}</span>
                <ChevronDown className="h-3 w-3 text-[#8A9496]" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center">
              {TIME_RANGES.map((range) => (
                <DropdownMenuItem key={range} onSelect={() => onSelectWindow(range)}>
                  <span>{range}</span>
                  {windowLabel === range && <Check className="h-3.5 w-3.5 text-[#19C0BA]" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <span className="inline-flex items-center rounded-md border border-[#1B282A] bg-[#0D1517] px-2.5 py-1 text-[11px] text-[#B8C0C1]">
            <span>{windowLabel}</span>
          </span>
        )}

        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 rounded-full border-[1.8px] border-[#E6EBEB]"
          />
          <span className="cs-mono-meta text-[19px] font-medium text-[#FBFBFB]">
            {resolvedValue}
          </span>
          <span className="text-[11px] text-[#7D8587]">{resolvedLabel}</span>
        </div>
      </div>

      {/* Horizontal sequence timeline canvas */}
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="h-28 w-full"
          role="img"
          aria-label="Detection sequence timeline"
        >
          <defs>
            <linearGradient id="cs-seq-beam" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#19C0BA" stopOpacity="0" />
              <stop offset="50%" stopColor="#19C0BA" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#19C0BA" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Subtle vertical grid columns */}
          {Array.from({ length: cols }, (_, i) => {
            const gx = (i / (cols - 1)) * (w - 20) + 10;
            return (
              <line key={i} x1={gx} y1={10} x2={gx} y2={h - 22} stroke="#131E20" strokeWidth={1} />
            );
          })}

          {/* Highlight vertical glow column */}
          <rect x={activeX - 24} y={10} width={48} height={h - 32} fill="url(#cs-seq-beam)" />
          <line x1={activeX} y1={10} x2={activeX} y2={h - 22} stroke="#246B6D" strokeWidth={1} />

          {/* Horizontal baseline */}
          <line
            x1={10}
            y1={baselineY}
            x2={w - 10}
            y2={baselineY}
            stroke="#545E60"
            strokeWidth={1}
          />

          {/* Stepped sequence segments */}
          {points.map((pt, idx) => {
            const x = points.length > 1 ? 42 + (idx / (points.length - 1)) * (w - 84) : w / 2;
            const upperY = baselineY - Math.min(34, Math.max(8, pt.flagged * 0.42));
            const lowerY = baselineY + Math.min(24, Math.max(6, pt.cleared * 0.36));
            const hasSignal = pt.flagged > 0 || pt.cleared > 0;
            return (
              <g
                key={`${pt.id ?? pt.time}-${idx}`}
                role="button"
                tabIndex={0}
                aria-label={`${pt.time}: ${pt.flagged} flagged, ${pt.cleared} low risk`}
                className="cursor-pointer focus:outline-none"
                onClick={() => setSelectedIdx(idx)}
                onMouseEnter={() => setSelectedIdx(idx)}
                onFocus={() => setSelectedIdx(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedIdx(idx);
                  }
                }}
              >
                {hasSignal && (
                  <>
                    <line
                      x1={x - 18}
                      y1={upperY}
                      x2={x + 18}
                      y2={upperY}
                      stroke="#29DED5"
                      strokeWidth={1.3}
                      strokeOpacity={0.8}
                    />
                    <line
                      x1={x - 16}
                      y1={lowerY}
                      x2={x + 16}
                      y2={lowerY}
                      stroke="#7D8688"
                      strokeWidth={1.1}
                      strokeOpacity={0.75}
                    />
                  </>
                )}
                <text
                  x={x}
                  y={h - 6}
                  textAnchor="middle"
                  fill={idx === activeCol ? '#E6EBEB' : '#8A9496'}
                  fontSize="9.5"
                  className="cs-mono-meta"
                >
                  {pt.time}
                </text>
              </g>
            );
          })}

          {/* Active node marker */}
          <circle
            cx={activeX}
            cy={baselineY}
            r={4.2}
            fill="#FBFBFB"
            stroke="#19C0BA"
            strokeWidth={1.5}
          />
        </svg>

        {activePoint && (
          <div className="pointer-events-none absolute top-1 right-1 text-[10px] text-[#8A9496]">
            {activePoint.time}: {activePoint.flagged} flagged / {activePoint.cleared} low risk
            {isIllustrative ? ' (sample)' : ''}
          </div>
        )}
      </div>
    </div>
  );
}
