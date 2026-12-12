<!-- markdownlint-disable MD033 MD041 -->
<p align="center">
  <img src="public/branding/banner.png" alt="CyberSentinel — Cyber Security Operations Center Banner" width="100%" />
</p>

<div align="center">
  <img src="public/logo.png" alt="CyberSentinel Logo" width="88" height="88" />
  <h1>CyberSentinel</h1>
  <p><strong>Detect. Defend. Empower.</strong></p>
  <p>
    A modern cybersecurity awareness, URL security analysis, and explainable threat-detection platform built for a <strong>2027 Computer-Based Project (CBP)</strong>.
  </p>
  <p>
    <strong>Live Demo:</strong>
    <a href="https://cyber-sentinel-threat-detection.vercel.app/">https://cyber-sentinel-threat-detection.vercel.app/</a>
  </p>
  <p>
    <a href="#overview">Overview</a> &bull;
    <a href="#phase-01--phase-03-capabilities">Capabilities</a> &bull;
    <a href="#workspace-routes">Routes</a> &bull;
    <a href="#api-endpoints">API</a> &bull;
    <a href="#getting-started">Getting Started</a> &bull;
    <a href="#verification-scripts">Verification</a> &bull;
    <a href="#project-structure">Architecture</a> &bull;
    <a href="#security--privacy">Security &amp; Privacy</a> &bull;
    <a href="#documentation">Documentation</a>
  </p>
</div>
<!-- markdownlint-enable MD033 MD041 -->

---

## Overview

**CyberSentinel** (`v0.4.0`) helps everyday citizens, students, working professionals, and senior citizens inspect suspicious emails, SMS messages, WhatsApp chats, deceptive URLs, coercive **"digital arrest"** impersonation attempts, and risky mobile applications with transparent, indicator-based risk scoring (`0–100`) and optional, explicitly consented threat intelligence.

### Problem Statement

Online scams—including credential phishing, lookalike domains, fraudulent law-enforcement video-call coercion, and permission-abusive mobile applications—increasingly target non-technical users. Enterprise SOC dashboards are inaccessible to the public, while basic consumer link checkers rarely explain *why* an input is risky.

---

## Phase 01 – Phase 03 Capabilities

- **Phase 01 — Operations Center & Visual Shell:**
  - Dark-obsidian and turquoise operations interface (`#020607` / `#19C0BA` / `#37E5DB`) with persistent desktop icon rail (`AppSidebar`) and responsive mobile navigation.
  - Interactive 3D Three.js dotted-continent globe (`public/geo/world-land-dots.json`) with custom GLSL atmosphere shaders, geodesic arcs, and SVG fallback (`CyberGlobeFallback`).
  - Analytical visualizations (`RiskAssessmentRadar`, `ScamActivityChart`, `ThreatDetectionTrendChart`, `DetectionSequenceChart`, `MetricCard`, `DetectionEnginePanel`) supporting live session data and isolated `Sample Data` demo mode.
- **Phase 02 — Local Heuristic Detection Engine (`src/core/`):**
  - Deterministic, pure-TypeScript detection across **Phishing**, **Deceptive URLs**, **Digital Arrest**, **Application Risk**, and **Social Engineering** with entity and financial-verifier checks.
  - Context-aware false-positive guards distinguishing protective advisories (e.g., *"Never share your OTP"*) and news bulletins from active threats.
  - Explainable `0–100` risk scoring (`low`, `caution`, `suspicious`, `high`, `critical`) with React-safe `HighlightedContent` (never `dangerouslySetInnerHTML`), defanged URLs, GSAP `RiskGauge`, and prioritized safety actions.
