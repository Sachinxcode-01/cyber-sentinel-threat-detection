'use client';

import { useRef } from 'react';
import { ensureGsapPlugins, gsap, useGSAP } from '@/features/landing/hooks/use-landing-animation';

ensureGsapPlugins();

interface AnimatedConnectionProps {
  orientation?: 'horizontal' | 'vertical';
  active?: boolean;
  className?: string;
}

export function AnimatedConnection({
  orientation = 'horizontal',
  active = true,
  className,
}: AnimatedConnectionProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      const svg = svgRef.current;
      if (!svg || !active || typeof window === 'undefined' || !window.matchMedia) return;
      const pulse = svg.querySelector('[data-pulse-dot]');
      if (!pulse) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (orientation === 'horizontal') {
          gsap.fromTo(
            pulse,
            { attr: { cx: 4 } },
            { attr: { cx: 44 }, duration: 1.8, repeat: -1, ease: 'power1.inOut' },
          );
        } else {
          gsap.fromTo(
            pulse,
            { attr: { cy: 4 } },
            { attr: { cy: 36 }, duration: 1.8, repeat: -1, ease: 'power1.inOut' },
          );
        }
      });

      return () => mm.revert();
    },
    { scope: svgRef, dependencies: [orientation, active] },
  );

  if (orientation === 'vertical') {
    return (
      <svg
        ref={svgRef}
        viewBox="0 0 16 40"
        className={className ?? 'h-8 w-4'}
        aria-hidden="true"
      >
        <line
          x1="8"
          y1="2"
          x2="8"
          y2="38"
          stroke={active ? '#19C0BA' : '#1C292B'}
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
        {active && <circle data-pulse-dot cx="8" cy="20" r="2.5" fill="#37E5DB" />}
      </svg>
    );
  }

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 48 16"
      className={className ?? 'h-4 w-10'}
      aria-hidden="true"
    >
      <line
        x1="2"
        y1="8"
        x2="46"
        y2="8"
        stroke={active ? '#19C0BA' : '#1C292B'}
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      {active && <circle data-pulse-dot cx="24" cy="8" r="2.5" fill="#37E5DB" />}
    </svg>
  );
}
