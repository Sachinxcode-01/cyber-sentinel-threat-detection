# CyberSentinel

**Detect. Defend. Empower.**

CyberSentinel is a modern cybersecurity awareness and threat detection platform designed for a 2027 Computer-Based Project (CBP). It helps the general public, students, professionals, and senior citizens inspect suspicious messages, deceptive URLs, digital arrest scam attempts, and risky mobile applications.

---

## Problem Statement

Online scams—including credential phishing, lookalike URLs, coercive "digital arrest" impersonation calls, and permission-abusive mobile applications—increasingly target non-technical citizens. Existing enterprise SOC dashboards are inaccessible to everyday users, while consumer checkers rarely explain *why* an input is risky.

## Objectives

- Provide an accessible, public-facing Cyber Security Operations Center workspace without mandatory login friction.
- Reconstruct the reference visual precision, density, and dark turquoise operations identity while replacing all branding and metrics with CyberSentinel-specific functionality.
- Enforce strict Phase 01 boundaries: validate and sanitize user submissions locally without storing inputs, probing suspicious links, or fabricating risk scores prior to Phase 02 engine integration.

## Technology Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS v4, customized Radix primitives, Lucide React
- **3D & Visualization:** Three.js, React Three Fiber, React Three Drei, custom GLSL shaders, Recharts, custom SVG visualizations
- **State & Validation:** Zod, Zustand
- **Quality & Testing:** ESLint, Prettier, Vitest, Testing Library, Playwright

## Installation & Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000/dashboard` in your browser.

## Verification Scripts

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
```

## Current Phase Status (Phase 01)

Implemented in Phase 01:
- Original CyberSentinel SVG brand mark, favicon, and manifest
- Centralized design tokens (`src/styles/tokens.css`, `typography.css`, `animations.css`)
- Persistent 68px icon rail sidebar and responsive mobile drawer covering all 13 workspace sections
- Reference-aligned header with filter controls, search, and Sample vs. Empty data mode toggle
- Interactive 3D Three.js dot-matrix globe with GLSL atmosphere shaders, geodesic arcs, and WebGL fallback
- Interactive 6-axis Risk Assessment Radar, Scam Detection Activity charts, Threat Detection Trend bar chart, Detection Sequence timeline, Metric Cards, and Scam Detection Engine coverage bars
- Zod-validated threat scanner input with safe URL defanging and honest Phase 01 pending-engine feedback
- Security headers (`CSP`, `X-Frame-Options`, `nosniff`, `Permissions-Policy`)
- Unit, integration, and Playwright responsive E2E suites

Deferred to later phases (intentionally not implemented in Phase 01):
- Automated threat scoring / ML detection engine (Phase 02)
- Conversational AI Security Assistant backend (Phase 02–03)
- Persistent scan history storage, authentication, and live external threat intelligence feeds

## Project Structure

See [ARCHITECTURE.md](docs/ARCHITECTURE.md) for the complete architecture and folder layout.

## Reference Design Credit

Visual layout and dark-turquoise operations dashboard reference:
- **Cyber Defense Dashboard Design** by **Juice Lab UI/UX Development Agency** — <https://dribbble.com/shots/27622883-Cyber-Defense-Dashboard-Design>
