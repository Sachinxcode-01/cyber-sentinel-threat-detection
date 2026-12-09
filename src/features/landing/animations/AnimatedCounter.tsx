'use client';

import { useRef } from 'react';
import { ensureGsapPlugins, gsap, useGSAP } from '@/features/landing/hooks/use-landing-animation';
import { cn } from '@/lib/utils';

ensureGsapPlugins();

interface AnimatedCounterProps {
  value: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  className?: string;
}

export function AnimatedCounter({
  value,
  decimals = 0,
  suffix = '',
  prefix = '',
  className,
}: AnimatedCounterProps) {
  const spanRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = spanRef.current;
      if (!el || typeof window === 'undefined' || !window.matchMedia) return;

      const format = (num: number) =>
        `${prefix}${num.toLocaleString('en-US', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })}${suffix}`;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: reduce)', () => {
        el.textContent = format(value);
      });
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const state = { val: 0 };
        gsap.to(state, {
          val: value,
          duration: 0.8,
          ease: 'power2.out',
          immediateRender: false,
          scrollTrigger: {
            trigger: el,
            start: 'top 92%',
            once: true,
          },
          onUpdate: () => {
            if (spanRef.current) {
              spanRef.current.textContent = format(state.val);
            }
          },
        });
      });

      return () => mm.revert();
    },
    { scope: spanRef, dependencies: [value, decimals, suffix, prefix] },
  );

  return (
    <span ref={spanRef} className={cn('cs-mono-meta tabular-nums', className)}>
      {prefix}
      {value.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}
