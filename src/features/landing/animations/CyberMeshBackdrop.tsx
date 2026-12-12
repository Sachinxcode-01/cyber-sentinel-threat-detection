'use client';

import { useEffect, useRef } from 'react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface RainColumn {
  x: number;
  y: number;
  speed: number;
  length: number;
  glyphs: string[];
  glyphTimer: number;
  glyphInterval: number;
}

interface CircuitNode {
  x: number; // 0..1
  y: number; // 0..1
  connections: number[]; // indices into nodes array
  pulsePhase: number;
  size: number;
  accent: boolean;
}

interface SignalPulse {
  fromIdx: number;
  toIdx: number;
  t: number; // 0..1 progress along the edge
  speed: number;
  alpha: number;
}

interface HexCell {
  cx: number;
  cy: number;
  r: number;
  alpha: number;
  glowPhase: number;
  glowSpeed: number;
  active: boolean;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function seededRng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const GLYPH_POOL =
  '01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEF><{}[]!@#$%^&*';

function randomGlyph(rng: () => number) {
  return GLYPH_POOL[Math.floor(rng() * GLYPH_POOL.length)] ?? '0';
}

function buildRainColumns(w: number, h: number): RainColumn[] {
  const rng = seededRng(314159);
  const colW = 18;
  const count = Math.ceil(w / colW);
  return Array.from({ length: count }, (_, i) => {
    const len = 8 + Math.floor(rng() * 20);
    return {
      x: i * colW + rng() * 4,
      y: rng() * h * 1.5 - h * 0.5,
      speed: 0.9 + rng() * 2.2,
      length: len,
      glyphs: Array.from({ length: len }, () => randomGlyph(rng)),
      glyphTimer: 0,
      glyphInterval: 4 + Math.floor(rng() * 8),
    };
  });
}

function buildCircuitNodes(count: number): CircuitNode[] {
  const rng = seededRng(271828);
  const nodes: CircuitNode[] = Array.from({ length: count }, () => ({
    x: 0.04 + rng() * 0.92,
    y: 0.04 + rng() * 0.92,
    connections: [],
    pulsePhase: rng() * Math.PI * 2,
    size: rng() < 0.22 ? 3.5 : 2,
    accent: rng() < 0.3,
  }));

  // Wire each node to its 1-3 nearest neighbours, prefer orthogonal lines
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i]!;
    const dists = nodes
      .map((b, j) => ({ j, d: Math.hypot(b.x - a.x, b.y - a.y) }))
      .filter(({ j }) => j !== i)
      .sort((p, q) => p.d - q.d)
      .slice(0, 2 + Math.floor(rng() * 2));

    for (const { j } of dists) {
      if (!a.connections.includes(j)) a.connections.push(j);
      if (!nodes[j]!.connections.includes(i)) nodes[j]!.connections.push(i);
    }
  }
  return nodes;
}

function buildHexGrid(w: number, h: number): HexCell[] {
  const rng = seededRng(161803);
  const r = w < 768 ? 44 : 60;
  const cells: HexCell[] = [];
  const hStep = r * 1.73;
  const vStep = r * 1.5;
  const cols = Math.ceil(w / hStep) + 2;
  const rows = Math.ceil(h / vStep) + 2;
  for (let row = -1; row < rows; row++) {
    for (let col = -1; col < cols; col++) {
      const cx = col * hStep + (row % 2 === 0 ? 0 : hStep / 2);
      const cy = row * vStep;
      const active = rng() < 0.18;
      cells.push({
        cx,
        cy,
        r,
        alpha: active ? 0.08 + rng() * 0.1 : 0.03 + rng() * 0.03,
        glowPhase: rng() * Math.PI * 2,
        glowSpeed: 0.012 + rng() * 0.025,
        active,
      });
    }
  }
  return cells;
}

// ─── Component ───────────────────────────────────────────────────────────────

/**
 * Full-viewport cyber background:
 * – Matrix-style glyph rain columns (teal + green tones)
 * – Neon hex grid with breathing active cells
 * – Circuit-board node network with traveling signal pulses
 * – Scanline / CRT overlay handled in CSS
 * Pointer-events-none; reduced-motion safe.
 */
