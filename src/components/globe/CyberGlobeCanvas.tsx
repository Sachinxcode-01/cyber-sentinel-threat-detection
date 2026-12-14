'use client';

import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import worldLandDotsRaw from '@/data/world-land-dots.json';
import type { GeographicArc } from '@/types/dashboard';
import { CyberGlobeFallback } from './CyberGlobeFallback';
import { CyberGlobeScene } from './CyberGlobeScene';

const LAND_DOTS = worldLandDotsRaw as [number, number][];

interface CyberGlobeCanvasProps {
  arcs: GeographicArc[];
  cameraZ?: number;
  minZoomDistance?: number;
  maxZoomDistance?: number;
  ambientBackdrop?: boolean;
  paused?: boolean;
  showArcs?: boolean;
  resetSignal?: number;
  zoomSignal?: { seq: number; delta: number };
  onWebGLSupportChange?: (supported: boolean) => void;
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') ||
          canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

export function CyberGlobeCanvas({
  arcs,
  cameraZ = 3.28,
  minZoomDistance = 2.35,
  maxZoomDistance = 3.6,
  ambientBackdrop = true,
  paused = false,
  showArcs = true,
  resetSignal = 0,
  zoomSignal,
  onWebGLSupportChange,
}: CyberGlobeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglReady] = useState<boolean>(() => detectWebGLSupport());
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [isPageVisible, setIsPageVisible] = useState(true);
  const [isInViewport, setIsInViewport] = useState(true);

  useEffect(() => {
    onWebGLSupportChange?.(webglReady);
  }, [webglReady, onWebGLSupportChange]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener('change', onMotionChange);

    const onVisibilityChange = () => setIsPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);

    let observer: IntersectionObserver | null = null;
    if (containerRef.current && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            setIsInViewport(entry.isIntersecting);
          }
        },
        { threshold: 0.05 },
      );
      observer.observe(containerRef.current);
    }

    return () => {
      mediaQuery.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      observer?.disconnect();
    };
  }, []);

  if (webglReady === false) {
    return <CyberGlobeFallback message="Static 2D globe (WebGL unavailable)" />;
  }

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full select-none"
      aria-label="Interactive Cyber Threat Visualization 3D Globe"
    >
      {/* Multi-layered atmospheric petroleum-teal nebula glow behind the sphere */}
      {ambientBackdrop && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(32,214,208,0.22)_0%,rgba(18,74,88,0.2)_34%,rgba(8,28,34,0.12)_54%,rgba(2,6,7,0)_74%)]"
        />
      )}

      {webglReady && (
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 0.02, cameraZ], fov: 39, near: 0.1, far: 25 }}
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
            paused={paused}
            showArcs={showArcs}
            resetSignal={resetSignal}
            zoomSignal={zoomSignal}
            isPageVisible={isPageVisible && isInViewport}
            cameraZ={cameraZ}
            minZoomDistance={minZoomDistance}
            maxZoomDistance={maxZoomDistance}
          />
        </Canvas>
      )}
    </div>
  );
}
