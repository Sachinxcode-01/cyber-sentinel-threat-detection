'use client';

import { useEffect, useRef } from 'react';

interface StarParticle {
  nx: number;
  ny: number;
  size: number;
  baseAlpha: number;
  speed: number;
  phase: number;
  vx: number;
  vy: number;
  tint: 'white' | 'cyan';
}

function createDeterministicParticles(count: number): StarParticle[] {
  const particles: StarParticle[] = [];
  let seed = 133742;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    // Bias density slightly toward the center-upper nebula band behind the globe
    const uniformX = rand();
    const uniformY = rand();
    const clusterBias = i % 3 === 0;
    const nx = clusterBias
      ? 0.52 + (rand() + rand() - 1) * 0.42
      : uniformX;
    const ny = clusterBias
      ? 0.48 + (rand() + rand() - 1) * 0.42
      : uniformY;

    const dx = nx - 0.54;
    const dy = ny - 0.48;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const bandBoost = Math.max(0.2, 1.15 - dist * 1.1);

    particles.push({
      nx,
      ny,
      size: rand() < 0.82 ? 0.55 + rand() * 0.7 : 1.25 + rand() * 0.75,
      baseAlpha: (0.12 + rand() * 0.62) * bandBoost,
      speed: 0.6 + rand() * 1.8,
      phase: rand() * Math.PI * 2,
      vx: (rand() - 0.5) * 0.0022,
      vy: (rand() - 0.5) * 0.0014,
      tint: rand() < 0.36 ? 'cyan' : 'white',
    });
  }
  return particles;
}

const PARTICLES = createDeterministicParticles(2600);

/**
 * Animated micro-dot star-dust field matching the deep-space backdrop around the globe
 * in the Cyber Defense Dashboard reference. Pauses automatically when hidden or reduced-motion.
 */
export function ParticleFieldBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mediaQuery.matches;
    let isVisible = !document.hidden;
    let width = 0;
    let height = 0;
    let rafId = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (timeSec: number) => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < PARTICLES.length; i++) {
        const p = PARTICLES[i];
        if (!p) continue;

        const driftX = reducedMotion ? 0 : timeSec * p.vx;
        const driftY = reducedMotion ? 0 : timeSec * p.vy;
        const x = (((p.nx + driftX) % 1) + 1) % 1 * width;
        const y = (((p.ny + driftY) % 1) + 1) % 1 * height;

        // Soft vertical fade near bottom edge so cards stay grounded
        const edgeFade = y > height * 0.78 ? Math.max(0, 1 - (y - height * 0.78) / (height * 0.22)) : 1;
        const twinkle = reducedMotion ? 1 : 0.65 + 0.35 * Math.sin(timeSec * p.speed + p.phase);
        const alpha = Math.min(0.9, p.baseAlpha * twinkle * edgeFade);
        if (alpha <= 0.02) continue;

        ctx.fillStyle =
          p.tint === 'cyan'
            ? `rgba(82, 238, 232, ${alpha.toFixed(3)})`
            : `rgba(225, 245, 245, ${alpha.toFixed(3)})`;

        ctx.beginPath();
        ctx.arc(x, y, p.size * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const startTime = performance.now();
    const loop = (now: number) => {
      if (isVisible && !reducedMotion) {
        drawFrame((now - startTime) * 0.001);
        rafId = window.requestAnimationFrame(loop);
      }
    };

    resize();
    drawFrame(0);
    if (!reducedMotion && isVisible) {
      rafId = window.requestAnimationFrame(loop);
    }

    const observer = new ResizeObserver(() => {
      resize();
      if (reducedMotion || !isVisible) {
        drawFrame(0);
      }
    });
    if (canvas.parentElement) {
      observer.observe(canvas.parentElement);
    }

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      window.cancelAnimationFrame(rafId);
      if (reducedMotion) {
        drawFrame(0);
      } else if (isVisible) {
        rafId = window.requestAnimationFrame(loop);
      }
    };
    mediaQuery.addEventListener('change', onMotionChange);

    const onVisibilityChange = () => {
      isVisible = !document.hidden;
      window.cancelAnimationFrame(rafId);
      if (isVisible && !reducedMotion) {
        rafId = window.requestAnimationFrame(loop);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      mediaQuery.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
