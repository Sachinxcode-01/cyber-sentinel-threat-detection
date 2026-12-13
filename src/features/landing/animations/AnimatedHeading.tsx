'use client';

import { useRef } from 'react';
import { ensureGsapPlugins, gsap, useGSAP } from '@/features/landing/hooks/use-landing-animation';
import { cn } from '@/lib/utils';

ensureGsapPlugins();

interface AnimatedHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  className?: string;
}

export function AnimatedHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  className,
}: AnimatedHeadingProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = containerRef.current;
      if (!el || typeof window === 'undefined' || !window.matchMedia) return;

      const targets = el.querySelectorAll('[data-heading-anim]');
      const line = el.querySelector('[data-heading-rule]');

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(targets, {
          y: 24,
          opacity: 0,
          duration: 0.6,
          stagger: 0.07,
          ease: 'power3.out',
          immediateRender: false,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            once: true,
          },
        });

        if (line) {
          gsap.from(line, {
            scaleX: 0,
            transformOrigin: align === 'center' ? 'center center' : 'left center',
            duration: 0.65,
            delay: 0.15,
            ease: 'power3.out',
            immediateRender: false,
            clearProps: 'transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              once: true,
            },
          });
        }
      });

      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [title, align] },
  );

  return (
    <div
      ref={containerRef}
      className={cn(
        'max-w-3xl',
        align === 'center' && 'mx-auto text-center',
        className,
      )}
    >
      {eyebrow && (
        <p
          data-heading-anim
          className="cs-mono-meta mb-2 text-[11px] font-medium tracking-[0.14em] text-[#19C0BA] uppercase"
        >
          {eyebrow}
        </p>
      )}
      <h2
        data-heading-anim
        className="text-[clamp(1.55rem,2.75vw,2.3rem)] font-medium leading-[1.16] tracking-[-0.025em] text-[#FBFBFB]"
      >
        {title}
      </h2>
      <div
        data-heading-rule
        aria-hidden="true"
        className={cn(
          'mt-3 h-px w-14 bg-linear-to-r from-[#19C0BA] to-transparent',
          align === 'center' && 'mx-auto from-transparent via-[#19C0BA] to-transparent',
        )}
      />
      {description && (
        <p
          data-heading-anim
          className="mt-3 text-[14.5px] leading-relaxed text-[#B4C1C3] sm:text-[15.5px]"
        >
          {description}
        </p>
      )}
    </div>
  );
}
