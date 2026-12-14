'use client';

import { useState } from 'react';
import { ChevronDown, FlaskConical } from 'lucide-react';
import { AnimatedCounter } from '@/features/landing/animations/AnimatedCounter';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import {
  METHODOLOGY_STAGES,
  SYNTHETIC_EVALUATION_METRICS,
} from '@/features/landing/content/landing-content';
import { cn } from '@/lib/utils';

export function MethodologySection() {
  const [expandedId, setExpandedId] = useState<string>(METHODOLOGY_STAGES[0]!.id);

  return (
    <section id="methodology" aria-labelledby="methodology-heading" className="py-16 md:py-22">
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="methodology-heading">
          <SectionHeading
            eyebrow="ENGINEERING METHODOLOGY"
            title="A structured approach to cybersecurity assessment."
            description="CyberSentinel is developed through iterative threat modeling, deterministic rule engineering, URL structural parsing, and regression evaluation."
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Expandable Methodology Breakdown */}
          <div className="space-y-2.5 lg:col-span-7">
            {METHODOLOGY_STAGES.map((stage) => {
              const isOpen = expandedId === stage.id;
              return (
                <div key={stage.id} className="cs-card overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? '' : stage.id)}
                    className="flex w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-[#0D1618] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
                  >
                    <div>
                      <span className="cs-mono-meta text-[10.5px] font-medium text-[#19C0BA]">
                        {stage.phase}
                      </span>
                      <h3 className="mt-0.5 text-[14.5px] font-medium text-[#FBFBFB]">
                        {stage.title}
                      </h3>
                    </div>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 shrink-0 text-[#8A9496] transition-transform',
                        isOpen && 'rotate-180 text-[#37E5DB]',
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#142225] bg-[#070E10] px-4 py-3 text-[12.5px] leading-relaxed text-[#B4BEBF]">
                      <p>{stage.summary}</p>
                      <p className="cs-mono-meta mt-2 text-[11px] text-[#37E5DB]">
                        {stage.implementationNote}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right: Verified Synthetic Evaluation Metrics (from docs/EVALUATION.md) */}
          <aside
            aria-label="Synthetic development benchmark results"
            className="cs-card flex flex-col justify-between gap-4 p-5 lg:col-span-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#37E5DB]">
                  <FlaskConical className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                  <span className="cs-mono-meta uppercase tracking-wider">
                    Synthetic Dev Evaluation
                  </span>
                </span>
                <span className="cs-mono-meta rounded border border-[#3F3412] bg-[#211C0A] px-2 py-0.5 text-[10px] text-[#FDE047]">
                  {SYNTHETIC_EVALUATION_METRICS.datasetSize} Synthetic Samples
                </span>
              </div>

              <h3 className="text-[16px] font-medium text-[#FBFBFB]">
                Synthetic Development Benchmark
              </h3>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-[#17282A] bg-[#070E10] p-3">
                  <p className="text-[11px] text-[#8A9496]">Precision</p>
                  <p className="mt-1 text-[20px] font-medium text-[#FBFBFB]">
                    <AnimatedCounter value={1.0} decimals={4} />
                  </p>
                </div>
                <div className="rounded-lg border border-[#17282A] bg-[#070E10] p-3">
                  <p className="text-[11px] text-[#8A9496]">Recall</p>
                  <p className="mt-1 text-[20px] font-medium text-[#FBFBFB]">
                    <AnimatedCounter value={0.9167} decimals={4} />
                  </p>
                </div>
                <div className="rounded-lg border border-[#17282A] bg-[#070E10] p-3">
                  <p className="text-[11px] text-[#8A9496]">F1 Score</p>
                  <p className="mt-1 text-[20px] font-medium text-[#37E5DB]">
                    <AnimatedCounter value={0.9565} decimals={4} />
                  </p>
                </div>
                <div className="rounded-lg border border-[#17282A] bg-[#070E10] p-3">
                  <p className="text-[11px] text-[#8A9496]">False-Positive Rate</p>
                  <p className="mt-1 text-[20px] font-medium text-[#37E5DB]">
                    <AnimatedCounter value={0.0} decimals={4} />
                  </p>
                </div>
              </div>

              <dl className="space-y-1.5 border-t border-[#142225] pt-3 text-[11.5px] text-[#9A9E9F]">
                <div className="flex justify-between">
                  <dt>Evaluation Date</dt>
                  <dd className="cs-mono-meta text-[#E6EBEB]">
                    {SYNTHETIC_EVALUATION_METRICS.evaluationDate}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt>Engine / Rules Version</dt>
                  <dd className="cs-mono-meta text-[#E6EBEB]">
                    {SYNTHETIC_EVALUATION_METRICS.engineVersion}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt>Threat Threshold</dt>
                  <dd className="cs-mono-meta text-[#E6EBEB]">
                    {SYNTHETIC_EVALUATION_METRICS.thresholdRule}
                  </dd>
                </div>
              </dl>
            </div>

            <p className="rounded-lg border border-[#1B2B2E] bg-[#070E10] p-3 text-[11.5px] leading-relaxed text-[#9A9E9F]">
              <strong className="font-medium text-[#E6EBEB]">Methodology Notice:</strong>{' '}
              {SYNTHETIC_EVALUATION_METRICS.datasetScopeNote}
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
