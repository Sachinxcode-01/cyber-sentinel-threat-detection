'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { ChevronDown, Code2, Cpu, FlaskConical, PlayCircle, Radar, BarChart3 } from 'lucide-react';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { AboutProjectSection } from '@/features/landing/sections/AboutProjectSection';
import { AdvantagesSection } from '@/features/landing/sections/AdvantagesSection';
import { AwarenessSection } from '@/features/landing/sections/AwarenessSection';
import { DetectionEngineSection } from '@/features/landing/sections/DetectionEngineSection';
import { EmergencySection } from '@/features/landing/sections/EmergencySection';
import { FAQSection } from '@/features/landing/sections/FAQSection';
import { FeaturesSection } from '@/features/landing/sections/FeaturesSection';
import { FinalCTASection } from '@/features/landing/sections/FinalCTASection';
import { MethodologySection } from '@/features/landing/sections/MethodologySection';
import { PlatformShowcaseSection } from '@/features/landing/sections/PlatformShowcaseSection';
import { ProblemSection } from '@/features/landing/sections/ProblemSection';
import { ProjectOverviewSection } from '@/features/landing/sections/ProjectOverviewSection';
import { RiskScoreExplainerSection } from '@/features/landing/sections/RiskScoreExplainerSection';
import { TechnologyStackSection } from '@/features/landing/sections/TechnologyStackSection';
import { ThreatCategoriesSection } from '@/features/landing/sections/ThreatCategoriesSection';
import { ThreatOverviewSection } from '@/features/landing/sections/ThreatOverviewSection';
import { UseCasesSection } from '@/features/landing/sections/UseCasesSection';
import { cn } from '@/lib/utils';

const SecurityAnalyticsSection = dynamic(() =>
  import('@/features/landing/sections/SecurityAnalyticsSection').then(
    (mod) => mod.SecurityAnalyticsSection,
  ),
);

/**
 * 02. Supported Threat Categories (Quick Coverage Strip + Interactive Explorer)
 */
export function ConsolidatedThreatCategoriesSection() {
  return (
    <section aria-label="Supported threat categories and explorer">
      <ThreatOverviewSection />
      <ThreatCategoriesSection />
    </section>
  );
}

/**
 * 03. Problem Statement & Project Purpose
 */
export function ConsolidatedProblemPurposeSection() {
  return (
    <section aria-label="Problem statement and project purpose">
      <ProblemSection />
      <ProjectOverviewSection />
    </section>
  );
}

/**
 * 05. Core Product Capabilities + Expandable Walkthrough Video
 */
