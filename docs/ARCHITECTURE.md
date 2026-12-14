# CyberSentinel Architecture (Phase 06.1)

## Layer Boundaries

1. **`src/core/` (Pure TypeScript Detection, Digital Arrest, Email, URL & Security Engine — Zero React/DOM Dependencies):**
   - `detection/`: Text normalization (`normalizer.ts`), URL extraction (`url-extractor.ts`), channel & input classification (`classifier.ts`), contextual analyzers (`context/*`), versioned rule registry (`rules/registry.ts`), domain detectors (`phishing`, `smishing`, `impersonation`, `credential-theft`, `financial-fraud`, `social-engineering`, `digital-arrest`, `application`, `url`), and `engine.ts` (`analyzeThreat`, `analyzeCommunication`).
   - `digital-arrest/`: `assessment-engine.ts`, `questionnaire-engine.ts`, `authority-classifier.ts`, `emergency-policy.ts`, `types.ts`. All scoring routes through `calculateExplainableScore`.
   - `scoring/`: Centralized `risk-weights.ts`, `deduplication.ts` (including overlapping span-family deduplication), `contextual-scoring.ts`, `reputation-scoring.ts`, `scoring-engine.ts`, `risk-levels.ts`, `recommendations.ts`.
   - `url/` & `email/`: Modular URL inspection (`parser.ts`, `canonicalization.ts`, `domain-parser.ts`, `ip-address-inspector.ts`, `unicode-inspector.ts`, `query-inspector.ts`, `brand-similarity.ts`, `structural-analyzer.ts`) and bounded RFC 5322/MIME inspection (`email-parser.ts`, `header-parser.ts`, `mime-inspector.ts`, `sender-analyzer.ts`, `reply-to-analyzer.ts`, `authentication-analyzer.ts`).
   - `security/`: Canonical `redaction.ts` (text, email, evidence, query-param redaction), `sanitization.ts`, `safe-url.ts`, `sensitive-url-redaction.ts`, `ssrf-protection.ts`, `url-policy.ts`, `input-validation.ts`, `validation.ts`, `csrf.ts`, `origin-validation.ts`, `request-guards.ts`, `rate-limiter.ts`, `rate-limit.ts`, `file-validation.ts`, `processing-limits.ts`, `safe-text-rendering.ts`.
   - `auth/`: `auth-errors.ts`, `get-current-user.ts`, `redirect-policy.ts`, `require-auth.ts`, `route-policy.ts`, `session-policy.ts`.
2. **`src/data/`:**
   - `digital-arrest/` (`authority-registry.json`, `questionnaire.json`), `advisories/official-resources.json`, `scam-patterns/`, `trusted-domains/`, `url-shorteners.json`, `safety-recommendations/`, `dashboard-data.ts`.
3. **`src/config/` & `src/services/` (Server-Only Threat Intelligence & Execution):**
   - `config/env-utils.ts` (shared quote & placeholder filtering), `env.server.ts`, `environment.server.ts`, `intelligence.config.ts`, `assistant.config.ts`, `auth.config.ts`, `routes.config.ts`, `navigation.ts`.
   - `services/scan/scan.service.ts` (`executeLocalScan`, `executeCommunicationScan`, `executeApiScan`).
   - `services/threat-engine/`: `deep-scan.service.ts` orchestrating `url-reputation.engine.ts` (consent-gated external lookups + RDAP), `apk-analyzer.engine.ts` (MalwareBazaar on explicit SHA-256 only), `nlp-coercion.engine.ts` (`local-deterministic` telemetry), and `financial-verifier.engine.ts`.
   - `services/intelligence/`, `services/cache/`, `services/rate-limit/`, `services/telemetry/`, `services/assistant/`.
4. **`src/app/api/`:**
   - `GET /api/health`, `POST /api/scan`, `POST /api/reputation`, `GET /api/telemetry`, `POST /api/analytics`, `POST /api/contact`, `GET/POST/DELETE /api/history`, `POST /api/account/delete`, `GET/POST /api/assistant`.
5. **`src/features/` & `src/stores/`:**
   - `digital-arrest/`, `emergency/`, `advisories/`, `phishing/`, `email-security/`, `sms-security/`, `messaging-security/`, `social-engineering/`, `url-analysis/`, `threat-intelligence/`, `scan-report/`, `assistant/`, `auth/`, `profile/`, `account-settings/`, `legal/`.
   - Stores: `session-scan.store.ts` (volatile RAM), `compliance-store.ts` (non-PII consent incl. `cloudHistorySyncConsent`), `workspace-store.ts`.


## Phase 09.1 Refinements

- **Centralized Navigation & Command Index (`src/config/navigation.ts`)**: Organized routes into `workspace`, `scanners`, `protection`, `personal`, and `account` groups paired with `COMMAND_PALETTE_ITEMS` (`Ctrl+K` / `Cmd+K`).
- **Landing Section Consolidation (`src/features/landing/sections/ConsolidatedSections.tsx`)**: Unified landing presentation into 12 semantic sections (`HeroSection` + 11 narrative/interactive sections) backed by shared components and the real local engine (`executeLocalScan`).
- **Workspace Modules Added**: `src/features/awareness/components/AwarenessCentreView.tsx`, `src/components/ui/{page-header,empty-state,command-palette}.tsx`, and server-side `getEnabledOAuthProviders()` in `src/lib/supabase/env.ts`.
- **Auth & Contact Boundaries**: Removed unexported route helper re-export in `src/app/auth/callback/route.ts`, aligned OAuth UI visibility with Supabase settings, and added honest SMTP dispatch feedback to `/thank-you`.
