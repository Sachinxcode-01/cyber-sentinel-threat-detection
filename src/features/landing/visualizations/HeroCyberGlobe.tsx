'use client';

import { useMemo, useRef, useState } from 'react';
import { Globe2, Radar, ShieldCheck } from 'lucide-react';
import { CyberGlobe } from '@/components/globe/CyberGlobe';
import { ParticleFieldBackdrop } from '@/components/globe/ParticleFieldBackdrop';
import { getDashboardDataset } from '@/data/dashboard-data';
import { useReducedMotion } from '@/features/landing/hooks/use-reduced-motion';

export function HeroCyberGlobe() {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const sampleArcs = useMemo(
    () =>
      getDashboardDataset({
        mode: 'sample',
        region: 'Global',
        category: 'All Categories',
        timeRange: 'Last 24 Hours',
      }).globeArcs,
    [],
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse' || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: nx * 6, y: ny * -4 });
  };

  const handlePointerLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex h-92 w-full items-center justify-center overflow-hidden rounded-xl border border-[#192D30] bg-[#040A0C]/90 shadow-[0_18px_50px_rgba(0,0,0,0.72)] sm:h-112 lg:h-124"
    >
      {/* Subtle petroleum nebula + particle sky */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_52%_48%,rgba(25,192,186,0.18)_0%,rgba(18,57,70,0.16)_42%,rgba(2,6,7,0.92)_82%)]"
      />
      <ParticleFieldBackdrop />

      {/* Technical orbit rings (pointer-events-none) */}
      <svg
        viewBox="0 0 520 520"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
      >
        <circle
          cx="260"
          cy="260"
          r="212"
          fill="none"
          stroke="#19C0BA"
          strokeOpacity="0.22"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <ellipse
          cx="260"
          cy="260"
          rx="236"
          ry="104"
          transform="rotate(-14 260 260)"
          fill="none"
          stroke="#37E5DB"
          strokeOpacity="0.16"
          strokeWidth="1"
          strokeDasharray="2 5"
        />
      </svg>

      {/* Interactive 3D Globe reusing CyberGlobe */}
      <div
        className="relative z-10 h-full w-full transition-transform duration-300 ease-out"
        style={
          reduced
            ? undefined
            : {
                transform: `translate3d(${tilt.x.toFixed(1)}px, ${tilt.y.toFixed(1)}px, 0)`,
              }
        }
      >
        <CyberGlobe arcs={sampleArcs} isIllustrative />
      </div>

      {/* Top-left stage status annotation */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 hidden items-center gap-2 rounded-md border border-[#1C2E30] bg-[#060E10]/90 px-2.5 py-1 text-[10.5px] text-[#B8C4C5] sm:inline-flex">
        <Globe2 className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
        <span>Drag to rotate · Scroll to zoom</span>
      </div>

      {/* Floating analytical annotations (clearly labelled illustrative) */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1.5 rounded-md border border-[#1C2E30] bg-[#060E10]/92 px-2.5 py-1 text-[10px] text-[#C8D2D3]">
          <Radar className="h-3 w-3 text-[#37E5DB]" aria-hidden="true" />
          <span className="cs-mono-meta">Illustrative Relay Arcs</span>
        </div>
        <div className="hidden items-center gap-1.5 rounded-md border border-[#1C2E30] bg-[#060E10]/92 px-2.5 py-1 text-[10px] text-[#9A9E9F] sm:inline-flex">
          <ShieldCheck className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
          <span>Zero-fetch local URL &amp; text inspection</span>
        </div>
      </div>
    </div>
  );
}
