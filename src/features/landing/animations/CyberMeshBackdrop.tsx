'use client';

import { useEffect, useRef } from 'react';

interface CyberNode {
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  pulseSpeed: number;
  accent: boolean;
}

interface CyberPulseRing {
  nx: number;
  ny: number;
  progress: number;
  speed: number;
}

function createCyberTopology(count: number): CyberNode[] {
  const nodes: CyberNode[] = [];
  let seed = 902107;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    nodes.push({
      nx: 0.04 + rand() * 0.92,
      ny: 0.04 + rand() * 0.92,
      vx: (rand() - 0.5) * 0.00028,
      vy: (rand() - 0.5) * 0.00024,
      radius: rand() < 0.25 ? 2.1 : 1.35,
      phase: rand() * Math.PI * 2,
      pulseSpeed: 0.018 + rand() * 0.025,
      accent: rand() < 0.32,
    });
  }
  return nodes;
}

/**
 * Full-viewport techy cyber background layer combining a subtle tactical grid,
 * drifting telemetry constellation links, packet pulses, and sweeping horizon scanbeam.
 * Stays pointer-events-none at z-0 behind content cards with automatic reduced-motion
 * and tab-visibility throttling so text readability and UI performance stay high.
 */
export function CyberMeshBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isReducedMotion = () =>
      mediaQuery.matches || document.documentElement.getAttribute('data-reduced-motion') === 'true';

    let reduced = isReducedMotion();
    let hidden = document.hidden;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let animationTick = 0;

    let nodes = createCyberTopology(window.innerWidth < 768 ? 22 : 42);
    const pulses: CyberPulseRing[] = [
      { nx: 0.18, ny: 0.24, progress: 0.15, speed: 0.0042 },
      { nx: 0.82, ny: 0.62, progress: 0.6, speed: 0.0036 },
      { nx: 0.5, ny: 0.84, progress: 0.35, speed: 0.0032 },
    ];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 768 ? 22 : 42;
      if (nodes.length !== targetCount) {
        nodes = createCyberTopology(targetCount);
      }
    };

    const drawFrame = (animate: boolean) => {
      if (width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);

      if (animate) {
        animationTick += 1;
        for (const node of nodes) {
          node.nx += node.vx;
          node.ny += node.vy;
          if (node.nx <= 0.02 || node.nx >= 0.98) node.vx *= -1;
          if (node.ny <= 0.02 || node.ny >= 0.98) node.vy *= -1;
          node.phase += node.pulseSpeed;
        }
        for (const ring of pulses) {
          ring.progress = (ring.progress + ring.speed) % 1;
        }
      }

      const maxDist = Math.min(width, height) * (width < 768 ? 0.24 : 0.21);
      const maxDistSq = maxDist * maxDist;

      // Constellation links & moving packet highlights
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]!;
        const ax = a.nx * width;
        const ay = a.ny * height;

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]!;
          const bx = b.nx * width;
          const by = b.ny * height;
          const dx = bx - ax;
          const dy = by - ay;
          const distSq = dx * dx + dy * dy;

          if (distSq > maxDistSq) continue;
          const ratio = 1 - Math.sqrt(distSq) / maxDist;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.strokeStyle = `rgba(25, 192, 186, ${(ratio * 0.22).toFixed(3)})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();

          // Travel a telemetry packet pulse along select active links
          if ((i + j) % 7 === 0 && ratio > 0.32) {
            const t = animate ? ((animationTick * 0.008 + i * 0.17) % 1) : 0.45;
            const px = ax + dx * t;
            const py = ay + dy * t;
            ctx.beginPath();
            ctx.arc(px, py, 1.5, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(55, 229, 219, ${(ratio * 0.55).toFixed(3)})`;
            ctx.fill();
          }
        }
      }

      // Expanding cyber telemetry pulse rings
      for (const ring of pulses) {
        const cx = ring.nx * width;
        const cy = ring.ny * height;
        const r = 18 + ring.progress * 110;
        const alpha = (1 - ring.progress) * 0.2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(55, 229, 219, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Telemetry vertices
      for (const node of nodes) {
        const x = node.nx * width;
        const y = node.ny * height;
        const glow = 0.35 + 0.35 * Math.sin(node.phase);

        ctx.beginPath();
        ctx.arc(x, y, node.radius * 2.4, 0, Math.PI * 2);
        ctx.fillStyle = node.accent
          ? `rgba(55, 229, 219, ${(glow * 0.16).toFixed(3)})`
          : `rgba(25, 192, 186, ${(glow * 0.1).toFixed(3)})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = node.accent
          ? `rgba(55, 229, 219, ${(0.35 + glow * 0.35).toFixed(3)})`
          : `rgba(25, 192, 186, ${(0.24 + glow * 0.25).toFixed(3)})`;
        ctx.fill();
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const loop = () => {
      if (reduced || hidden) {
        rafId = 0;
        return;
      }
      drawFrame(true);
      rafId = requestAnimationFrame(loop);
    };

    const syncLoopState = () => {
      reduced = isReducedMotion();
      hidden = document.hidden;
      stopLoop();
      drawFrame(false);
      if (!reduced && !hidden) {
        rafId = requestAnimationFrame(loop);
      }
    };

    resize();
    syncLoopState();

    const onVisibilityChange = () => syncLoopState();
    const onMotionChange = () => syncLoopState();
    const attrObserver = new MutationObserver(() => syncLoopState());

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    mediaQuery.addEventListener?.('change', onMotionChange);
    attrObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-reduced-motion'],
    });

    return () => {
      stopLoop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mediaQuery.removeEventListener?.('change', onMotionChange);
      attrObserver.disconnect();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Base obsidian petroleum glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_50%_at_50%_0%,rgba(18,57,70,0.28)_0%,rgba(2,6,7,0)_70%),radial-gradient(ellipse_60%_45%_at_85%_85%,rgba(25,192,186,0.1)_0%,rgba(2,6,7,0)_70%)]" />

      {/* Tactical cyber coordinate grid */}
      <div
        className="cs-cyber-grid-layer absolute inset-0 opacity-75"
        style={{
          maskImage:
            'radial-gradient(ellipse 92% 88% at 50% 45%, rgba(0,0,0,0.85) 35%, rgba(0,0,0,0.28) 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 92% 88% at 50% 45%, rgba(0,0,0,0.85) 35%, rgba(0,0,0,0.28) 100%)',
        }}
      />

      {/* Animated constellation & telemetry packet network */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Subtle sweeping cyber telemetry horizon scanbeam */}
      <div className="cs-cyber-scanbeam absolute inset-x-0 top-0 h-44" />
    </div>
  );
}
