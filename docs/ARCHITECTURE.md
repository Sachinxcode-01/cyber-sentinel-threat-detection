# CyberSentinel Architecture (Phase 03)

## Layer Boundaries

1. **`src/core/` (Pure TypeScript Detection, URL & Security Engine — Zero React/DOM Dependencies):**
   - `url/`: Modular URL inspection (`parser.ts`, `canonicalization.ts`, `domain-parser.ts`, `ip-address-inspector.ts`, `unicode-inspector.ts`, `protocol-inspector.ts`, `query-inspector.ts`, `shortening-detector.ts`, `brand-similarity.ts`, `structural-analyzer.ts`).
   - `detection/`: Text normalization (`normalizer.ts`), URL extraction (`url-extractor.ts`), input classification (`classifier.ts`), 5 domain detectors, and `engine.ts`.
   - `scoring/`: Centralized `risk-weights.ts`, `deduplication.ts`, `reputation-scoring.ts`, `scoring-engine.ts`, `risk-levels.ts`, `recommendations.ts`.
   - `security/`: `ssrf-protection.ts`, `url-policy.ts`, `sensitive-url-redaction.ts`, `safe-url.ts`, `input-validation.ts`, `validation.ts`, `rate-limiter.ts`.
2. **`src/data/`:**
   - `trusted-domains/` (`banking.json`, `government.json`, `technology.json`, `metadata.json`) & `url-shorteners.json`.
   - `dashboard-data.ts`: Computes genuine session metrics in `live` mode and isolates `sample` demo mode.
3. **`src/config/` & `src/services/` (Server-Only Threat Intelligence & Execution):**
   - `config/environment.server.ts` & `intelligence.config.ts`: Server-only Zod-validated configuration.
   - `services/intelligence/`: `ReputationProvider` interface, `GoogleSafeBrowsingProvider` (v5 hash-prefix), `UrlhausProvider` (read-only), `ProviderRegistry`, `reputation-aggregator.ts`, `intelligence.service.ts`.
   - `services/cache/`: `CacheProvider` interface & `BoundedMemoryCache` with HMAC-SHA256 keys and in-flight coalescing.
   - `services/rate-limit/`: Per-client sliding window, global provider budget, cooldowns, and bounded concurrency.
4. **`src/app/api/`:**
   - `GET /api/health`, `POST /api/scan`, `POST /api/reputation`.
5. **`src/stores/` & `src/features/`:**
   - `session-scan.store.ts`: Volatile in-memory store linking unified & dedicated URL scanner results without duplicate scan records, plus sanitized session intelligence logs.
   - `features/url-analysis/`: `UrlScanner`, `UrlAnatomy`, `DomainInspection`, `ProtocolInspection`, `ImpersonationPanel`, `UnicodeAnalysis`, `QueryAnalysis`, `UrlRiskBreakdown`, `UrlReport`, `useUrlScan`.
   - `features/threat-intelligence/`: `IntelligenceDashboard`, `IntelligenceOverview`, `ProviderStatusCards`, `ReputationSummary`, `ReputationResults`, `ThreatCategoryChart`, `IntelligenceActivity`, `IntelligenceConsent`, `IntelligenceLimitations`.