- **Phase 03 — Advanced URL Analysis, Consented Threat Intelligence & Compliance:**
  - Dedicated `/scan/url` **URL Security Scanner** with **URL Anatomy** breakdown, WHATWG + `tldts` public-suffix parsing, canonical IPv4/IPv6 inspection (decimal, hex, octal, IPv4-mapped IPv6), UTS #39-inspired Unicode/Punycode homograph inspection, brand impersonation heuristics (`src/data/trusted-domains/`), query parameter redaction, and sanitized JSON report export.
  - Dedicated `/intelligence` **Threat Intelligence Dashboard** displaying provider configuration status, consented lookup controls (`IntelligenceConsent`), sanitized activity logs, and explicit scope limitations.
  - Secure `POST /api/reputation` endpoint with explicit per-lookup consent enforcement, SSRF & sensitive-URL filtering, bounded HMAC-SHA256 TTL caching, rate limiting, and zero direct fetching of user-submitted URLs.
  - Live telemetry feed integration (`GET /api/telemetry`), emergency helpline guidance (`1930` / `cybercrime.gov.in`), and dedicated `/legal`, `/privacy`, `/terms`, and `/contact` pages.

## Phase 09 Capabilities — Personal Cybersecurity Workspace

- **Personal Scan History (`/history`):** Authenticated users save assessment summaries to a cloud-synced PostgreSQL history store. Supports filter by scanner type, risk level, assessment status, and bookmark state; full-text search; bulk delete and delete-all; inline rename; bookmark toggle; collection assignment; and paginated sorted views. Cloud sync is opt-in via the Privacy Centre — guests cannot accidentally save data.
- **Threat Collections (`/collections`):** Organize related assessments into named collections. Create, rename, delete, and browse collection detail pages. Add individual assessments to collections directly from the history row. Cross-user scan references are blocked at the RLS policy level.
- **Personal Analytics (`/personal-analytics`):** Date-ranged analytics derived exclusively from the authenticated user's saved assessments: total count, high-risk and critical counts, average heuristic score, most common threat category, activity area chart, risk distribution doughnut, threat category bar chart, and scanner type breakdown.
- **Assessment Comparison (`/history/compare`):** Side-by-side comparison of 2–3 saved assessments, accessible from individual scan detail pages or by selecting history rows.
- **Privacy Centre (`/settings/privacy`):** Data overview (total saved assessments, bookmarks, collections), cloud history opt-in toggle, configurable retention period (7 / 30 / 90 / 365 days / until manually deleted), account data export, and delete-all history with confirmation.
- **Database Migration `006`:** Extends `scan_history` with `scanner_type`, `title`, `assessment_status`, `is_bookmarked`, `expires_at`, and `updated_at`; adds performance indexes; extends `user_preferences` with retention/history columns; creates `threat_collections` and `collection_items` tables with full RLS; adds retention cleanup function.

---

## Phase 08 Capabilities — Visual Security (OCR, QR & Camera)

- **Visual Threat Scanner (`/scan/image`):** Select screenshots (drag-and-drop, browse, or clipboard paste) and extract text with browser-local **Tesseract.js OCR** (English, Hindi, Kannada — self-hosted under `/ocr`). Extracted text is reviewable/correctable, then analyzed by the same centralized detection and scoring engine; matched evidence highlights on the image where OCR regions map reliably. Manual brightness/contrast/rotation/threshold enhancement with exact coordinate transforms; failed recognition is reported as **inconclusive**, never as a low-risk score.
- **Multi-Image Incident Analysis:** Several related screenshots are processed sequentially with per-image provenance; duplicate findings are deduplicated before scoring so repeats cannot inflate risk.
- **QR Security Inspector (`/scan/qr`):** Decode QR codes from images, pasted images, live camera frames (explicit Start Camera only; microphone disabled; route-scoped `Permissions-Policy`), or manual content using ZXing (+ native BarcodeDetector where supported). Payloads are classified (URL, UPI payment, Wi-Fi, contact, email, telephone, SMS, deep link) and **remain inert** — nothing auto-opens, launches, dials, messages, joins, or pays. Website payloads run through the Phase 03 structural analyzer; UPI payloads get inert, unverified-payee inspection with refund-scam warnings; dangerous schemes (`javascript:`, `data:`, `intent:`…) are flagged.
- **Privacy:** Images, OCR text, and camera frames never leave the browser. Sanitized JSON exports exclude raw images and unredacted payloads; URLs are defanged. See `docs/VISUAL_SECURITY.md`, `docs/OCR_ENGINE.md`, `docs/QR_SECURITY.md`, `docs/IMAGE_PRIVACY.md`, `docs/CAMERA_SECURITY.md`.

