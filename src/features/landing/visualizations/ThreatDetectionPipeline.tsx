'use client';

import { useRef, useState } from 'react';
import { ChevronRight, Cpu } from 'lucide-react';
import { PIPELINE_STAGES } from '@/features/landing/content/landing-content';
import { ensureGsapPlugins, gsap, useGSAP } from '@/features/landing/hooks/use-landing-animation';
import { cn } from '@/lib/utils';

ensureGsapPlugins();

export function ThreatDetectionPipeline() {
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeStage = PIPELINE_STAGES[activeIndex] ?? PIPELINE_STAGES[0]!;

  useGSAP(
    () => {
      const container = containerRef.current;
      if (!container || typeof window === 'undefined' || !window.matchMedia) return;

      const nodes = container.querySelectorAll('[data-pipeline-node]');
      const pulse = container.querySelector('[data-pipeline-pulse]');

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(nodes, {
          y: 12,
          opacity: 0.3,
          duration: 0.38,
          stagger: 0.045,
          ease: 'power2.out',
          immediateRender: false,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: container,
            start: 'top 85%',
            once: true,
          },
        });

        if (pulse) {
          gsap.fromTo(
            pulse,
            { attr: { cx: 16 } },
            {
              attr: { cx: 984 },
              duration: 4.5,
              repeat: -1,
              ease: 'none',
            },
          );
        }
      });

      return () => mm.revert();
    },
    { scope: containerRef },
  );

  return (
    <div ref={containerRef} className="space-y-4">
      {/* Desktop animated SVG pulse rail */}
      <div className="hidden lg:block" aria-hidden="true">
        <svg viewBox="0 0 1000 20" className="h-5 w-full overflow-visible">
          <line
            x1="16"
            y1="10"
            x2="984"
            y2="10"
            stroke="#1C292B"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <circle data-pipeline-pulse cx="16" cy="10" r="3.5" fill="#37E5DB" />
        </svg>
      </div>

      {/* 10-Stage Interactive Pipeline Grid */}
      <div
        role="tablist"
        aria-label="CyberSentinel Threat Assessment Processing Pipeline"
        className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5"
      >
        {PIPELINE_STAGES.map((stage, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={stage.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`pipeline-panel-${stage.id}`}
              data-pipeline-node
              onClick={() => setActiveIndex(idx)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                  e.preventDefault();
                  setActiveIndex((idx + 1) % PIPELINE_STAGES.length);
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  setActiveIndex((idx - 1 + PIPELINE_STAGES.length) % PIPELINE_STAGES.length);
                }
              }}
              className={cn(
                'group flex flex-col justify-between rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                isActive
                  ? 'border-[#19C0BA] bg-[#102426] shadow-[0_0_0_1px_rgba(25,192,186,0.2)]'
                  : 'border-[#1C292B] bg-[#0A1113] hover:border-[#244347] hover:bg-[#0D1618]',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    'cs-mono-meta text-[10.5px] font-medium',
                    isActive ? 'text-[#37E5DB]' : 'text-[#19C0BA]',
                  )}
                >
                  {stage.stepNumber} · {stage.groupLabel}
                </span>
                <ChevronRight
                  className={cn(
                    'h-3.5 w-3.5 transition-transform',
                    isActive ? 'translate-x-0.5 text-[#37E5DB]' : 'text-[#6D7779]',
                  )}
                  aria-hidden="true"
                />
              </div>
              <p className="mt-1.5 text-[13px] font-medium text-[#FBFBFB]">{stage.title}</p>
              <p className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-[#9A9E9F]">
                {stage.summary}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Stage Technical Inspector */}
      <div
        id={`pipeline-panel-${activeStage.id}`}
        role="tabpanel"
        aria-label={activeStage.title}
        className="cs-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Cpu className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
            <span className="cs-mono-meta text-[11px] font-medium text-[#37E5DB]">
              Stage {activeStage.stepNumber} · {activeStage.groupLabel}
            </span>
            <h3 className="text-[14px] font-medium text-[#FBFBFB]">{activeStage.title}</h3>
          </div>
          <p className="text-[12.5px] leading-relaxed text-[#C2CCCC]">{activeStage.summary}</p>
          <p className="text-[12px] text-[#9A9E9F]">{activeStage.technicalDetail}</p>
        </div>

        <div className="shrink-0 rounded-md border border-[#1A2B2E] bg-[#070E10] px-3 py-2">
          <p className="text-[10px] uppercase tracking-wider text-[#8A9496]">Subsystem</p>
          <p className="cs-mono-meta mt-0.5 text-[11px] text-[#37E5DB]">{activeStage.modulePath}</p>
        </div>
      </div>
    </div>
  );
}
