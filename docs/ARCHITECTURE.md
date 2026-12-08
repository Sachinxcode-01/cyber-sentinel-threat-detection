# CyberSentinel Architecture (Phase 04)

## Layer Boundaries

1. **`src/core/` (Pure TypeScript Detection, Email, URL & Security Engine — Zero React/DOM Dependencies):**
   - `url/`: Modular URL inspection (`parser.ts`, `canonicalization.ts`, `domain-parser.ts`, `ip-address-inspector.ts`, `unicode-inspector.ts`, `protocol-inspector.ts`, `query-inspector.ts`, `shortening-detector.ts`, `brand-similarity.ts`, `structural-analyzer.ts`).
   - `email/`: Bounded RFC 5322 & MIME inspection (`email-parser.ts`, `header-parser.ts`, `mime-inspector.ts`, `sender-analyzer.ts`, `reply-to-analyzer.ts`, `authentication-analyzer.ts`, `types.ts`).
   - `detection/`: Text normalization (`normalizer.ts`), URL extraction (`url-extractor.ts`), channel & input classification (`classifier.ts`), contextual analyzers (`context/negation-handler.ts`, `quotation-analyzer.ts`, `intent-analyzer.ts`, `context-matcher.ts`), versioned rule registry (`rules/registry.ts`), domain detectors (`phishing`, `smishing`, `impersonation`, `credential-theft`, `financial-fraud`, `social-engineering`, `digital-arrest`, `application`, `url`), and `engine.ts` (`analyzeThreat`, `analyzeCommunication`).
   - `scoring/`: Centralized `risk-weights.ts`, `deduplication.ts`, `contextual-scoring.ts`, `reputation-scoring.ts`, `scoring-engine.ts`, `risk-levels.ts`, `recommendations.ts`.
   - `security/`: `processing-limits.ts`, `file-validation.ts`, `safe-text-rendering.ts`, `sensitive-data-redaction.ts`, `ssrf-protection.ts`, `url-policy.ts`, `safe-url.ts`, `input-validation.ts`, `validation.ts`, `rate-limiter.ts`.
2. **`src/data/`:**
   - `scam-patterns/` (`banking.json`, `delivery.json`, `employment.json`, `investment.json`, `government.json`, `customer-support.json`), `trusted-domains/`, `url-shorteners.json`, `safety-recommendations/`, and `dashboard-data.ts`.
3. **`src/config/` & `src/services/` (Server-Only Threat Intelligence & Execution):**
   - `config/environment.server.ts` & `intelligence.config.ts`: Server-only Zod-validated configuration.
   - `services/intelligence/`: `ReputationProvider` interface, `GoogleSafeBrowsingProvider` (v5 hash-prefix), `UrlhausProvider` (read-only), `ProviderRegistry`, `reputation-aggregator.ts`, `intelligence.service.ts`.
   - `services/cache/`: `CacheProvider` interface & `BoundedMemoryCache` with HMAC-SHA256 keys and in-flight coalescing.
   - `services/rate-limit/`: Per-client sliding window, global provider budget, cooldowns, and bounded concurrency.
4. **`src/app/api/`:**
   - `GET /api/health`, `POST /api/scan`, `POST /api/reputation`, `GET /api/telemetry`, `POST /api/analytics`, `POST /api/contact`, `/api/history`.
5. **`src/stores/` & `src/features/`:**
   - `session-scan.store.ts`: Volatile in-memory store linking unified, phishing, email, SMS, WhatsApp, and URL scanner results without duplicate scan records, plus sanitized session intelligence logs.
   - `features/phishing/`, `features/email-security/`, `features/sms-security/`, `features/messaging-security/`, `features/social-engineering/`, `features/url-analysis/`, `features/threat-intelligence/`, `features/scan-report/`, `features/legal/`.