---

## Workspace Routes

Navigating to `/` automatically redirects to `/dashboard`.

| Route | Section | Purpose |
| :--- | :--- | :--- |
| `/dashboard` | **Overview** | Operations center dashboard with 3D globe, metrics, charts, and compact scanner |
| `/scan` | **Unified Scanner** | Multi-category threat scanner and explainable risk analysis report |
| `/scan/phishing` | **Phishing Detection** | Multi-channel contextual phishing workspace, evidence inspector & manipulation radar |
| `/scan/email` | **Email Security** | Safe RFC 5322 header, sender, reported SPF/DKIM/DMARC, `.eml`, and attachment metadata inspection |
| `/scan/sms` | **SMS Fraud Detector** | Indian-context smishing detection (KYC, electricity, FASTag, delivery, UPI lures) |
| `/scan/whatsapp` | **WhatsApp & Messaging** | Task/job scams, VIP investment groups, family impersonation, and remote-support lures |
| `/scan/url` | **URL Scanner** | Deep structural domain, IP, Unicode homograph, and brand-impersonation analysis |
| `/scan/digital-arrest` | **Digital Arrest Detection** | Detect authority impersonation, arrest threats, and video-call isolation scams |
| `/scan/application` | **Application Security Inspector** | Local APK static & AXML inspection, permission combos, certificate metadata, SHA-256 & optional hash reputation |
| `/scan/application/permissions` | **Permission Explorer** | Searchable Android `Manifest.permission` reference with sensitivity tiers & assessment selection |
| `/scan/application/compare` | **APK Comparison** | Side-by-side browser-local APK metadata, permission, component, and certificate diff |
| `/scan/image` | **Visual Threat Scanner** | Browser-local screenshot OCR (EN/HI/KA), text correction, evidence highlighting, multi-image analysis |
| `/scan/qr` | **QR Security Inspector** | Inert QR decoding from image/paste/camera/manual, UPI inspection, dangerous-scheme flagging |
| `/intelligence` | **Threat Intelligence** | Provider configuration status, consented reputation lookups, and telemetry insights |
| `/analytics` | **Analytics** | Trend, radar, and detection-sequence analytics |
| `/history` | **Scan History (Protected)** | Authenticated synced scan summaries with filter, search, bookmark, rename, bulk-delete, and collection assignment |
| `/history/[scanId]` | **Assessment Detail (Protected)** | Full saved assessment snapshot with explanations, extracted URLs, and engine metadata |
| `/history/compare` | **Compare Assessments (Protected)** | Side-by-side comparison of 2–3 saved assessments |
| `/collections` | **Threat Collections (Protected)** | Organize related assessments into named collections |
| `/collections/[collectionId]` | **Collection Detail (Protected)** | Browse and manage assessments within a specific collection |
| `/personal-analytics` | **Personal Analytics (Protected)** | Date-ranged analytics derived from the user's own saved assessments |
| `/reports` | **Saved Reports (Protected)** | Bookmarked assessments (redirects to `/history?isBookmarked=true`) |
| `/profile` | **My Profile (Protected)** | Authenticated identity summary, connected providers, and display name management |
| `/settings/*` | **Settings (Protected)** | Account, Security, Privacy, and Workspace Preferences routes |
| `/login`, `/register` | **Authentication** | Email/password and Supabase Google OAuth sign-in and registration |
| `/forgot-password`, `/reset-password`, `/verify-email` | **Recovery & Verification** | Enumeration-resistant password recovery, OTP reset, and email confirmation |
| `/awareness` | **Awareness Centre** | Educational guides for recognizing and preventing online scams |
| `/emergency` | **Emergency Help** | Immediate response steps and cybercrime helpline guidance |
| `/assistant` | **AI Security Assistant** | Guided security assistance workspace |
| `/legal` | **Legal & Compliance** | Platform legal disclosures and compliance information |
| `/privacy`, `/terms`, `/contact` | **Trust & Support** | Privacy policy, terms of use, and validated contact workflow (`/thank-you`) |

