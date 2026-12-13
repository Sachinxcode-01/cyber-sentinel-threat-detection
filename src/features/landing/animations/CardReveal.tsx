'use client';

import { useRef, type ReactNode } from 'react';
import { ensureGsapPlugins, gsap, useGSAP } from '@/features/landing/hooks/use-landing-animation';
import { cn } from '@/lib/utils';

ensureGsapPlugins();

interface CardRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** data attribute to mark this as a stagger child when inside StaggerGroup */
  asStaggerItem?: boolean;
}

/**
 * Wraps a card in a scroll-triggered reveal:
 * fades in from below with a slight scale & blur clearing.
 * Also adds the CSS hover classes for the glow-border shimmer effect.
 */
export function CardReveal({ children, className, delay = 0, asStaggerItem }: CardRevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || typeof window === 'undefined' || !window.matchMedia) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(el, {
          y: 44,
          opacity: 0,
          scale: 0.95,
          filter: 'blur(4px)',
          duration: 0.7,
          delay,
          ease: 'power3.out',
          immediateRender: false,
          clearProps: 'transform,opacity,filter',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
          },
        });
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: [delay] },
  );

  return (
    <div
      ref={ref}
      data-stagger-item={asStaggerItem ? '' : undefined}
      className={cn('cs-card-animated', className)}
    >
      {children}
    </div>
  );
}
