# CyberSentinel

**Detect. Defend. Empower.**

CyberSentinel is a modern cybersecurity awareness and threat detection platform designed for a 2027 Computer-Based Project (CBP). It helps the general public, students, professionals, and senior citizens inspect suspicious messages, deceptive URLs, digital arrest scam attempts, and risky mobile applications with explainable indicator scoring.

---

## Problem Statement

Online scams—including credential phishing, lookalike URLs, coercive "digital arrest" impersonation calls, and permission-abusive mobile applications—increasingly target non-technical citizens. Existing enterprise SOC dashboards are inaccessible to everyday users, while consumer checkers rarely explain *why* an input is risky.

## Technology Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS v4, Radix primitives, Lucide React
- **3D, Charts & Motion:** Three.js, React Three Fiber, React Three Drei, Recharts, custom SVG visualizations, GSAP (`@gsap/react`)
- **Detection & Security:** Pure TypeScript heuristic detection engine, `tldts` public-suffix domain parser, Zod validation
- **State:** Zustand (in-memory transient session store — zero persistent storage of raw inputs)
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

## Current Phase Status (Phase 02)

Implemented in Phase 01 & Phase 02:
- **Reference-Locked UI & 3D Operations Center:** Persistent 68px icon rail, header filters, interactive 3D Three.js dotted-continent globe, 6-axis Risk Radar, Scam Detection Activity charts, Threat Detection Trend, Detection Sequence, and Scam Detection Engine panels.
- **Deterministic Threat Detection Engine (`src/core/`):**
  - Safe text normalization (NFKC, zero-width stripping, confusable homoglyphs, HTML-neutralization) with accurate original-text offset mapping.
  - Bounded URL extraction & `tldts`-powered structural analysis (Punycode, IP hosts, userinfo `@`, brand lookalikes, shorteners, `.apk` links, dangerous schemes, query param redaction) with **zero remote fetching**.
  - Context-aware detectors for Phishing, Deceptive URLs, Digital Arrest coercion, Malicious App indicators, and Social Engineering—distinguishing protective reminders and news reports from active threats.
  - Explainable risk scoring (`0–100`) with signal-group deduplication, caps, contextual combination modifiers, and prioritized safety recommendations.
- **Unified Scanner & Threat Analysis Report:** Compact dashboard scanner + dedicated `/scan` and `/scan/[mode]` report views with GSAP `RiskGauge`, `HighlightedContent` (React-safe text spans, never `dangerouslySetInnerHTML`), defanged non-clickable `UrlDetails`, and `LimitationsPanel`.
- **Live Session Integration & Validated API:** Volatile in-memory session store (`session-scan.store.ts`) driving live dashboard metrics, `/history`, and `/analytics`, alongside an isolated illustrative `Sample Data` demo mode and rate-limited `POST /api/scan` + `GET /api/health` endpoints.

Intentionally deferred to later phases:
- Live external URL reputation / WHOIS / threat-intel APIs
- Binary APK / malware sandbox analysis
- Conversational AI Security Assistant (Phase 03)
- Authentication and persistent cloud scan history

## Documentation

- [ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [DETECTION_ENGINE.md](docs/DETECTION_ENGINE.md)
- [SCORING_METHODOLOGY.md](docs/SCORING_METHODOLOGY.md)
- [API.md](docs/API.md)
- [SECURITY.md](docs/SECURITY.md)
- [TESTING.md](docs/TESTING.md)
- [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)
- [DESIGN_REFERENCE.md](docs/DESIGN_REFERENCE.md)
- [DESIGN_SKILLS.md](docs/DESIGN_SKILLS.md)

## Reference Design Credit

Visual layout and dark-turquoise operations dashboard reference:
- **Cyber Defense Dashboard Design** by **Juice Lab UI/UX Development Agency** — <https://dribbble.com/shots/27622883-Cyber-Defense-Dashboard-Design>
