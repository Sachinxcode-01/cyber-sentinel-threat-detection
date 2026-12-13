'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import type { User } from '@supabase/supabase-js';
import { CookieConsentBanner } from '@/features/legal/components/CookieConsentBanner';
import { ScrollProgress } from '@/features/landing/animations/ScrollProgress';
import { LandingFooter } from '@/features/landing/components/LandingFooter';
import { LandingNavbar } from '@/features/landing/components/LandingNavbar';
import { SectionDivider } from '@/features/landing/components/SectionDivider';
import { LANDING_NAV_ITEMS } from '@/features/landing/content/landing-content';
import { AboutProjectSection } from '@/features/landing/sections/AboutProjectSection';
import { AdvantagesSection } from '@/features/landing/sections/AdvantagesSection';
import { AwarenessSection } from '@/features/landing/sections/AwarenessSection';
import { DetectionEngineSection } from '@/features/landing/sections/DetectionEngineSection';
import { EmergencySection } from '@/features/landing/sections/EmergencySection';
import { FAQSection } from '@/features/landing/sections/FAQSection';
import { FeaturesSection } from '@/features/landing/sections/FeaturesSection';
import { FinalCTASection } from '@/features/landing/sections/FinalCTASection';
import { HeroSection } from '@/features/landing/sections/HeroSection';
import { HowItWorksSection } from '@/features/landing/sections/HowItWorksSection';
import { InteractiveDemoSection } from '@/features/landing/sections/InteractiveDemoSection';
import { MethodologySection } from '@/features/landing/sections/MethodologySection';
import { PlatformShowcaseSection } from '@/features/landing/sections/PlatformShowcaseSection';
import { PrivacySecuritySection } from '@/features/landing/sections/PrivacySecuritySection';
import { ProblemSection } from '@/features/landing/sections/ProblemSection';
import { ProjectOverviewSection } from '@/features/landing/sections/ProjectOverviewSection';
import { RiskScoreExplainerSection } from '@/features/landing/sections/RiskScoreExplainerSection';
import { TechnologyStackSection } from '@/features/landing/sections/TechnologyStackSection';
import { ThreatCategoriesSection } from '@/features/landing/sections/ThreatCategoriesSection';
import { ThreatOverviewSection } from '@/features/landing/sections/ThreatOverviewSection';
import { UsageGuideSection } from '@/features/landing/sections/UsageGuideSection';
import { UseCasesSection } from '@/features/landing/sections/UseCasesSection';
import { trackLandingInteraction } from '@/features/landing/services/landing-analytics.service';
import { DashboardDataProvider } from '@/providers/DashboardDataProvider';
import { SupabaseAuthProvider } from '@/providers/SupabaseAuthProvider';

const SecurityAnalyticsSection = dynamic(() =>
  import('@/features/landing/sections/SecurityAnalyticsSection').then(
    (mod) => mod.SecurityAnalyticsSection,
  ),
);

const NAV_SECTION_IDS = LANDING_NAV_ITEMS.map((i) => i.sectionId).filter(
  (id): id is string => Boolean(id),
);

interface LandingPageProps {
  initialUser?: User | null;
}

export function LandingPage({ initialUser = null }: LandingPageProps) {
  useEffect(() => {
    trackLandingInteraction('landing_view', { route: '/' });
  }, []);

  return (
    <SupabaseAuthProvider initialUser={initialUser}>
      <DashboardDataProvider>
        <div className="relative min-h-dvh overflow-x-clip bg-[#020607] text-[#FBFBFB]">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#19C0BA] focus:px-4 focus:py-2 focus:text-[13px] focus:font-medium focus:text-[#020607]"
          >
            Skip to main content
          </a>

          <ScrollProgress sectionIds={NAV_SECTION_IDS} />
          <LandingNavbar />

          <main id="main-content" className="relative z-10">
            <HeroSection />
            <ThreatOverviewSection />
            <ProblemSection />
            <ProjectOverviewSection />
            <PlatformShowcaseSection />
            <InteractiveDemoSection />
            <HowItWorksSection />
            <FeaturesSection />
            <DetectionEngineSection />
            <SecurityAnalyticsSection />
            <RiskScoreExplainerSection />
            <ThreatCategoriesSection />
            <UsageGuideSection />
            <AdvantagesSection />
            <UseCasesSection />
            <PrivacySecuritySection />
            <TechnologyStackSection />
            <MethodologySection />
            <AwarenessSection />
            <SectionDivider />
            <EmergencySection />
            <FAQSection />
            <AboutProjectSection />
            <FinalCTASection />
          </main>

          <div className="relative z-10">
            <LandingFooter />
          </div>
          <CookieConsentBanner />
        </div>
      </DashboardDataProvider>
    </SupabaseAuthProvider>
  );
}
