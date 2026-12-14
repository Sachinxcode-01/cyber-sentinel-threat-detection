# CyberSentinel — Performance Report

## Optimizations Implemented

- **WebGL Viewport Gating (`CyberGlobeScene.tsx`)**: Added `IntersectionObserver` tracking plus `document.visibilityState` pause so offscreen or backgrounded Three.js globe scenes stop active frame updates.
- **Reduced Motion & GSAP Cleanup (`ScanReportView`, `UrlReport`, `PhishingReport`, `ApplicationReport`, `HeroSection`)**: Scoped animations with `gsap.matchMedia()` for `(prefers-reduced-motion: no-preference)`, keeping primary hero headings and CTAs visible (`opacity: 0.72` initial minimum instead of blocking at `0`).
- **SSR Auth Resolution (`SupabaseAuthProvider`)**: Avoided client-only loading skeleton churn on public routes where SSR already passed resolved user state.
- **Build Manifest Hygiene**: Resolved invalid Next.js Route Handler helper export (`src/app/auth/callback/route.ts`) that previously broke webpack route-type checks, and isolated stray `.next-*` artifacts from lint traversal.

## Measured Chromium Production Timing (`next start`, `1440x900`)

Measured directly via Playwright `PerformanceNavigationTiming` and `PerformanceObserver` (`largest-contentful-paint`, `layout-shift`) in local headless Chromium against `next start`:

| Route | DOMContentLoaded | Load Complete | LCP | CLS | Target Status |
|---|---|---|---|---|---|
| `/` (Landing Page) | 1282 ms | 1370 ms | 1336 ms | 0 | LCP <= 2.5s, CLS <= 0.1 Met (Local Chromium) |
| `/dashboard` (Operations Center) | 258 ms | 472 ms | 496 ms | 0 | LCP <= 2.5s, CLS <= 0.1 Met (Local Chromium) |

> **Note**: Measurements reflect warm local Chromium loopback against `next start` (`127.0.0.1`). Hosted CDN/mobile-throttled Lighthouse scores were not measured from this sandbox environment and are not claimed.