export function CyberMeshBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isReduced = () =>
      mq.matches || document.documentElement.getAttribute('data-reduced-motion') === 'true';

    let reduced = isReduced();
    let hidden = document.hidden;
    let width = 0;
    let height = 0;
    let rafId = 0;
    let tick = 0;

    const rngMut = seededRng(99991);

    let rain: RainColumn[] = [];
    let circuitNodes: CircuitNode[] = [];
    let hexCells: HexCell[] = [];
    const signals: SignalPulse[] = [];

    // Spawn a new signal pulse on a random edge
    const spawnSignal = () => {
      const fromIdx = Math.floor(rngMut() * circuitNodes.length);
      const node = circuitNodes[fromIdx];
      if (!node || node.connections.length === 0) return;
      const toIdx = node.connections[Math.floor(rngMut() * node.connections.length)]!;
      signals.push({
        fromIdx,
        toIdx,
        t: 0,
        speed: 0.008 + rngMut() * 0.016,
        alpha: 0.5 + rngMut() * 0.5,
      });
    };

    let signalTimer = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      rain = buildRainColumns(width, height);
      hexCells = buildHexGrid(width, height);
      const nodeCount = width < 768 ? 24 : 48;
      circuitNodes = buildCircuitNodes(nodeCount);

      if (reduced) drawFrame(false);
    };

    // ── Draw hex grid ────────────────────────────────────────────────────────
    const drawHex = (animate: boolean) => {
      ctx.lineWidth = 1;
      for (const cell of hexCells) {
        if (animate) cell.glowPhase += cell.glowSpeed;
        const breath = cell.active ? 0.5 + 0.5 * Math.sin(cell.glowPhase) : 0;
        const alpha = cell.alpha + (cell.active ? breath * 0.12 : 0);
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const angle = (Math.PI / 3) * k - Math.PI / 6;
          const px = cell.cx + cell.r * 0.95 * Math.cos(angle);
          const py = cell.cy + cell.r * 0.95 * Math.sin(angle);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = cell.active
          ? `rgba(55,229,219,${alpha.toFixed(3)})`
          : `rgba(25,192,186,${alpha.toFixed(3)})`;
        ctx.stroke();

        if (cell.active) {
          ctx.fillStyle = `rgba(55,229,219,${(breath * 0.04).toFixed(3)})`;
          ctx.fill();
        }
      }
    };

    // ── Draw circuit nodes & edges ──────────────────────────────────────────
    const drawCircuit = (animate: boolean) => {
      if (animate) {
        for (const n of circuitNodes) n.pulsePhase += 0.025;
        // Advance signals
        for (let i = signals.length - 1; i >= 0; i--) {
          const sig = signals[i]!;
          sig.t += sig.speed;
          if (sig.t >= 1) signals.splice(i, 1);
        }
        // Spawn
        signalTimer++;
        if (signalTimer >= 18) {
          spawnSignal();
          signalTimer = 0;
        }
      }

      // Edges
      ctx.lineWidth = 1;
      for (let i = 0; i < circuitNodes.length; i++) {
        const a = circuitNodes[i]!;
        const ax = a.x * width;
        const ay = a.y * height;
        for (const j of a.connections) {
          if (j <= i) continue; // draw each edge once
          const b = circuitNodes[j]!;
          const bx = b.x * width;
          const by = b.y * height;
          // Right-angle elbow: horizontal then vertical
          const midX = bx;
          const midY = ay;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(midX, midY);
          ctx.lineTo(bx, by);
          ctx.strokeStyle = 'rgba(25,192,186,0.14)';
          ctx.stroke();
        }
      }

      // Signal pulses traveling along edges
      for (const sig of signals) {
        const a = circuitNodes[sig.fromIdx]!;
        const b = circuitNodes[sig.toIdx]!;
        const ax = a.x * width;
        const ay = a.y * height;
        const bx = b.x * width;
        const by = b.y * height;
        // Follow the same elbow path: lerp through two segments
        const elbowX = bx;
        const elbowY = ay;
        const seg1Len = Math.hypot(elbowX - ax, elbowY - ay);
        const seg2Len = Math.hypot(bx - elbowX, by - elbowY);
        const total = seg1Len + seg2Len;
        let px: number, py: number;
        if (total < 1) {
          px = ax; py = ay;
        } else {
          const d = sig.t * total;
          if (d <= seg1Len) {
            const r = d / (seg1Len || 1);
            px = ax + (elbowX - ax) * r;
            py = ay + (elbowY - ay) * r;
          } else {
            const r = (d - seg1Len) / (seg2Len || 1);
            px = elbowX + (bx - elbowX) * r;
            py = elbowY + (by - elbowY) * r;
          }
        }
        const fade = Math.sin(sig.t * Math.PI);
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(132,255,248,${(sig.alpha * fade).toFixed(3)})`;
        ctx.fill();
        // Glow halo
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(55,229,219,${(sig.alpha * fade * 0.25).toFixed(3)})`;
        ctx.fill();
      }

      // Nodes
      for (const node of circuitNodes) {
        const x = node.x * width;
        const y = node.y * height;
        const glow = 0.4 + 0.6 * Math.sin(node.pulsePhase);
        // Outer halo
        ctx.beginPath();
        ctx.arc(x, y, node.size * 3.5, 0, Math.PI * 2);
        ctx.fillStyle = node.accent
          ? `rgba(55,229,219,${(glow * 0.14).toFixed(3)})`
          : `rgba(25,192,186,${(glow * 0.09).toFixed(3)})`;
        ctx.fill();
        // Core dot
        ctx.beginPath();
        ctx.arc(x, y, node.size, 0, Math.PI * 2);
        ctx.fillStyle = node.accent
          ? `rgba(132,255,248,${(0.5 + glow * 0.5).toFixed(3)})`
          : `rgba(55,229,219,${(0.35 + glow * 0.4).toFixed(3)})`;
        ctx.fill();
        // Square bracket decoration on accent nodes
        if (node.accent) {
          const s = node.size * 2.8;
          ctx.strokeStyle = `rgba(55,229,219,${(glow * 0.5).toFixed(3)})`;
          ctx.lineWidth = 1;
          // top-left corner
          ctx.beginPath();
          ctx.moveTo(x - s, y - s + s * 0.4);
          ctx.lineTo(x - s, y - s);
          ctx.lineTo(x - s + s * 0.4, y - s);
          ctx.stroke();
          // bottom-right corner
          ctx.beginPath();
          ctx.moveTo(x + s, y + s - s * 0.4);
          ctx.lineTo(x + s, y + s);
          ctx.lineTo(x + s - s * 0.4, y + s);
          ctx.stroke();
        }
      }
    };

    // ── Draw matrix rain ────────────────────────────────────────────────────
    const drawRain = (animate: boolean) => {
      ctx.font = '13px "Courier New", monospace';
      ctx.textBaseline = 'top';

      for (const col of rain) {
        if (animate) {
          col.y += col.speed;
          col.glyphTimer++;
          if (col.glyphTimer >= col.glyphInterval) {
            col.glyphTimer = 0;
            // Scramble one random glyph in the trail
            const idx = Math.floor(rngMut() * col.glyphs.length);
            col.glyphs[idx] = randomGlyph(rngMut);
          }
          if (col.y - col.length * 14 > height) {
            col.y = -col.length * 14 * rngMut();
          }
        }

        for (let k = 0; k < col.glyphs.length; k++) {
          const gy = col.y - k * 14;
          if (gy < -16 || gy > height + 16) continue;
          const ratio = 1 - k / col.glyphs.length;
          let alpha: number;
          let color: string;
          if (k === 0) {
            // Head: bright white-teal
            alpha = 0.9;
            color = `rgba(220,255,253,${alpha})`;
          } else if (k < 3) {
            // Near-head: vivid teal
            alpha = ratio * 0.75;
            color = `rgba(55,229,219,${alpha.toFixed(3)})`;
          } else {
            // Tail: dim teal-green fade
            alpha = ratio * 0.28;
            color = `rgba(25,192,150,${alpha.toFixed(3)})`;
          }
          ctx.fillStyle = color;
          ctx.fillText(col.glyphs[k]!, col.x, gy);
        }
      }
    };

    // ── Main draw ────────────────────────────────────────────────────────────
    const drawFrame = (animate: boolean) => {
      if (width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);
      if (animate) tick++;

      drawHex(animate);
      drawRain(animate);
      drawCircuit(animate);
    };

    const stopLoop = () => {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    };

    const loop = () => {
      if (reduced || hidden) { rafId = 0; return; }
      drawFrame(true);
      rafId = requestAnimationFrame(loop);
    };

    const syncLoop = () => {
      reduced = isReduced();
      hidden = document.hidden;
      stopLoop();
      drawFrame(false);
      if (!reduced && !hidden) rafId = requestAnimationFrame(loop);
    };

    resize();
    syncLoop();

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', syncLoop);
    mq.addEventListener?.('change', syncLoop);
    const mo = new MutationObserver(syncLoop);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-reduced-motion'] });

    return () => {
      stopLoop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', syncLoop);
      mq.removeEventListener?.('change', syncLoop);
      mo.disconnect();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Deep obsidian base */}
      <div className="absolute inset-0 bg-[#020607]" />

      {/* Radial depth gradient — focal glow behind hero center */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_30%,rgba(14,46,52,0.55)_0%,rgba(2,6,7,0)_68%)]" />

      {/* Corner accent blooms */}
      <div className="cs-cyber-aurora cs-cyber-aurora-a -top-32 left-[6%] h-120 w-160" />
      <div className="cs-cyber-aurora cs-cyber-aurora-b right-[3%] -bottom-32 h-104 w-136" />

      {/* Animated canvas: hex grid + matrix rain + circuit pulses */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-80" />

      {/* Scanline / CRT overlay */}
      <div className="cs-cyber-scanlines absolute inset-0" />

      {/* Sweeping scanbeam */}
      <div className="cs-cyber-scanbeam absolute inset-x-0 top-0 h-48" />

      {/* Vignette */}
      <div className="cs-cyber-vignette absolute inset-0" />

      {/* Film grain */}
      <div className="cs-cyber-noise absolute inset-0" />
    </div>
  );
}
