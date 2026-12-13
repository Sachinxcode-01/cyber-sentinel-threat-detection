'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpenCheck, ScanSearch, ShieldCheck, Users } from 'lucide-react';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { AUDIENCE_USE_CASES } from '@/features/landing/content/use-cases';
import { cn } from '@/lib/utils';

export function UseCasesSection() {
  const [selectedId, setSelectedId] = useState(AUDIENCE_USE_CASES[0]!.id);
  const active =
    AUDIENCE_USE_CASES.find((item) => item.id === selectedId) ?? AUDIENCE_USE_CASES[0]!;

  return (
    <section
      id="use-cases"
      aria-labelledby="use-cases-heading"
      className="border-y border-[#111E20] bg-[#04090B]/74 py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="use-cases-heading">
          <SectionHeading
            eyebrow="AUDIENCE USE CASES"
            title="Who can use CyberSentinel?"
            description="Select an audience group to view typical online fraud concerns, the most relevant scanner workspace, recommended safety actions, and educational guides."
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Audience Selector Cards */}
          <div
            role="tablist"
            aria-label="Target user groups"
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-6"
          >
            {AUDIENCE_USE_CASES.map((item) => {
              const selected = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`audience-panel-${item.id}`}
                  onClick={() => setSelectedId(item.id)}
                  className={cn(
                    'rounded-xl border p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                    selected
                      ? 'border-[#19C0BA] bg-[#0E2124] shadow-[0_0_16px_rgba(25,192,186,0.15)]'
                      : 'border-[#1B2B2E] bg-[#081012] hover:border-[#244347] hover:bg-[#0C1719] hover:shadow-[0_4px_16px_rgba(25,192,186,0.07)]',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-medium text-[#FBFBFB]">{item.label}</span>
                    <Users
                      className={cn('h-4 w-4', selected ? 'text-[#37E5DB]' : 'text-[#6D7779]')}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1.5 text-[12px] leading-snug text-[#9A9E9F]">{item.tagline}</p>
                </button>
              );
            })}
          </div>

          {/* Dynamic Audience Detail Panel */}
          <div
            key={active.id}
            id={`audience-panel-${active.id}`}
            role="tabpanel"
            aria-label={active.label}
            className="cs-card cs-tab-panel-enter flex flex-col justify-between gap-5 p-6 lg:col-span-6"
          >
            <div className="space-y-4">
              <div>
                <span className="cs-mono-meta text-[10.5px] uppercase tracking-wider text-[#19C0BA]">
                  Selected Audience · {active.label}
                </span>
                <h3 className="mt-1 text-[20px] font-medium text-[#FBFBFB]">{active.tagline}</h3>
              </div>

              <div className="rounded-lg border border-[#17282A] bg-[#060D0F] p-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#8A9496]">
                  Typical Security Concern
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#DDE5E6]">
                  {active.typicalConcern}
                </p>
              </div>

              <div className="rounded-lg border border-[#17282A] bg-[#060D0F] p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[#19C0BA]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Recommended Protective Action</span>
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#C5D0D1]">
                  {active.recommendedAction}
                </p>
              </div>

              <p className="text-[12px] text-[#9A9E9F]">{active.exampleScenario}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-[#142225] pt-4">
              <Link
                href={active.relevantScannerHref}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#19C0BA] px-3.5 py-1.5 text-[12px] font-medium text-[#020607] transition-colors hover:bg-[#37E5DB]"
              >
                <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{active.relevantScannerLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href={active.educationalResourceHref}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3.5 py-1.5 text-[12px] font-medium text-[#E6EBEB] hover:border-[#19C0BA] hover:text-[#37E5DB]"
              >
                <BookOpenCheck className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                <span>{active.educationalResourceLabel}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
