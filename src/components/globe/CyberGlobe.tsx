'use client';

import dynamic from 'next/dynamic';
import type { GeographicArc } from '@/types/dashboard';
import { CyberGlobeFallback } from './CyberGlobeFallback';

const CyberGlobeCanvas = dynamic(
  () => import('./CyberGlobeCanvas').then((mod) => mod.CyberGlobeCanvas),
  {
    ssr: false,
    loading: () => <CyberGlobeFallback />,
  },
);

interface CyberGlobeProps {
  arcs: GeographicArc[];
  isIllustrative: boolean;
  liveFeedCount?: number;
  feedStatus?: 'live' | 'curated-fallback';
  cameraZ?: number;
  minZoomDistance?: number;
  maxZoomDistance?: number;
  showAttributionPill?: boolean;
  ambientBackdrop?: boolean;
}

export function CyberGlobe({
  arcs,
  isIllustrative,
  liveFeedCount = 0,
  feedStatus = 'curated-fallback',
  cameraZ,
  minZoomDistance,
  maxZoomDistance,
  showAttributionPill = true,
  ambientBackdrop = true,
}: CyberGlobeProps) {
  return (
    <div className="relative h-full w-full">
      <CyberGlobeCanvas
        arcs={arcs}
        cameraZ={cameraZ}
        minZoomDistance={minZoomDistance}
        maxZoomDistance={maxZoomDistance}
        ambientBackdrop={ambientBackdrop}
      />

      {/* Live telemetry attribution pill shown across both WebGL and static fallback */}
      {showAttributionPill && (
        <div className="pointer-events-none absolute top-2 right-3 z-10 flex items-center gap-1.5 rounded-full border border-[#1B3336]/75 bg-[#040B0D]/65 px-3 py-1 text-[10px] text-[#9AC8C9] backdrop-blur-md">
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            isIllustrative
              ? 'bg-[#19C0BA]'
              : feedStatus === 'live'
                ? 'animate-pulse bg-[#2CE0D6]'
                : 'bg-[#19C0BA]'
          }`}
        />
        <span>
          {isIllustrative
            ? 'Illustrative geographic telemetry (simulated)'
            : feedStatus === 'live'
              ? `Live attack telemetry connected (${liveFeedCount} IoCs)`
              : `Curated threat IoCs (${liveFeedCount}) · Illustrative globe`}
        </span>
        </div>
      )}
    </div>
  );
}
