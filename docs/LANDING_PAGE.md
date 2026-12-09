# CyberSentinel Landing Page Architecture (Phase 06.2)

## Overview

The public root route (`/`, `src/app/page.tsx`) serves as CyberSentinel's product storytelling, threat-awareness, and interactive demonstration landing page while preserving:

- OAuth callback query parameter forwarding (`code`, `error`, `error_description`, `next` -> `/auth/callback`)
- `/dashboard` (`src/app/(workspace)/dashboard/page.tsx`) as the Operations Center workspace
- All existing authentication, scanner, analytics, history, settings, and legal routes without redesign

## Design Lock

All landing page components strictly inherit the centralized design tokens in `src/styles/tokens.css`, `src/styles/typography.css`, and `src/styles/animations.css`:

- **Canvas & Surfaces:** `#020607`, `#04090B`, `#0B1113`, `#0E1719`
- **Primary & Supporting Accents:** `#19C0BA`, `#37E5DB`, `#123946`
- **Borders:** `1px` `#1C292B` / `#1E3B3E` with restrained `8px`–`12px` radius
- **Typography:** `Geist` (`--font-geist-sans`) and `Geist Mono` (`--font-geist-mono`) with `tabular-nums`

## Folder Structure (`src/features/landing/`)

- `components/`: `LandingPage.tsx`, `LandingNavbar.tsx`, `LandingFooter.tsx`, `SectionHeading.tsx`, `SectionDivider.tsx`, `LandingCTA.tsx`
- `sections/`: `HeroSection.tsx`, `ThreatOverviewSection.tsx`, `ProblemSection.tsx`, `ProjectOverviewSection.tsx`, `InteractiveDemoSection.tsx`, `HowItWorksSection.tsx`, `FeaturesSection.tsx`, `DetectionEngineSection.tsx`, `SecurityAnalyticsSection.tsx`, `RiskScoreExplainerSection.tsx`, `ThreatCategoriesSection.tsx`, `UsageGuideSection.tsx`, `AdvantagesSection.tsx`, `UseCasesSection.tsx`, `PrivacySecuritySection.tsx`, `TechnologyStackSection.tsx`, `MethodologySection.tsx`, `AwarenessSection.tsx`, `EmergencySection.tsx`, `FAQSection.tsx`, `AboutProjectSection.tsx`, `FinalCTASection.tsx`
- `visualizations/`: `HeroCyberGlobe.tsx`, `ThreatDetectionPipeline.tsx`, `InteractiveRiskGauge.tsx`, `SecurityRadarPreview.tsx`, `ThreatDistributionChart.tsx`, `DetectionActivityChart.tsx`, `SecurityArchitectureDiagram.tsx`
- `animations/`: `ScrollProgress.tsx`, `TextReveal.tsx`, `ScrollReveal.tsx`, `AnimatedHeading.tsx`, `StaggerGroup.tsx`, `AnimatedCounter.tsx`, `MagneticButton.tsx`, `AnimatedConnection.tsx`
- `content/`: `landing-content.ts`, `features.ts`, `advantages.ts`, `use-cases.ts`, `technology-stack.ts`, `official-resources.ts`, `faq.ts`
- `hooks/`: `use-landing-animation.ts`, `use-scroll-progress.ts`, `use-reduced-motion.ts`
- `services/`: `landing-analytics.service.ts`
- `schemas/` & `types/`: Zod input/filter validation and TypeScript domain interfaces

## Reused Application Infrastructure

- **Globe & Backdrop:** `CyberGlobe`, `CyberGlobeCanvas`, `CyberGlobeFallback`, `ParticleFieldBackdrop`
- **Detection & Scoring:** `analyzeThreat()` (`src/core/detection/engine.ts`), `RISK_LEVEL_THRESHOLDS` (`src/core/scoring/risk-levels.ts`), `SCANNER_MAX_LENGTH` / `SCANNER_MIN_LENGTH`
- **Charts & Risk UI:** `RiskGauge`, `RiskBadge`, `RiskAssessmentRadar`, `ScamActivityChart`, `ThreatDetectionTrendChart`, `DetectionSequenceChart`, `DetectionEnginePanel`, `MetricCard`
- **State, Auth & Compliance:** `DashboardDataProvider`, `SupabaseAuthProvider`, `AccountMenu`, `CookieConsentBanner`, `useSessionScanStore`, `useWorkspaceStore`, `trackEvent()`
