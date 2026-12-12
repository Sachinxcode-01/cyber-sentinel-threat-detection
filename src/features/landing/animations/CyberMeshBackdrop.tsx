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

interface TwinkleStar {
  nx: number;
  ny: number;
  radius: number;
  phase: number;
  speed: number;
}

interface DataStreak {
  ny: number;
  x: number;
  speed: number;
  length: number;
  alpha: number;
}

interface Comet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

function seededRand(seedStart: number) {
  let seed = seedStart;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function createCyberTopology(count: number): CyberNode[] {
  const rand = seededRand(902107);
  const nodes: CyberNode[] = [];
  for (let i = 0; i < count; i++) {
    nodes.push({
      nx: 0.04 + rand() * 0.92,
      ny: 0.04 + rand() * 0.92,
      vx: (rand() - 0.5) * 0.00042,
      vy: (rand() - 0.5) * 0.00036,
      radius: rand() < 0.24 ? 2.2 : 1.3,
      phase: rand() * Math.PI * 2,
      pulseSpeed: 0.022 + rand() * 0.032,
      accent: rand() < 0.36,
    });
  }
  return nodes;
}

function createStars(count: number): TwinkleStar[] {
  const rand = seededRand(424243);
  return Array.from({ length: count }, () => ({
    nx: rand(),
    ny: rand(),
    radius: 0.6 + rand() * 1.3,
    phase: rand() * Math.PI * 2,
    speed: 0.012 + rand() * 0.03,
  }));
}

function createStreaks(count: number): DataStreak[] {
  const rand = seededRand(777001);
  return Array.from({ length: count }, () => ({
    ny: 0.05 + rand() * 0.9,
    x: rand(),
    speed: 0.0016 + rand() * 0.0042,
    length: 60 + rand() * 170,
    alpha: 0.1 + rand() * 0.22,
  }));
}

/**
 * Full-viewport animated cyber background for the landing page:
 * drifting aurora nebulae, dual counter-drifting tactical grids, a twinkling
 * starfield, horizontal data-packet streaks, occasional diagonal comets, and
 * an interactive telemetry constellation that glows and links toward the
 * pointer. Pointer-events-none at z-0 behind content; automatically falls
 * back to a single static frame under reduced-motion or a hidden tab.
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
    let rafId = 0;
    let tick = 0;
    let cometCountdown = 180;

    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };
    const finePointer = window.matchMedia('(pointer: fine)').matches;

    const countsFor = (w: number) =>
      w < 768
        ? { nodes: 34, stars: 80, streaks: 12 }
        : { nodes: 80, stars: 160, streaks: 28 };

    let nodes = createCyberTopology(countsFor(window.innerWidth).nodes);
    let stars = createStars(countsFor(window.innerWidth).stars);
    let streaks = createStreaks(countsFor(window.innerWidth).streaks);
    const pulses: CyberPulseRing[] = [
      { nx: 0.18, ny: 0.24, progress: 0.15, speed: 0.005 },
      { nx: 0.82, ny: 0.62, progress: 0.6, speed: 0.0042 },
      { nx: 0.5, ny: 0.84, progress: 0.35, speed: 0.0038 },
      { nx: 0.68, ny: 0.18, progress: 0.82, speed: 0.0046 },
    ];
    const comets: Comet[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = countsFor(width);
      if (nodes.length !== target.nodes) nodes = createCyberTopology(target.nodes);
      if (stars.length !== target.stars) stars = createStars(target.stars);
      if (streaks.length !== target.streaks) streaks = createStreaks(target.streaks);
      if (reduced) drawFrame(false);
    };

    const spawnComet = () => {
      const fromLeft = Math.random() > 0.5;
      comets.push({
        x: fromLeft ? -40 : width * (0.35 + Math.random() * 0.65),
        y: -30,
        vx: (fromLeft ? 1 : -1) * (2.2 + Math.random() * 2.4),
        vy: 1.5 + Math.random() * 1.6,
        life: 0,
        maxLife: 150 + Math.random() * 120,
      });
    };

    const drawFrame = (animate: boolean) => {
      if (width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);

      if (animate) {
        tick += 1;
        cometCountdown -= 1;
        if (cometCountdown <= 0) {
          spawnComet();
          cometCountdown = 240 + Math.floor(Math.random() * 320);
        }
        // Ease the interactive pointer toward its target for a smooth lag.
        pointer.x += (pointer.tx - pointer.x) * 0.12;
        pointer.y += (pointer.ty - pointer.y) * 0.12;

        for (const star of stars) star.phase += star.speed;
        for (const streak of streaks) {
          streak.x += streak.speed;
          if (streak.x > 1.15) {
            streak.x = -0.2;
            streak.ny = 0.05 + Math.random() * 0.9;
          }
        }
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
        for (let i = comets.length - 1; i >= 0; i--) {
          const comet = comets[i]!;
          comet.x += comet.vx;
          comet.y += comet.vy;
          comet.life += 1;
          if (comet.life > comet.maxLife || comet.x < -160 || comet.x > width + 160 || comet.y > height + 80) {
            comets.splice(i, 1);
          }
        }
      }

      // Twinkling starfield
      for (const star of stars) {
        const tw = 0.5 + 0.5 * Math.sin(star.phase);
        ctx.beginPath();
        ctx.arc(star.nx * width, star.ny * height, star.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(132, 255, 248, ${(0.08 + tw * 0.3).toFixed(3)})`;
        ctx.fill();
      }

      // Horizontal data-packet streaks (glowing heads with fading trails)
      for (const streak of streaks) {
        const y = streak.ny * height;
        const headX = streak.x * width;
        const tailX = headX - streak.length;
        const gradient = ctx.createLinearGradient(tailX, y, headX, y);
        gradient.addColorStop(0, 'rgba(25, 192, 186, 0)');
        gradient.addColorStop(1, `rgba(55, 229, 219, ${streak.alpha.toFixed(3)})`);
        ctx.beginPath();
        ctx.moveTo(tailX, y);
        ctx.lineTo(headX, y);
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(headX, y, 1.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(132, 255, 248, ${(streak.alpha + 0.18).toFixed(3)})`;
        ctx.fill();
      }

      const maxDist = Math.min(width, height) * (width < 768 ? 0.26 : 0.23);
      const maxDistSq = maxDist * maxDist;
      const pointerRadius = 170;
      const pointerRadiusSq = pointerRadius * pointerRadius;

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
          ctx.strokeStyle = `rgba(25, 192, 186, ${(ratio * 0.3).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.stroke();

          if ((i + j) % 6 === 0 && ratio > 0.3) {
            const t = animate ? ((tick * 0.01 + i * 0.17) % 1) : 0.45;
            ctx.beginPath();
            ctx.arc(ax + dx * t, ay + dy * t, 1.7, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(55, 229, 219, ${(ratio * 0.75).toFixed(3)})`;
            ctx.fill();
          }
        }

        // Interactive links from the pointer to nearby nodes
        if (pointer.active) {
          const pdx = ax - pointer.x;
          const pdy = ay - pointer.y;
          const pDistSq = pdx * pdx + pdy * pdy;
          if (pDistSq < pointerRadiusSq) {
            const ratio = 1 - Math.sqrt(pDistSq) / pointerRadius;
            ctx.beginPath();
            ctx.moveTo(pointer.x, pointer.y);
            ctx.lineTo(ax, ay);
            ctx.strokeStyle = `rgba(55, 229, 219, ${(ratio * 0.45).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      // Expanding telemetry pulse rings
      for (const ring of pulses) {
        const r = 18 + ring.progress * 130;
        const alpha = (1 - ring.progress) * 0.24;
        ctx.beginPath();
        ctx.arc(ring.nx * width, ring.ny * height, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(55, 229, 219, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Diagonal comets with fading tails
      for (const comet of comets) {
        const fade = Math.sin((comet.life / comet.maxLife) * Math.PI);
        const tailX = comet.x - comet.vx * 26;
        const tailY = comet.y - comet.vy * 26;
        const gradient = ctx.createLinearGradient(tailX, tailY, comet.x, comet.y);
        gradient.addColorStop(0, 'rgba(55, 229, 219, 0)');
        gradient.addColorStop(1, `rgba(132, 255, 248, ${(0.65 * fade).toFixed(3)})`);
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(comet.x, comet.y);
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(comet.x, comet.y, 2.1, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(190, 255, 252, ${(0.85 * fade).toFixed(3)})`;
        ctx.fill();
      }

      // Telemetry vertices (extra glow near the pointer)
      for (const node of nodes) {
        const x = node.nx * width;
        const y = node.ny * height;
        const glow = 0.35 + 0.35 * Math.sin(node.phase);
        let pointerBoost = 0;
        if (pointer.active) {
          const pdx = x - pointer.x;
          const pdy = y - pointer.y;
          const pDistSq = pdx * pdx + pdy * pdy;
          if (pDistSq < pointerRadiusSq) pointerBoost = 1 - Math.sqrt(pDistSq) / pointerRadius;
        }

        ctx.beginPath();
        ctx.arc(x, y, node.radius * (2.4 + pointerBoost * 2.2), 0, Math.PI * 2);
        ctx.fillStyle = node.accent
          ? `rgba(55, 229, 219, ${(glow * 0.16 + pointerBoost * 0.22).toFixed(3)})`
          : `rgba(25, 192, 186, ${(glow * 0.1 + pointerBoost * 0.14).toFixed(3)})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, node.radius * (1 + pointerBoost * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = node.accent
          ? `rgba(55, 229, 219, ${(0.35 + glow * 0.35 + pointerBoost * 0.3).toFixed(3)})`
          : `rgba(25, 192, 186, ${(0.24 + glow * 0.25 + pointerBoost * 0.2).toFixed(3)})`;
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

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      if (!pointer.active) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
      }
    };
    const onPointerLeave = () => {
      pointer.active = false;
      pointer.x = -9999;
      pointer.tx = -9999;
      pointer.y = -9999;
      pointer.ty = -9999;
    };

    resize();
    syncLoopState();

    const onVisibilityChange = () => syncLoopState();
    const onMotionChange = () => syncLoopState();
    const attrObserver = new MutationObserver(() => syncLoopState());

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    mediaQuery.addEventListener?.('change', onMotionChange);
    if (finePointer) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.documentElement.addEventListener('mouseleave', onPointerLeave);
    }
    attrObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-reduced-motion'],
    });

    return () => {
      stopLoop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mediaQuery.removeEventListener?.('change', onMotionChange);
      if (finePointer) {
        window.removeEventListener('pointermove', onPointerMove);
        document.documentElement.removeEventListener('mouseleave', onPointerLeave);
      }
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

      {/* Drifting cyber aurora nebulae */}
      <div className="cs-cyber-aurora cs-cyber-aurora-a -top-40 left-[8%] h-136 w-176" />
      <div className="cs-cyber-aurora cs-cyber-aurora-b right-[4%] -bottom-40 h-120 w-152" />
      <div className="cs-cyber-aurora cs-cyber-aurora-a top-[45%] left-[55%] h-104 w-lg opacity-60" />

      {/* Dual counter-drifting tactical grids */}
      <div
        className="cs-cyber-grid-layer absolute inset-0 opacity-75"
        style={{
          maskImage:
            'radial-gradient(ellipse 92% 88% at 50% 45%, rgba(0,0,0,0.85) 35%, rgba(0,0,0,0.28) 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 92% 88% at 50% 45%, rgba(0,0,0,0.85) 35%, rgba(0,0,0,0.28) 100%)',
        }}
      />
      <div className="cs-cyber-grid-fine absolute inset-0 opacity-60" />

      {/* Pulsing horizon line behind the hero */}
      <div className="cs-cyber-horizon absolute inset-x-0 top-[38%] h-px" />

      {/* Animated constellation, starfield, data streaks & comets */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Sweeping telemetry scanbeam */}
      <div className="cs-cyber-scanbeam absolute inset-x-0 top-0 h-44" />

      {/* Film grain + vignette finish */}
      <div className="cs-cyber-noise absolute inset-0" />
      <div className="cs-cyber-vignette absolute inset-0" />
    </div>
  );
}
