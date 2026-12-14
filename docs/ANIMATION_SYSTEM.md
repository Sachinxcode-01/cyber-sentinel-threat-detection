# Landing Page Animation System (Phase 06.2)

## Engineering Principles

1. **GSAP + `@gsap/react` (`useGSAP`)**: All GSAP timelines and ScrollTrigger instances are created inside `useGSAP(..., { scope })` via `ensureGsapPlugins()` (`src/features/landing/hooks/use-landing-animation.ts`) so unmount cleanup is automatic and no duplicate plugin registrations occur.
2. **Reduced-Motion Compliance**: Every GSAP animation wraps its motion setup inside `gsap.matchMedia()` checking `(prefers-reduced-motion: no-preference)`. `useReducedMotion()` also tracks `html[data-reduced-motion='true']` and `prefers-reduced-motion: reduce`.
3. **Non-Blocking & Crawl-Safe Content**: Headings and below-the-fold sections remain readable in SSR HTML (`immediateRender: false`, `clearProps: 'transform,opacity'`) and never block interaction behind preloaders or hijack browser scrolling.
4. **GPU & Document Visibility**: `CyberGlobeScene` pauses frame updates when `document.hidden` is `true` and limits WebGL pixel ratio (`dpr={[1, 1.75]}`). `MagneticButton` activates only for fine desktop pointers (`e.pointerType === 'mouse'`) when reduced motion is off.

## Reusable Animation Components

- `ScrollProgress`: Top hairline progress bar driven by `requestAnimationFrame`-throttled scroll calculations (`useScrollProgress`).
- `TextReveal`: Line-by-line hero heading entrance with fast reveal (`0.48s`) and immediate reduced-motion fallback.
- `ScrollReveal`: Scoped ScrollTrigger fade-and-rise reveal (`yOffset = 14px`) for section containers.
- `AnimatedHeading`: Eyebrow, `<h2>`, and hairline rule reveal on section entry.
- `StaggerGroup`: Staggered entrance for card grids (`:scope > [data-stagger-item]`).
- `AnimatedCounter`: Numeric tweening reserved strictly for verified synthetic evaluation metrics (`docs/EVALUATION.md`).
- `MagneticButton`: Subtle pointer translation (`strength = 0.18`) without layout-bound shifts.
- `AnimatedConnection`: SVG dashed connector with moving turquoise pulse dot (`data-pulse-dot`).


## Phase 09.1 Globe & Viewport Lifecycle Additions

- **Offscreen Viewport Pause (`CyberGlobeScene.tsx`)**: Added `IntersectionObserver` detection (`isInViewport`) alongside `document.visibilityState` so offscreen Three.js frames pause outside the viewport.
- **Interactive Globe Controls (`CyberGlobe.tsx`, `CyberGlobeCanvas.tsx`)**: Added accessible pause/resume, zoom in/out, camera reset, and illustrative arc toggle buttons.
- **Zero-Block Hero & Report Animations**: `HeroSection` preserves initial `opacity: 0.72` visibility without hiding primary CTAs behind reveal delays.
