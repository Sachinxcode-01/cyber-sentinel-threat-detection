'use client';

import { useEffect } from 'react';
import type { User } from '@supabase/supabase-js';
import { CommandPalette } from '@/components/ui/command-palette';
import { ScrollProgress } from '@/features/landing/animations/ScrollProgress';
import { LandingFooter } from '@/features/landing/components/LandingFooter';
import { LandingNavbar } from '@/features/landing/components/LandingNavbar';
import { LANDING_NAV_ITEMS } from '@/features/landing/content/landing-content';
import {
  ConsolidatedAdvantagesUseCasesSection,
  ConsolidatedArchitectureAnalyticsSection,
  ConsolidatedAwarenessEmergencySection,
  ConsolidatedCapabilitiesSection,
  ConsolidatedFAQProjectCTASection,
  ConsolidatedProblemPurposeSection,
  ConsolidatedThreatCategoriesSection,
} from '@/features/landing/sections/ConsolidatedSections';
import { HeroSection } from '@/features/landing/sections/HeroSection';
import { HowItWorksSection } from '@/features/landing/sections/HowItWorksSection';
import { InteractiveDemoSection } from '@/features/landing/sections/InteractiveDemoSection';
import { PrivacySecuritySection } from '@/features/landing/sections/PrivacySecuritySection';
import { UsageGuideSection } from '@/features/landing/sections/UsageGuideSection';
import { trackLandingInteraction } from '@/features/landing/services/landing-analytics.service';
import { CookieConsentBanner } from '@/features/legal/components/CookieConsentBanner';
import { DashboardDataProvider } from '@/providers/DashboardDataProvider';
import { SupabaseAuthProvider } from '@/providers/SupabaseAuthProvider';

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

          {/* 12 structured editorial sections */}
          <main id="main-content" className="relative z-10">
            <HeroSection />
            <ConsolidatedThreatCategoriesSection />
            <ConsolidatedProblemPurposeSection />
            <InteractiveDemoSection />
            <ConsolidatedCapabilitiesSection />
            <HowItWorksSection />
            <ConsolidatedArchitectureAnalyticsSection />
            <UsageGuideSection />
            <ConsolidatedAdvantagesUseCasesSection />
            <PrivacySecuritySection />
            <ConsolidatedAwarenessEmergencySection />
            <ConsolidatedFAQProjectCTASection />
          </main>

          <div className="relative z-10">
            <LandingFooter />
          </div>
          <CookieConsentBanner />
          <CommandPalette />
        </div>
      </DashboardDataProvider>
    </SupabaseAuthProvider>
  );
}
