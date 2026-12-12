'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AnimatedConnection } from '@/features/landing/animations/AnimatedConnection';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { PROJECT_OBJECTIVES } from '@/features/landing/content/landing-content';
import { cn } from '@/lib/utils';

export function ProjectOverviewSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const activeObj = PROJECT_OBJECTIVES[activeIdx] ?? PROJECT_OBJECTIVES[0]!;

  return (
    <section
      id="project-overview"
      aria-labelledby="project-overview-heading"
      className="border-y border-[#111E20] bg-[#04090B]/74 py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="project-overview-heading">
          <SectionHeading
            eyebrow="PURPOSE & CORE OBJECTIVES"
            title="Cybersecurity intelligence designed for everyone."
            description="CyberSentinel is a cybersecurity awareness and threat assessment platform built to help individuals recognize online fraud indicators and make informed digital security decisions through structured rules, URL inspection, risk scoring, and practical recommendations."
          />
        </div>

        {/* Interactive 3-Part Connected Objective Composition */}
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-3 lg:col-span-7">
            <div
              role="tablist"
              aria-label="CyberSentinel core objectives"
              className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-stretch"
            >
              {PROJECT_OBJECTIVES.map((obj, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <div key={obj.id} className="flex items-stretch gap-2">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveIdx(idx)}
                      className={cn(
                        'flex flex-1 flex-col justify-between rounded-xl border p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                        isActive
                          ? 'border-[#19C0BA] bg-[#0E2124] shadow-[0_0_16px_rgba(25,192,186,0.15)]'
                          : 'border-[#1B2B2E] bg-[#091113] hover:border-[#244347] hover:shadow-[0_4px_12px_rgba(25,192,186,0.07)]',
                      )}
                    >
                      <div>
                        <span className="cs-mono-meta text-[11px] font-medium text-[#19C0BA]">
                          {obj.number}
                        </span>
                        <h3 className="mt-1.5 text-[17px] font-medium text-[#FBFBFB]">
                          {obj.title}
                        </h3>
                        <p className="mt-2 text-[12.5px] leading-relaxed text-[#9A9E9F]">
                          {obj.summary}
                        </p>
                      </div>
                      <span className="cs-mono-meta mt-4 text-[10.5px] text-[#37E5DB]">
                        {isActive ? 'Selected' : 'Inspect phase'}
                      </span>
                    </button>

                    {idx < PROJECT_OBJECTIVES.length - 1 && (
                      <div className="hidden items-center sm:flex" aria-hidden="true">
                        <AnimatedConnection orientation="horizontal" active={idx <= activeIdx} className="h-4 w-5" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Detail Panel */}
          <div
            key={activeObj.id}
            role="tabpanel"
            aria-label={activeObj.title}
            className="cs-card cs-tab-panel-enter flex flex-col justify-between p-6 lg:col-span-5"
          >
            <div>
              <p className="cs-mono-meta text-[11px] uppercase tracking-wider text-[#19C0BA]">
                Objective {activeObj.number} · {activeObj.title}
              </p>
              <h3 className="mt-2 text-[19px] font-medium text-[#FBFBFB]">
                {activeObj.summary}
              </h3>
              <p className="mt-3 text-[13.5px] leading-relaxed text-[#B4BEBF]">
                {activeObj.detail}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#142225] pt-4">
              <span className="text-[11.5px] text-[#8A9496]">Available in guest mode</span>
              <Link
                href={activeObj.href}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#37E5DB] hover:underline"
              >
                <span>{activeObj.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
