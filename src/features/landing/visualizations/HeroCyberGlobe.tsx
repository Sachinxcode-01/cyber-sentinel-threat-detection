'use client';

import { useMemo, useRef, useState } from 'react';
import { Globe2, Radar } from 'lucide-react';
import { CyberGlobe } from '@/components/globe/CyberGlobe';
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
    setTilt({ x: nx * 10, y: ny * -8 });
  };

  const handlePointerLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex flex-col items-center justify-center bg-transparent"
    >
      {/* Perfectly square open-air stage with circular soft fade so the 3D sphere never hits a rectangular box */}
      <div className="relative mx-auto aspect-square w-full max-w-lg overflow-visible">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_50%_50%,rgba(55,229,219,0.22)_0%,rgba(25,192,186,0.12)_34%,rgba(18,57,70,0.06)_56%,rgba(2,6,7,0)_74%)] blur-xl"
        />

        {/* Counter-rotating orbital HUD rings */}
        <svg
          viewBox="0 0 560 560"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <g className="cs-globe-orbit-cw">
            <circle
              cx="280"
              cy="280"
              r="214"
              fill="none"
              stroke="#19C0BA"
              strokeOpacity="0.28"
              strokeWidth="1"
              strokeDasharray="6 10"
            />
            <circle cx="280" cy="66" r="3" fill="#37E5DB" fillOpacity="0.85" />
            <circle cx="280" cy="494" r="2.2" fill="#19C0BA" fillOpacity="0.65" />
          </g>

          <g className="cs-globe-orbit-ccw">
            <circle
              cx="280"
              cy="280"
              r="240"
              fill="none"
              stroke="#37E5DB"
              strokeOpacity="0.16"
              strokeWidth="0.9"
              strokeDasharray="2 12"
            />
            <ellipse
              cx="280"
              cy="280"
              rx="248"
              ry="112"
              transform="rotate(-18 280 280)"
              fill="none"
              stroke="#37E5DB"
              strokeOpacity="0.22"
              strokeWidth="1"
              strokeDasharray="10 8"
            />
            <circle cx="520" cy="280" r="2.6" fill="#84FFF8" fillOpacity="0.8" />
          </g>
        </svg>

        {/* Borderless Interactive 3D Sphere bounded safely so zooming never clips to a box */}
        <div
          className="relative z-10 h-full w-full transition-transform duration-300 ease-out"
          style={{
            ...(reduced
              ? {}
              : {
                  transform: `translate3d(${tilt.x.toFixed(1)}px, ${tilt.y.toFixed(1)}px, 0)`,
                }),
            maskImage: 'radial-gradient(circle at 50% 50%, #000 72%, transparent 99%)',
            WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 72%, transparent 99%)',
          }}
        >
          <CyberGlobe
            arcs={sampleArcs}
            isIllustrative
            cameraZ={4.25}
            minZoomDistance={3.72}
            maxZoomDistance={5.2}
            showAttributionPill={false}
            ambientBackdrop={false}
          />
        </div>
      </div>

      {/* Single centered floating pill row below the globe (no 4-corner frame) */}
      <div className="pointer-events-none relative z-20 -mt-3 flex flex-wrap items-center justify-center gap-2 px-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#1B3336]/75 bg-[#040B0D]/70 px-3 py-1 text-[10.5px] text-[#CBE4E5] backdrop-blur-md">
          <Globe2 className="h-3 w-3 text-[#37E5DB]" aria-hidden="true" />
          <span>Drag to rotate · Scroll to zoom</span>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#1B3336]/75 bg-[#040B0D]/70 px-3 py-1 text-[10.5px] text-[#9AC8C9] backdrop-blur-md">
          <Radar className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
          <span className="cs-mono-meta">Illustrative telemetry</span>
        </div>
      </div>
    </div>
  );
}
