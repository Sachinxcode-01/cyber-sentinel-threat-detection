'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Network, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { GeographicArc } from '@/types/dashboard';
import { CyberGlobeFallback } from './CyberGlobeFallback';
import { GLOBAL_NETWORK_ARCS } from './global-network';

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
  showControls?: boolean;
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
  showControls = true,
  ambientBackdrop = true,
}: CyberGlobeProps) {
  const [webglReady, setWebglReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [showArcs, setShowArcs] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);
  const [zoomSignal, setZoomSignal] = useState<{ seq: number; delta: number }>({
    seq: 0,
    delta: 0,
  });

  const effectiveArcs = arcs.length > 0 ? arcs : GLOBAL_NETWORK_ARCS;

  return (
    <div className="relative h-full w-full">
      <CyberGlobeCanvas
        arcs={effectiveArcs}
        cameraZ={cameraZ}
        minZoomDistance={minZoomDistance}
        maxZoomDistance={maxZoomDistance}
        ambientBackdrop={ambientBackdrop}
        paused={paused}
        showArcs={showArcs}
        resetSignal={resetSignal}
        zoomSignal={zoomSignal}
        onWebGLSupportChange={setWebglReady}
      />

      {/* Telemetry attribution pill shown across both WebGL and static fallback */}
      {showAttributionPill && (
        <div className="pointer-events-none absolute top-2 right-3 z-10 flex items-center gap-1.5 rounded-full border border-[#1B3336]/75 bg-[#040B0D]/75 px-3 py-1 text-[10px] text-[#9AC8C9] backdrop-blur-md">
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
              ? 'Illustrative geographic arcs (simulated)'
              : feedStatus === 'live'
                ? `Threat IoC feed connected (${liveFeedCount} IoCs) · Global network`
                : `Curated Threat IoCs (${liveFeedCount}) · Global hub network`}
          </span>
        </div>
      )}

      {/* Accessible interactive globe controls (only rendered when WebGL is active) */}
      {showControls && webglReady && (
        <div
          role="group"
          aria-label="3D Globe Controls"
          className="absolute right-3 bottom-3 z-10 flex items-center gap-1 rounded-lg border border-[#1B3336]/80 bg-[#040B0D]/80 p-1 backdrop-blur-md"
        >
          <button
            type="button"
            aria-pressed={paused}
            aria-label={paused ? 'Resume globe rotation' : 'Pause globe rotation'}
            title={paused ? 'Resume rotation' : 'Pause rotation'}
            onClick={() => setPaused((p) => !p)}
            className="flex h-6 w-6 items-center justify-center rounded text-[#B8C4C5] transition-colors hover:bg-[#102325] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          >
            {paused ? (
              <Play className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Pause className="h-3 w-3" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            aria-label="Zoom in globe"
            title="Zoom in"
            onClick={() => setZoomSignal((prev) => ({ seq: prev.seq + 1, delta: -0.3 }))}
            className="flex h-6 w-6 items-center justify-center rounded text-[#B8C4C5] transition-colors hover:bg-[#102325] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          >
            <ZoomIn className="h-3 w-3" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label="Zoom out globe"
            title="Zoom out"
            onClick={() => setZoomSignal((prev) => ({ seq: prev.seq + 1, delta: 0.3 }))}
            className="flex h-6 w-6 items-center justify-center rounded text-[#B8C4C5] transition-colors hover:bg-[#102325] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          >
            <ZoomOut className="h-3 w-3" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label="Reset globe camera"
            title="Reset camera"
            onClick={() => {
              setPaused(false);
              setResetSignal((n) => n + 1);
            }}
            className="flex h-6 w-6 items-center justify-center rounded text-[#B8C4C5] transition-colors hover:bg-[#102325] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
          </button>

          {effectiveArcs.length > 0 && (
            <button
              type="button"
              aria-pressed={showArcs}
              aria-label={showArcs ? 'Hide global location network' : 'Show global location network'}
              title={showArcs ? 'Hide global location network' : 'Show global location network'}
              onClick={() => setShowArcs((v) => !v)}
              className={`flex h-6 w-6 items-center justify-center rounded transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] ${
                showArcs
                  ? 'bg-[#132728] text-[#37E5DB]'
                  : 'text-[#8A9496] hover:bg-[#102325] hover:text-[#37E5DB]'
              }`}
            >
              <Network className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
