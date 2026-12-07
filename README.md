# CyberSentinel

**Detect. Defend. Empower.**

CyberSentinel is a modern cybersecurity awareness and intelligent threat detection platform designed for a 2027 Computer-Based Project (CBP). It helps citizens, students, professionals, and senior citizens inspect suspicious messages, deceptive URLs, digital arrest scam attempts, and risky mobile applications with explainable scoring and optional consented threat intelligence.

---

## Technology Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS v4, Radix primitives, Lucide React
- **3D, Charts & Motion:** Three.js, React Three Fiber, React Three Drei, Recharts, GSAP (`@gsap/react`), Motion
- **URL & Security Core:** Pure TypeScript URL parser (WHATWG + `tldts`), canonical IPv4/IPv6 classifier, UTS #39 inspired Unicode homograph analyzer, brand impersonation heuristics, SSRF protection, Zod validation
- **Optional Threat Intelligence:** Provider-independent adapter layer supporting Google Safe Browsing API v5 (hash-prefix) and abuse.ch URLhaus (read-only) with per-lookup consent and HMAC memory caching
- **State:** Zustand (volatile in-memory session store — zero persistent storage of raw submissions)
- **Quality & Testing:** ESLint, Prettier, Vitest, Testing Library, Playwright

## Installation & Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000/dashboard` in your browser. Optional external threat intelligence integrations are disabled by default; local analysis works out of the box with no API keys.

## Verification Scripts

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
```

## Phase 01 – Phase 03 Status

- **Phase 01 (Operations Center & Visual Shell):** Reference-locked near-black & turquoise dashboard, 3D Three.js dotted-continent globe, Recharts & SVG visualizations, responsive navigation.
- **Phase 02 (Local Heuristic Detection Engine):** Multi-category local detection for Phishing, Digital Arrest, Malicious Apps, and Social Engineering with React-safe text highlighting and explainable risk scoring.
- **Phase 03 (Advanced URL Analysis & Optional Threat Intelligence):**
  - Dedicated `/scan/url` **URL Security Scanner** with interactive **URL Anatomy** visualization, **Domain & IP Inspection** (including alternate decimal/hex/octal/IPv6 encodings), **Brand Impersonation Heuristics** (`src/data/trusted-domains/`), **Unicode & Homograph Inspection**, **Query Parameter Redaction**, and sanitized JSON export.
  - Dedicated `/intelligence` **Threat Intelligence Dashboard** showing genuine provider configuration status, consented session analytics, sanitized activity logs, and explicit scope/limitations.
  - Secure `POST /api/reputation` endpoint with explicit consent enforcement, SSRF & sensitive-URL filtering, bounded HMAC caching, rate limiting, and zero direct fetching of user-submitted URLs.

## Documentation

- [ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [URL_ANALYSIS.md](docs/URL_ANALYSIS.md)
- [THREAT_INTELLIGENCE.md](docs/THREAT_INTELLIGENCE.md)
- [PROVIDER_INTEGRATION.md](docs/PROVIDER_INTEGRATION.md)
- [PRIVACY.md](docs/PRIVACY.md)
- [SECURITY.md](docs/SECURITY.md)
- [API.md](docs/API.md)
- [SCORING_METHODOLOGY.md](docs/SCORING_METHODOLOGY.md)
- [DETECTION_ENGINE.md](docs/DETECTION_ENGINE.md)
- [TESTING.md](docs/TESTING.md)
- [DESIGN_SKILLS.md](docs/DESIGN_SKILLS.md)

## Reference Design Credit

Visual layout and dark-turquoise operations dashboard reference:
- **Cyber Defense Dashboard Design** by **Juice Lab UI/UX Development Agency** — <https://dribbble.com/shots/27622883-Cyber-Defense-Dashboard-Design>
