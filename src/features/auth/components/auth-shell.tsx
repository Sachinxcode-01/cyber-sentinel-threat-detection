'use client';

import { useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';
import { CyberGlobeFallback } from '@/components/globe/CyberGlobeFallback';
import { RouteProgressBar } from '@/components/motion/RouteProgressBar';

gsap.registerPlugin(useGSAP);

interface AuthShellProps {
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
}

export function AuthShell({
  children,
  backHref = '/dashboard',
  backLabel = 'Back to Operations Center',
}: AuthShellProps) {
  const shellRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!shellRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.cs-auth-reveal',
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.34,
            stagger: 0.08,
            ease: 'power2.out',
            clearProps: 'transform',
          },
        );
      });
      return () => mm.revert();
    },
    { scope: shellRef },
  );

  return (
    <div
      ref={shellRef}
      className="relative flex min-h-dvh w-full flex-col bg-[#020607] text-[#FBFBFB]"
    >
      <RouteProgressBar />
      {/* Subtle cybersecurity background grid & restrained turquoise atmospheric glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(circle at 22% 28%, rgba(25, 192, 186, 0.08), transparent 46%), linear-gradient(to right, rgba(28, 41, 43, 0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(28, 41, 43, 0.22) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 48px 48px, 48px 48px',
        }}
      />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 md:px-8">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-md border border-[#1C292B] bg-[#0B1113]/90 px-2.5 py-1 text-[11px] text-[#B8C0C1] transition-colors hover:border-[#19C0BA] hover:text-[#FBFBFB]"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#19C0BA]" aria-hidden="true" />
          <span>Guest Scanner Always Available</span>
        </Link>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-4 md:px-8 md:py-8">
        <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Desktop Brand & Telemetry Context Column */}
          <section
            aria-label="CyberSentinel platform overview"
            className="cs-auth-reveal hidden lg:col-span-6 lg:flex lg:flex-col lg:justify-between"
          >
            <div className="space-y-4">
              <div className="inline-flex items-center gap-3">
                <CyberSentinelLogo size={36} aria-hidden="true" />
                <div>
                  <p className="text-[16px] font-semibold tracking-tight text-[#FBFBFB]">
                    CyberSentinel
                  </p>
                  <p className="text-[11.5px] text-[#8A9496]">
                    Detect. Defend. Empower.
                  </p>
                </div>
              </div>

              <h2 className="cs-text-rise max-w-md text-[26px] font-medium leading-tight tracking-tight text-[#FBFBFB]">
                Intelligent defense against phishing, deceptive URLs, and digital arrest scams.
              </h2>
              <div
                aria-hidden="true"
                className="cs-rule-draw h-px w-12 bg-linear-to-r from-[#19C0BA] to-transparent"
              />

              <p className="max-w-md text-[13px] leading-relaxed text-[#9A9E9F]">
                Sign in to manage your personal security workspace, store redacted threat scan
                summaries under Row Level Security, and configure privacy preferences.
              </p>
            </div>

            <div className="cs-card relative my-6 h-67.5 overflow-hidden p-3">
              <div className="pointer-events-none absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-md border border-[#17282A] bg-[#060D0F]/90 px-2.5 py-0.5 text-[10px] text-[#9AC8C9]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2CE0D6]" aria-hidden="true" />
                <span>Threat Telemetry Topology · Privacy-First Workspace</span>
              </div>
              <CyberGlobeFallback />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[9px] border border-[#182628] bg-[#091012]/90 p-3">
                <div className="mb-1 flex items-center gap-1.5 text-[11.5px] font-medium text-[#E6EBEB]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                  <span>Redacted Sync Only</span>
                </div>
                <p className="text-[11px] leading-relaxed text-[#8A9496]">
                  OTPs, tokens, and raw credentials are scrubbed before any summary is saved.
                </p>
              </div>
              <div className="rounded-[9px] border border-[#182628] bg-[#091012]/90 p-3">
                <div className="mb-1 flex items-center gap-1.5 text-[11.5px] font-medium text-[#E6EBEB]">
                  <Lock className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                  <span>Isolated Account Data</span>
                </div>
                <p className="text-[11px] leading-relaxed text-[#8A9496]">
                  PostgreSQL Row Level Security isolates profiles, preferences, and scan history.
                </p>
              </div>
            </div>
          </section>

          {/* Primary Authentication Form Column */}
          <section className="cs-auth-reveal mx-auto w-full max-w-md lg:col-span-6 lg:max-w-115">
            <div className="mb-4 flex items-center gap-2.5 lg:hidden">
              <CyberSentinelLogo size={28} aria-hidden="true" />
              <div>
                <p className="text-[14px] font-semibold tracking-tight text-[#FBFBFB]">
                  CyberSentinel
                </p>
                <p className="text-[10.5px] text-[#8A9496]">Detect. Defend. Empower.</p>
              </div>
            </div>
            {children}
          </section>
        </div>
      </main>
    </div>
  );
}