> **Authentication & Public Guest Mode (Phase 05):** Core scanning (`/dashboard`, `/scan/*`) remains accessible to guests without login. Protected workspace routes (`/profile`, `/history`, `/settings/*`) use Supabase Auth (`@supabase/ssr`, Email + Google OAuth PKCE) with PostgreSQL Row Level Security. See [`docs/AUTHENTICATION.md`](docs/AUTHENTICATION.md) and [`docs/GOOGLE_OAUTH_SETUP.md`](docs/GOOGLE_OAUTH_SETUP.md).

---

## API Endpoints

Local heuristic and URL structural analysis run client-side by default with zero external network calls. Server endpoints exposed under `src/app/api/`:

| Endpoint | Purpose | Key Controls |
| :--- | :--- | :--- |
| `GET /api/health` | Service health and active detection engine metadata | `Cache-Control: no-store`, `storage: "none"` |
| `POST /api/scan` | Server-side execution of the Zod-validated local detection pipeline | `application/json`, bounded payload, sliding-window rate limiting, zero body logging |
| `POST /api/reputation` | Optional external threat-intelligence lookup | Requires `consent: true`, `16 KB` body cap, SSRF & sensitive-URL policy, HMAC cache, rate-limited |
| `POST /api/reputation/file` | Optional SHA-256 file hash reputation lookup | Requires `consent: true`, `4 KB` JSON cap, 64-hex SHA-256, CSRF & rate limiting, never accepts APK uploads |
| `GET /api/telemetry` | Live attack telemetry feed (`?refresh=true` supported) | `Cache-Control: no-store` |
| `POST /api/analytics` | Privacy-safe client interaction event intake | `2 KB` payload cap, strict Zod event enum, `Cache-Control: no-store` |
| `POST /api/contact` | Validated support/security contact form submission | `application/json`, Zod schema, `10 req / 60s` per-IP rate limit |
| `GET / POST / DELETE /api/history` | Authenticated synced scan summary history | JWKS / `@supabase/ssr` verification, RLS-scoped queries, redaction, CSRF & `no-store` |
| `POST /api/account/delete` | Authorized permanent account deletion | Verified session, `DELETE MY ACCOUNT` confirmation, reauth check, `SUPABASE_SECRET_KEY` admin delete |
| `GET / PATCH /api/account/preferences` | User preference read and update (retention period, history toggle, export flag) | Verified session, Zod-validated PATCH body, `no-store` |
| `GET /api/account/export` | Authenticated personal data export (scan history + collections as JSON) | Verified session, bounded query, sensitive fields redacted, `no-store` |
| `GET / POST /api/collections` | List and create threat collections | Verified session, RLS-scoped, name/description length-bounded |
| `GET / PATCH / DELETE /api/collections/[collectionId]` | Single collection read, rename, and delete | Verified session, ownership check, RLS |
| `POST / DELETE /api/collections/[collectionId]/items` | Add or remove a scan from a collection | Verified session, UUID validation, cross-user ownership check, 409 on duplicate |
| `GET /api/personal-analytics` | Date-ranged personal analytics summary | Verified session, `dateRange` query param, aggregate SQL, `no-store` |

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Framework & Language** | Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict mode) |
| **Styling, Motion & UI** | Tailwind CSS v4, Radix UI (`dropdown-menu`, `slot`, `tooltip`), `class-variance-authority`, Lucide React, GSAP (`@gsap/react`), Motion, `geist` fonts |
| **3D & Visualization** | Three.js, React Three Fiber, React Three Drei, custom GLSL shaders, Recharts, custom SVG charts |
| **URL, Detection & Security** | Pure TypeScript URL parser (WHATWG + `tldts`), canonical IPv4/IPv6 inspector, UTS #39 homograph analyzer, brand heuristics, SSRF & redaction policies, Zod v4 |
| **Threat Intelligence** | Provider-independent adapters (Google Safe Browsing API v5 hash-prefix, abuse.ch URLhaus, plus optional VirusTotal, MalwareBazaar, PhishTank, AlienVault OTX, Chainabuse, RDAP) with HMAC memory cache |
| **State Management** | Zustand (volatile in-memory session scan, workspace filter, and compliance stores) |
| **Quality & Testing** | ESLint 9, Prettier + `prettier-plugin-tailwindcss`, Vitest, Testing Library, Playwright |