export function ConsolidatedCapabilitiesSection() {
  const [showWalkthrough, setShowWalkthrough] = useState(false);

  return (
    <section aria-label="Core product capabilities">
      <FeaturesSection />
      <div className="mx-auto max-w-340 px-4 pb-12 md:px-8">
        <div className="cs-card overflow-hidden">
          <button
            type="button"
            aria-expanded={showWalkthrough}
            onClick={() => setShowWalkthrough((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[#0D1618] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          >
            <div className="flex items-center gap-3">
              <PlayCircle className="h-5 w-5 shrink-0 text-[#37E5DB]" aria-hidden="true" />
              <div>
                <p className="text-[14px] font-medium text-[#FBFBFB]">
                  Interactive Platform Walkthrough (30-Second Video Preview)
                </p>
                <p className="text-[12px] text-[#9A9E9F]">
                  Watch an end-to-end local threat assessment inside the Operations Center.
                </p>
              </div>
            </div>
            <ChevronDown
              className={cn(
                'h-4 w-4 shrink-0 text-[#8A9496] transition-transform duration-200',
                showWalkthrough && 'rotate-180 text-[#37E5DB]',
              )}
              aria-hidden="true"
            />
          </button>

          {showWalkthrough && (
            <div className="border-t border-[#142225]">
              <PlatformShowcaseSection />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

type ArchitectureTab = 'analytics' | 'architecture' | 'scoring' | 'stack';

const ARCH_TABS: ReadonlyArray<{ id: ArchitectureTab; label: string; icon: typeof BarChart3 }> = [
  { id: 'analytics', label: 'Session & Sample Analytics', icon: BarChart3 },
  { id: 'architecture', label: 'Detection Architecture', icon: Cpu },
  { id: 'scoring', label: 'Risk Scoring Scale', icon: Radar },
  { id: 'stack', label: 'Engineering Stack', icon: Code2 },
];

/**
 * 07. Technical Architecture, Scoring & Analytics (Unified Tabbed Workspace)
 */
export function ConsolidatedArchitectureAnalyticsSection() {
  const [activeTab, setActiveTab] = useState<ArchitectureTab>('analytics');

  return (
    <section
      id="technology-stack"
      aria-labelledby="tech-analytics-heading"
      className="scroll-mt-20 border-y border-[#111E20] bg-[#04090B]/74 py-14 md:py-20"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="tech-analytics-heading">
          <SectionHeading
            eyebrow="ARCHITECTURE & ANALYTICS"
            title="Transparent engineering, scoring, and telemetry."
            description="Switch across live session analytics, the layered local-first detection architecture, the 0–100 risk band explainer, and verified repository technologies."
          />
        </div>

        <div
          role="tablist"
          aria-label="Architecture and analytics views"
          className="mb-6 flex flex-wrap gap-2"
        >
          {ARCH_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                  active
                    ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                    : 'border-[#1C292B] bg-[#0A1113] text-[#9A9E9F] hover:border-[#244347] hover:text-[#FBFBFB]',
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="cs-tab-panel-enter" key={activeTab}>
          {activeTab === 'analytics' && <SecurityAnalyticsSection />}
          {activeTab === 'architecture' && <DetectionEngineSection />}
          {activeTab === 'scoring' && <RiskScoreExplainerSection />}
          {activeTab === 'stack' && <TechnologyStackSection />}
        </div>
      </div>
    </section>
  );
}

/**
 * 09. Advantages & Practical Use Cases
 */
export function ConsolidatedAdvantagesUseCasesSection() {
  const [showAdvantages, setShowAdvantages] = useState(false);

  return (
    <section aria-label="Use cases and design advantages">
      <UseCasesSection />
      <div className="mx-auto max-w-340 px-4 pt-4 pb-12 md:px-8">
        <div className="cs-card overflow-hidden">
          <button
            type="button"
            aria-expanded={showAdvantages}
            onClick={() => setShowAdvantages((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[#0D1618] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          >
            <div>
              <p className="text-[14px] font-medium text-[#FBFBFB]">
                Explore All 10 Platform Design Advantages
              </p>
              <p className="text-[12px] text-[#9A9E9F]">
                Privacy-first defaults, explainable scoring, zero-fetch URL inspection, and responsive access.
              </p>
            </div>
            <ChevronDown
              className={cn(
                'h-4 w-4 shrink-0 text-[#8A9496] transition-transform duration-200',
                showAdvantages && 'rotate-180 text-[#37E5DB]',
              )}
              aria-hidden="true"
            />
          </button>

          {showAdvantages && (
            <div className="border-t border-[#142225]">
              <AdvantagesSection />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * 11. Awareness & Emergency Assistance
 */
export function ConsolidatedAwarenessEmergencySection() {
  return (
    <section aria-label="Cybersecurity awareness and emergency assistance">
      <AwarenessSection />
      <EmergencySection />
    </section>
  );
}

/**
 * 12. FAQ, Methodology & Project Context, and Final CTA
 */
export function ConsolidatedFAQProjectCTASection() {
  const [showEngineeringNotes, setShowEngineeringNotes] = useState(false);

  return (
    <section aria-label="FAQ, project information, and final call to action">
      <FAQSection />

      <div className="mx-auto max-w-340 px-4 py-10 md:px-8">
        <div className="cs-card overflow-hidden">
          <button
            type="button"
            aria-expanded={showEngineeringNotes}
            onClick={() => setShowEngineeringNotes((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[#0D1618] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          >
            <div className="flex items-center gap-3">
              <FlaskConical className="h-5 w-5 shrink-0 text-[#19C0BA]" aria-hidden="true" />
              <div>
                <p className="text-[14px] font-medium text-[#FBFBFB]">
                  Project Background, Methodology &amp; Synthetic Evaluation Notes
                </p>
                <p className="text-[12px] text-[#9A9E9F]">
                  Academic Computer-Based Project (CBP) scope, limitations, and synthetic dataset benchmark.
                </p>
              </div>
            </div>
            <ChevronDown
              className={cn(
                'h-4 w-4 shrink-0 text-[#8A9496] transition-transform duration-200',
                showEngineeringNotes && 'rotate-180 text-[#37E5DB]',
              )}
              aria-hidden="true"
            />
          </button>

          {showEngineeringNotes && (
            <div className="border-t border-[#142225]">
              <MethodologySection />
              <AboutProjectSection />
            </div>
          )}
        </div>
      </div>

      <FinalCTASection />
    </section>
  );
}
