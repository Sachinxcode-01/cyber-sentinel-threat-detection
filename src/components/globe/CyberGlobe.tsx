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
}

export function CyberGlobe({ arcs, isIllustrative }: CyberGlobeProps) {
  return (
    <div className="relative h-full w-full">
      <CyberGlobeCanvas arcs={arcs} />

      {/* Honest telemetry attribution pill shown across both WebGL and static fallback */}
      <div className="pointer-events-none absolute top-2 right-3 z-10 flex items-center gap-1.5 rounded-md border border-[#17282A] bg-[#060D0F]/80 px-2 py-0.5 text-[10px] text-[#7D8688]">
        <span
          className={`h-1.5 w-1.5 rounded-full ${isIllustrative ? 'bg-[#19C0BA]' : 'bg-[#5F6263]'}`}
        />
        <span>
          {isIllustrative
            ? 'Illustrative geographic telemetry (simulated)'
            : 'No live attack telemetry connected'}
        </span>
      </div>
    </div>
  );
}