---

## Getting Started

> **Live Deployment:** Access the hosted workspace at <https://cyber-sentinel-threat-detection.vercel.app/>.

### Prerequisites

- **Node.js** (`v20+` LTS recommended)
- **npm** (included with Node.js)

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Configure Environment Variables

Copy [`.env.example`](.env.example) to `.env.local`:

```bash
# macOS / Linux / Git Bash
cp .env.example .env.local
```

```powershell
# Windows PowerShell
Copy-Item .env.example .env.local
```

> **Zero-Key Local Mode:** Optional external threat-intelligence integrations (`THREAT_INTELLIGENCE_ENABLED=false` by default) require no API keys. Local message, URL, and risk-scoring analysis works out of the box. Never prefix server-only API keys with `NEXT_PUBLIC_`.

### Step 3: Run Development Server

```bash
npm run dev
```

Open **`http://localhost:3000/dashboard`** in your browser (`http://localhost:3000` redirects to `/dashboard`).

### Step 4: Production Build & Start

```bash
npm run build
npm run start
```

---

## Verification Scripts

All scripts defined in [`package.json`](package.json):

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Next.js development server with Turbopack |
| `npm run build` | Creates an optimized production build |
| `npm run start` | Serves the production Next.js application |
| `npm run lint` | Runs ESLint across the repository (`eslint .`) |
| `npm run typecheck` | Runs strict TypeScript type checking (`tsc --noEmit`) |
| `npm run format` | Formats `src/`, `tests/`, and `docs/` with Prettier |
| `npm run format:check` | Verifies Prettier formatting without modifying files |
| `npm run test` | Runs Vitest unit and integration test suites |
| `npm run test:watch` | Runs Vitest in watch mode |
| `npm run test:e2e` | Runs Playwright end-to-end tests |

```bash
# Full pre-commit verification
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
```

> If running Playwright on a fresh environment, install Chromium via `npx playwright install chromium`.

---

## Project Structure

