'use client';

import { useRef, type ReactNode } from 'react';
import { ensureGsapPlugins, gsap, useGSAP } from '@/features/landing/hooks/use-landing-animation';
import { cn } from '@/lib/utils';

ensureGsapPlugins();

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  yOffset?: number;
  duration?: number;
  delay?: number;
  /** Reveal direction: 'up' (default), 'down', 'left', 'right' */
  from?: 'up' | 'down' | 'left' | 'right';
}

export function ScrollReveal({
  children,
  className,
  yOffset = 36,
  duration = 0.72,
  delay = 0,
  from = 'up',
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || typeof window === 'undefined' || !window.matchMedia) return;

      const fromVars: gsap.TweenVars = {
        opacity: 0,
        duration,
        delay,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true,
        },
      };

      if (from === 'up') { fromVars.y = yOffset; fromVars.scale = 0.97; }
      else if (from === 'down') { fromVars.y = -yOffset; }
      else if (from === 'left') { fromVars.x = -yOffset; }
      else if (from === 'right') { fromVars.x = yOffset; }

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(el, fromVars);
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: [yOffset, duration, delay, from] },
  );

  return (
    <div ref={ref} className={cn(className)}>
      {children}
    </div>
  );
}
