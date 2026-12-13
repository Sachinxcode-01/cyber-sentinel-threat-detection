'use client';

import { useRef, type ReactNode } from 'react';
import { ensureGsapPlugins, gsap, useGSAP } from '@/features/landing/hooks/use-landing-animation';
import { cn } from '@/lib/utils';

ensureGsapPlugins();

interface StaggerGroupProps {
  children: ReactNode;
  className?: string;
  stagger?: number;
  yOffset?: number;
  duration?: number;
}

export function StaggerGroup({
  children,
  className,
  stagger = 0.075,
  yOffset = 40,
  duration = 0.68,
}: StaggerGroupProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = containerRef.current;
      if (!el || typeof window === 'undefined' || !window.matchMedia) return;
      const items = el.querySelectorAll(':scope > [data-stagger-item]');
      if (items.length === 0) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(items, {
          y: yOffset,
          opacity: 0,
          scale: 0.96,
          duration,
          stagger,
          ease: 'power3.out',
          immediateRender: false,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            once: true,
          },
        });
      });
      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [stagger, yOffset, duration] },
  );

  return (
    <div ref={containerRef} className={cn(className)}>
      {children}
    </div>
  );
}
