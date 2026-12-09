'use client';

import { useRef, type ReactNode } from 'react';
import { ensureGsapPlugins, gsap, useGSAP } from '@/features/landing/hooks/use-landing-animation';
import { cn } from '@/lib/utils';

ensureGsapPlugins();

interface TextRevealProps {
  lines: readonly string[];
  as?: 'h1' | 'h2' | 'h3' | 'p';
  className?: string;
  lineClassName?: string;
  delay?: number;
  children?: ReactNode;
}

export function TextReveal({
  lines,
  as: Tag = 'h1',
  className,
  lineClassName,
  delay = 0.06,
}: TextRevealProps) {
  const containerRef = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      if (!containerRef.current || typeof window === 'undefined' || !window.matchMedia) return;
      const lineEls = containerRef.current.querySelectorAll('[data-reveal-line]');
      if (lineEls.length === 0) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(lineEls, {
          y: 14,
          opacity: 0.72,
          duration: 0.42,
          stagger: 0.07,
          delay,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        });
      });

      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [lines.length, delay] },
  );

  return (
    <Tag ref={containerRef} className={cn('overflow-visible', className)}>
      {lines.map((line) => (
        <span key={line} data-reveal-line className={cn('block', lineClassName)}>
          {line}
        </span>
      ))}
    </Tag>
  );
}
