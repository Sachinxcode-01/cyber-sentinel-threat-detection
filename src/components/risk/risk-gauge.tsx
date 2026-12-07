'use client';

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import type { RiskLevel } from '@/core/detection/types';
import { getRiskLevelMeta } from '@/core/scoring/risk-levels';

gsap.registerPlugin(useGSAP);

const LEVEL_COLORS: Record<RiskLevel, string> = {
  low: '#19C0BA',
  caution: '#EAB308',
  suspicious: '#F59E0B',
  high: '#F97316',
  critical: '#EF4444',
};

interface RiskGaugeProps {
  score: number;
  riskLevel: RiskLevel;
  scanId: string;
}

export function RiskGauge({ score, riskLevel, scanId }: RiskGaugeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const arcRef = useRef<SVGCircleElement>(null);
  const valueRef = useRef<SVGTextElement>(null);

  const size = 176;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2 - 8;
  const circumference = 2 * Math.PI * radius;
  const boundedScore = Math.max(0, Math.min(100, Math.round(score)));
  const targetOffset = circumference * (1 - boundedScore / 100);
  const strokeColor = LEVEL_COLORS[riskLevel];
  const meta = getRiskLevelMeta(riskLevel);

  useGSAP(
    () => {
      const arc = arcRef.current;
      const valueEl = valueRef.current;
      if (!arc || !valueEl) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set(arc, { strokeDashoffset: targetOffset });
        valueEl.textContent = String(boundedScore);
      });
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const counter = { val: 0 };
        gsap.fromTo(
          arc,
          { strokeDashoffset: circumference },
          { strokeDashoffset: targetOffset, duration: 0.65, ease: 'power2.out' },
        );
        gsap.to(counter, {
          val: boundedScore,
          duration: 0.65,
          ease: 'power2.out',
          onUpdate: () => {
            if (valueRef.current) {
              valueRef.current.textContent = String(Math.round(counter.val));
            }
          },
        });
      });

      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [scanId, boundedScore, targetOffset] },
  );

  return (
    <div ref={containerRef} className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-[168px] w-[168px]"
        role="img"
        aria-label={`Indicator-based risk score ${boundedScore} out of 100, classified as ${meta.label}`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#152325"
          strokeWidth={strokeWidth}
        />
        <circle
          ref={arcRef}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={targetOffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <text
          ref={valueRef}
          x={size / 2}
          y={size / 2 + 4}
          textAnchor="middle"
          fill="#FBFBFB"
          fontSize="32"
          fontWeight="500"
          className="cs-mono-meta"
        >
          {boundedScore}
        </text>
        <text
          x={size / 2}
          y={size / 2 + 24}
          textAnchor="middle"
          fill="#7D8587"
          fontSize="10"
          className="cs-mono-meta"
        >
          / 100 RISK INDEX
        </text>
      </svg>

      <div className="mt-1 text-center">
        <p className="text-[12px] font-medium text-[#E6EBEB]">{meta.label}</p>
        <p className="mt-0.5 text-[10.5px] text-[#7D8587]">
          Indicator-based risk assessment (not fraud probability)
        </p>
      </div>
    </div>
  );
}
