'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { THREAT_CATEGORY_TABS } from '@/features/landing/content/features';
import { SecurityRadarPreview } from '@/features/landing/visualizations/SecurityRadarPreview';
import { cn } from '@/lib/utils';

export function ThreatCategoriesSection() {
  const [activeId, setActiveId] = useState(THREAT_CATEGORY_TABS[0]!.id);
  const activeTab = THREAT_CATEGORY_TABS.find((t) => t.id === activeId) ?? THREAT_CATEGORY_TABS[0]!;

  return (
    <section
      id="threat-categories"
      aria-labelledby="threat-categories-heading"
      className="scroll-mt-20 py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="threat-categories-heading">
          <SectionHeading
            eyebrow="THREAT CATEGORY EXPLORER"
            title="Explore how common digital threats operate."
            description="Switch across six primary fraud and abuse categories to understand defensive warning signs, how CyberSentinel assesses them, and which scanner workspace fits best."
          />
        </div>

        {/* Category Tabs */}
        <div role="tablist" aria-label="Threat categories" className="mb-6 flex flex-wrap gap-2">
          {THREAT_CATEGORY_TABS.map((tab) => {
            const active = tab.id === activeId;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`category-panel-${tab.id}`}
                onClick={() => setActiveId(tab.id)}
                className={cn(
                  'rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-all duration-200 focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none',
                  active
                    ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB] shadow-[0_0_12px_rgba(25,192,186,0.2)]'
                    : 'border-[#1C292B] bg-[#0A1113] text-[#9A9E9F] hover:border-[#244347] hover:text-[#FBFBFB] hover:shadow-[0_0_8px_rgba(25,192,186,0.08)]',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Active Category Details + Radar */}
        <div
          key={activeTab.id}
          id={`category-panel-${activeTab.id}`}
          role="tabpanel"
          aria-label={activeTab.label}
          className="cs-card cs-tab-panel-enter grid grid-cols-1 gap-6 p-5 md:p-6 lg:grid-cols-12"
        >
          <div className="space-y-5 lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#142225] pb-4">
              <div>
                <span className="cs-mono-meta text-[10.5px] tracking-wider text-[#19C0BA] uppercase">
                  Defensive Category Guide
                </span>
                <h3 className="mt-1 text-[20px] font-medium text-[#FBFBFB]">{activeTab.label}</h3>
              </div>
              <Link
                href={activeTab.scannerHref}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#19C0BA] px-3.5 py-1.5 text-[12px] font-medium text-[#020607] transition-colors hover:bg-[#37E5DB]"
              >
                <span>{activeTab.scannerLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-[#172628] bg-[#070E10] p-4">
                <p className="text-[11px] font-medium tracking-wider text-[#8A9496] uppercase">
                  What It Means
                </p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#D2DADB]">
                  {activeTab.meaning}
                </p>
              </div>
              <div className="rounded-lg border border-[#172628] bg-[#070E10] p-4">
                <p className="text-[11px] font-medium tracking-wider text-[#8A9496] uppercase">
                  Why It Matters
                </p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#D2DADB]">
                  {activeTab.whyItMatters}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-[#F97316]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Defensive Warning Signs</span>
                </h4>
                <ul className="space-y-2 text-[12px] leading-relaxed text-[#B4BEBF]">
                  {activeTab.warningSigns.map((sign) => (
                    <li key={sign} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F97316]" />
                      <span>{sign}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-[#37E5DB]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>CyberSentinel Checks</span>
                </h4>
                <ul className="space-y-2 text-[12px] leading-relaxed text-[#B4BEBF]">
                  {activeTab.capabilities.map((cap) => (
                    <li key={cap} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-[#5EEAD4]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Protective Actions</span>
                </h4>
                <ul className="space-y-2 text-[12px] leading-relaxed text-[#B4BEBF]">
                  {activeTab.protectiveActions.map((act) => (
                    <li key={act} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5EEAD4]" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Right: Illustrative Category Signal Profile */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#17282A] bg-[#060D0F] p-4 lg:col-span-4">
            <span className="cs-mono-meta mb-1 rounded border border-[#1E3B3E] bg-[#0B191B] px-2 py-0.5 text-[10px] text-[#37E5DB]">
              Illustrative Vector Profile
            </span>
            <SecurityRadarPreview
              overallScore={String(
                Math.max(
                  activeTab.vectorProfile.phishing,
                  activeTab.vectorProfile.urlDeception,
                  activeTab.vectorProfile.authorityCoercion,
                  activeTab.vectorProfile.maliciousApp,
                  activeTab.vectorProfile.socialEngineering,
                ),
              )}
              subtitle={`${activeTab.label} typical signal emphasis`}
              isIllustrative
              vectorProfile={activeTab.vectorProfile}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