```text
cyber-sentinel/
├── public/
│   ├── logo.png                      # High-resolution CyberSentinel website logo
│   ├── logo.webp                     # Optimized WebP website logo
│   ├── branding/
│   │   ├── banner.png                # 16:9 CyberSentinel README hero banner
│   │   ├── banner.webp               # Optimized WebP banner
│   │   └── logo-mark.svg             # Vector brand mark & icon
│   ├── geo/
│   │   └── world-land-dots.json      # Geographic coordinates for 3D dot-matrix globe
│   ├── icons/                        # Favicon & PWA PNG icon sizes
│   └── manifest/
│       └── site.webmanifest          # PWA manifest
├── src/
│   ├── app/                          # App Router pages, (workspace) shell, OG/Twitter metadata & API routes
│   ├── components/                   # Branding, charts, dashboard, 3D globe, layout, navigation, risk, scanner, telemetry & UI
│   ├── config/                       # Site metadata, environment config, intelligence config & navigation
│   ├── core/                         # Pure-TS detection engine, scoring engine, security controls & URL inspectors
│   ├── data/                         # Trusted domains, URL shorteners, scam keywords, safety & compliance catalogs
│   ├── features/                     # Scan report, URL analysis, threat intelligence & legal feature modules
│   ├── lib/                          # Utilities, analytics helpers, contact schema & sanitized report export
│   ├── providers/                    # DashboardDataProvider
│   ├── services/                     # Scan, threat-engine, intelligence providers, telemetry, cache & rate-limit services
│   ├── stores/                       # Volatile Zustand session-scan, workspace & compliance stores
│   ├── styles/                       # Centralized design tokens, typography & reduced-motion animations
│   └── types/                        # Shared TypeScript interfaces
├── tests/                            # Unit, integration, security, fixtures & Playwright E2E suites
└── docs/                             # Architecture, detection, URL analysis, intelligence, privacy, security & testing docs
```

---

## Security & Privacy

- **Local Analysis by Default:** Message, URL, and app-risk inspection run deterministically in pure TypeScript (`src/core/`) without sending user inputs to external servers or probing suspicious URLs.
- **Explicit Consent & Sensitive-URL Protection:** External lookups (`POST /api/reputation`) require `consent: true`, exclude internal/private hosts and URLs containing embedded credentials or sensitive query parameters (`token`, `otp`, `password`, `aadhaar`, `pan`, `upi`, etc.), and mask sensitive fields as `[REDACTED]` in reports and exports.
- **XSS-Safe & Defanged Display:** User submissions are never rendered via `dangerouslySetInnerHTML`, and URLs are displayed defanged (`hxxps://`, `javascript[colon]`) as non-clickable text.
- **Volatile Memory & HMAC Caching:** Session scan results remain in transient Zustand memory (`session-scan.store.ts`) and reset on page refresh; server reputation cache entries use server-keyed HMAC-SHA256 digests (`src/services/cache/memory-cache.ts`).
- **Hardened HTTP Headers (`next.config.ts`):** Enforces `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-DNS-Prefetch-Control: off`, and `Permissions-Policy`.

---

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
- [PHISHING_DETECTION.md](docs/PHISHING_DETECTION.md)
- [EMAIL_SECURITY.md](docs/EMAIL_SECURITY.md)
- [APPLICATION_SECURITY.md](docs/APPLICATION_SECURITY.md)
- [APK_INSPECTION.md](docs/APK_INSPECTION.md)
- [PERMISSION_INTELLIGENCE.md](docs/PERMISSION_INTELLIGENCE.md)
- [FILE_REPUTATION.md](docs/FILE_REPUTATION.md)
- [APPLICATION_THREAT_MODEL.md](docs/APPLICATION_THREAT_MODEL.md)
- [SOCIAL_ENGINEERING.md](docs/SOCIAL_ENGINEERING.md)
- [DETECTION_RULES.md](docs/DETECTION_RULES.md)
- [EVALUATION.md](docs/EVALUATION.md)
- [TESTING.md](docs/TESTING.md)
- [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)
- [DESIGN_REFERENCE.md](docs/DESIGN_REFERENCE.md)
- [DESIGN_SKILLS.md](docs/DESIGN_SKILLS.md)
- [ROADMAP.md](docs/ROADMAP.md)
- [AUTHENTICATION.md](docs/AUTHENTICATION.md)
- [GOOGLE_OAUTH_SETUP.md](docs/GOOGLE_OAUTH_SETUP.md)
- [DATABASE.md](docs/DATABASE.md)
- [AUTH_SECURITY.md](docs/AUTH_SECURITY.md)
- [SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md)
