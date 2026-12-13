'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  LayoutGrid,
  Link2,
  Pause,
  Play,
  Radar,
  ScanSearch,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ScrollReveal } from '@/features/landing/animations/ScrollReveal';
import { LandingCTA } from '@/features/landing/components/LandingCTA';
import { useReducedMotion } from '@/features/landing/hooks/use-reduced-motion';

const WALKTHROUGH_HIGHLIGHTS = [
  {
    id: 'url-anatomy',
    icon: Link2,
    text: 'Defanged URL anatomy (WHATWG + tldts + UTS #39) with zero remote probing.',
  },
  {
    id: 'evidence-spans',
    icon: ShieldCheck,
    text: 'Plain-text evidence highlighting for authority impersonation and escrow UPI coercion.',
  },
  {
    id: 'risk-index',
    icon: Radar,
    text: 'Deduplicated 0–100 risk index paired with a 6-axis threat vector radar.',
  },
] as const;

export function PlatformShowcaseSection() {
  const reducedMotion = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(!reducedMotion);
  const [isMuted, setIsMuted] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (reducedMotion) {
      video.pause();
      return;
    }

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  }, [reducedMotion]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (video) {
      video.muted = nextMuted;
    }
  };

  return (
    <section
      id="platform-showcase"
      aria-labelledby="platform-showcase-heading"
      className="scroll-mt-20 py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: Concise technical overview + direct CTAs */}
          <ScrollReveal className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-md border border-[#1B3538] bg-[#081315] px-3 py-1 text-[11px] font-medium text-[#37E5DB]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#37E5DB]" aria-hidden="true" />
              <span className="cs-mono-meta tracking-wide uppercase">
                Platform Walkthrough · 30s Loop
              </span>
            </div>

            <h2
              id="platform-showcase-heading"
              className="mt-4 text-[clamp(1.65rem,3vw,2.35rem)] leading-[1.18] font-medium tracking-tight text-[#FBFBFB]"
            >
              See the local detection engine in action.
            </h2>

            <p className="mt-3.5 text-[14.5px] leading-relaxed text-[#B4C1C3] sm:text-[15px]">
              Watch a complete end-to-end assessment pass—from pasting a suspicious notice inside
              the operations console to isolating deceptive indicators and rendering a sanitized
              report—all locally in your browser.
            </p>

            <ul className="mt-5 space-y-3">
              {WALKTHROUGH_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.id}
                    className="flex items-start gap-3 rounded-lg border border-[#142326] bg-[#071012] px-3.5 py-2.5 text-[13px] leading-snug text-[#D4DCDD]"
                  >
                    <Icon
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]"
                      aria-hidden="true"
                    />
                    <span>{item.text}</span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <LandingCTA
                href="/scan"
                label="Open Unified Scanner"
                variant="primary"
                icon={<ScanSearch className="h-4 w-4" aria-hidden="true" />}
                event="hero_scan_clicked"
                eventMeta={{ placement: 'platform_showcase' }}
              />
              <LandingCTA
                href="/dashboard"
                label="Operations Center"
                variant="secondary"
                icon={<LayoutGrid className="h-4 w-4" aria-hidden="true" />}
                event="dashboard_clicked"
                eventMeta={{ placement: 'platform_showcase' }}
              />
              <a
                href="#interactive-demo"
                className="inline-flex items-center gap-1.5 px-2 py-2 text-[12.5px] font-medium text-[#37E5DB] transition-colors hover:text-[#FBFBFB]"
              >
                <span>Try interactive demo below</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </ScrollReveal>

          {/* Right: Continuous looping 16:9 showcase video in native telemetry frame */}
          <ScrollReveal delay={0.08} className="lg:col-span-7">
            <div className="cs-card overflow-hidden rounded-2xl border border-[#193033] bg-[#060D0F] p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.48)]">
              <div className="mb-2 flex items-center justify-between gap-3 px-2 pt-0.5">
                <div className="flex items-center gap-2 text-[11px] text-[#9EB0B3]">
                  <span
                    className={`h-2 w-2 rounded-full ${isPlaying ? 'bg-[#37E5DB]' : 'bg-[#647477]'}`}
                    aria-hidden="true"
                  />
                  <span className="cs-mono-meta tracking-wide uppercase">
                    CyberSentinel Showcase · 1080p
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={togglePlayback}
                    aria-label={isPlaying ? 'Pause walkthrough video' : 'Play walkthrough video'}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#1A2F32] bg-[#0A1517] px-2.5 py-1 text-[11px] font-medium text-[#DCE5E6] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3 w-3" aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" aria-hidden="true" />
                        <span>Play</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute walkthrough audio' : 'Mute walkthrough audio'}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#1A2F32] bg-[#0A1517] px-2.5 py-1 text-[11px] font-medium text-[#DCE5E6] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
                  >
                    {isMuted ? (
                      <>
                        <VolumeX className="h-3 w-3" aria-hidden="true" />
                        <span>Unmute</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3 w-3 text-[#37E5DB]" aria-hidden="true" />
                        <span>Sound On</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <video
                ref={videoRef}
                src="/videos/cybersentinel-showcase.mp4"
                poster="/videos/cybersentinel-poster.jpg"
                autoPlay={!reducedMotion}
                loop
                muted={isMuted}
                playsInline
                preload="metadata"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                aria-label="CyberSentinel walkthrough demonstrating scanner input, defanged URL anatomy, plain-text evidence highlighting, 0 to 100 risk scoring, and six local threat surfaces"
                className="aspect-video w-full rounded-xl border border-[#112124] bg-[#020607] object-cover"
              />
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
