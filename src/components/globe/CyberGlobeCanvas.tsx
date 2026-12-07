'use client';

import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import worldLandDotsRaw from '@/data/world-land-dots.json';
import type { GeographicArc } from '@/types/dashboard';
import { CyberGlobeFallback } from './CyberGlobeFallback';
import { CyberGlobeScene } from './CyberGlobeScene';

const LAND_DOTS = worldLandDotsRaw as [number, number][];

interface CyberGlobeCanvasProps {
  arcs: GeographicArc[];
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

export function CyberGlobeCanvas({ arcs }: CyberGlobeCanvasProps) {
  const [webglReady] = useState<boolean>(() => detectWebGLSupport());
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [isPageVisible, setIsPageVisible] = useState(true);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener('change', onMotionChange);

    const onVisibilityChange = () => setIsPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      mediaQuery.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  if (webglReady === false) {
    return <CyberGlobeFallback message="Static 2D globe (WebGL unavailable)" />;
  }

  return (
    <div
      className="relative h-full w-full select-none"
      aria-label="Interactive Cyber Threat Visualization 3D Globe"
    >
      {/* Subtle atmospheric petroleum glow behind the sphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(25,192,186,0.16)_0%,rgba(18,57,70,0.14)_36%,rgba(2,6,7,0)_68%)]"
      />

      {webglReady && (
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 0.08, 2.66], fov: 42, near: 0.1, far: 25 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
          }}
          style={{ width: '100%', height: '100%', background: 'transparent' }}
        >
          <CyberGlobeScene
            landDots={LAND_DOTS}
            arcs={arcs}
            reducedMotion={reducedMotion}
            isPageVisible={isPageVisible}
          />
        </Canvas>
      )}
    </div>
  );
}
