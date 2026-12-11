'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, LayoutGrid, ScanSearch, ShieldCheck } from 'lucide-react';
import { TextReveal } from '@/features/landing/animations/TextReveal';
import { LandingCTA } from '@/features/landing/components/LandingCTA';
import { ensureGsapPlugins, gsap, useGSAP } from '@/features/landing/hooks/use-landing-animation';
import { trackLandingInteraction } from '@/features/landing/services/landing-analytics.service';
import { HeroCyberGlobe } from '@/features/landing/visualizations/HeroCyberGlobe';

ensureGsapPlugins();

const HERO_HEADLINE_LINES = ['Detect Threats.', 'Prevent Scams.', 'Stay Secure.'] as const;

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = sectionRef.current;
      if (!el || typeof window === 'undefined' || !window.matchMedia) return;

      const labelEl = el.querySelector('[data-hero-eyebrow]');
      const copyEls = el.querySelectorAll('[data-hero-copy]');
      const visualEl = el.querySelector('[data-hero-visual]');

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
        if (labelEl) {
          tl.from(labelEl, {
            y: 10,
            opacity: 0.72,
            duration: 0.32,
            clearProps: 'transform,opacity',
          });
        }
        if (copyEls.length > 0) {
          tl.from(
            copyEls,
            {
              y: 10,
              opacity: 0.72,
              duration: 0.36,
              stagger: 0.05,
              clearProps: 'transform,opacity',
            },
            '-=0.12',
          );
        }
        if (visualEl) {
          tl.from(
            visualEl,
            { scale: 0.985, opacity: 0.72, duration: 0.48, clearProps: 'transform,opacity' },
            '-=0.28',
          );
        }
      });

      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  return (
    <section
      id="hero"
      ref={sectionRef}
      aria-labelledby="hero-heading"
      className="relative scroll-mt-20 overflow-hidden border-b border-[#111E20] bg-[#020607]/55 pt-10 pb-14 md:pt-14 md:pb-20"
    >
      {/* Subtle atmospheric petroleum radial gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_70%_35%,rgba(18,57,70,0.34)_0%,rgba(2,6,7,0)_72%)]"
      />
      {/* Hero-local aurora glows layered over the global cyber backdrop */}
      <div
        aria-hidden="true"
        className="cs-cyber-aurora cs-cyber-aurora-a -top-24 right-[6%] h-96 w-136"
      />
      <div
        aria-hidden="true"
        className="cs-cyber-aurora cs-cyber-aurora-b -bottom-16 left-[2%] h-80 w-112 opacity-70"
      />
      {/* Blend the hero into the animated backdrop of the sections below */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#020607]/80"
      />

      <div className="relative z-10 mx-auto grid max-w-340 grid-cols-1 items-center gap-10 px-4 md:px-8 lg:grid-cols-12 lg:gap-8">
        {/* Left: Editorial Copy & CTAs */}
        <div className="lg:col-span-6">
          <div
            data-hero-eyebrow
            className="mb-4 inline-flex items-center gap-2 rounded-md border border-[#1B3538] bg-[#081315] px-3 py-1 text-[11px] font-medium text-[#37E5DB]"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
            <span className="cs-mono-meta tracking-wide uppercase">
              CyberSentinel · Explainable Threat Intelligence
            </span>
          </div>

          <div id="hero-heading">
            <TextReveal
              as="h1"
              lines={HERO_HEADLINE_LINES}
              className="pb-1 text-[clamp(2.15rem,4.6vw,3.75rem)] leading-[1.14] font-medium tracking-[-0.03em] text-[#FBFBFB]"
              lineClassName="last:text-[#37E5DB]"
            />
          </div>

          <p
            data-hero-copy
            className="mt-4 text-[17px] leading-snug font-medium text-[#DDE5E6] sm:text-[19px]"
          >
            Your intelligent first line of defense against digital fraud.
          </p>

          <p
            data-hero-copy
            className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-[#B4C1C3] sm:text-[15.5px]"
          >
            CyberSentinel helps you identify suspicious messages, deceptive website links, phishing
            attempts, digital arrest scams and potentially risky applications through explainable
            cybersecurity assessments.
          </p>

          <p data-hero-copy className="mt-2.5 text-[14px] font-medium text-[#D2DCDF]">
            Understand the warning signs before taking action.
          </p>

          {/* Primary & Secondary CTAs */}
          <div data-hero-copy className="mt-7 flex flex-wrap items-center gap-3">
            <LandingCTA
              href="/scan"
              label="Scan a Threat"
              variant="primary"
              event="hero_scan_clicked"
              eventMeta={{ source: 'hero_primary' }}
              icon={<ScanSearch className="h-4 w-4" aria-hidden="true" />}
              className="px-5 py-2.5 text-[13.5px]"
            />
            <LandingCTA
              href="/dashboard"
              label="Explore Dashboard"
              variant="secondary"
              event="dashboard_clicked"
              eventMeta={{ source: 'hero_secondary' }}
              icon={<LayoutGrid className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />}
              className="px-5 py-2.5 text-[13.5px]"
            />
            <a
              href="#interactive-demo"
              onClick={() => trackLandingInteraction('demo_started', { source: 'hero_jump' })}
              className="inline-flex min-h-10 items-center gap-1.5 px-2 text-[13px] font-medium text-[#37E5DB] transition-colors hover:text-[#84FFF8] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
            >
              <span>Try live demo below</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          {/* Honest Supporting Microcopy */}
          <p
            data-hero-copy
            className="mt-5 border-l-2 border-[#19C0BA]/60 pl-3 text-[12px] leading-relaxed text-[#8A9496]"
          >
            Privacy-first analysis. Explainable results. No mandatory account required for basic
            scanning.
          </p>

          <div
            data-hero-copy
            className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#142225] pt-4 text-[11.5px] text-[#9A9E9F]"
          >
            <span>Local deterministic engine</span>
            <span aria-hidden="true" className="text-[#233B3E]">
              ·
            </span>
            <span>Zero-fetch URL inspection</span>
            <span aria-hidden="true" className="text-[#233B3E]">
              ·
            </span>
            <Link href="/emergency" className="text-[#FCA5A5] hover:underline">
              Emergency Help (India 1930)
            </Link>
          </div>
        </div>

        {/* Right: Reused Interactive 3D Globe Visualization */}
        <div data-hero-visual className="lg:col-span-6">
          <HeroCyberGlobe />
        </div>
      </div>
    </section>
  );
}
