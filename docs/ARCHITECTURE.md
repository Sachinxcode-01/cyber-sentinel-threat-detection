# CyberSentinel Architecture (Phase 02)

## Layer Boundaries

1. **`src/core/` (Pure TypeScript Security & Detection Engine — Zero React/DOM Dependencies):**
   - `detection/types.ts`: Shared contracts (`ScanResult`, `DetectionFinding`, `AnalyzedUrlDetails`, `SafetyRecommendation`, `ScoreContribution`).
   - `detection/normalizer.ts`: Safe NFKC/confusable/zero-width normalization with original character `offsetMap`.
   - `detection/url-extractor.ts` & `classifier.ts`: Bounded URL extraction and automatic `text | url | mixed` classification.
   - `detection/detectors/*` & `rules/*`: Modular detectors for phishing, structural URL analysis (`tldts`), digital arrest coercion, malicious application indicators, and social engineering.
   - `detection/engine.ts`: Orchestrates validation, classification, normalization, URL extraction, all 5 detectors, deduplication, scoring, and recommendation generation.
   - `scoring/*`: Centralized weights, group deduplication/capping, contextual modifiers, threshold mapping, and safety recommendations.
   - `security/*`: Input validation (Zod), control/bidi sanitization, sensitive-data redaction, URL defanging & SSRF checks, and API rate limiting.
2. **`src/data/`:**
   - `trusted-domains/`, `scam-keywords/`, `safety-recommendations/`: Versioned reference catalogs.
   - `dashboard-data.ts`: Computes genuine session telemetry in `live` mode and preserves isolated `sample` demo mode.
3. **`src/services/scan/scan.service.ts` & `src/app/api/`:**
   - Default client-local execution (`executeLocalScan`) plus validated `POST /api/scan` and `GET /api/health` endpoints.
4. **`src/stores/` & `src/providers/`:**
   - `session-scan.store.ts`: Volatile in-memory session store (no persistent browser storage).
   - `workspace-store.ts` & `DashboardDataProvider.tsx`: Connects header filters and session scans to dashboard visualizations.
5. **`src/components/` & `src/features/scan-report/`:**
   - `scanner/`: `ThreatScannerBar`, `InputTypeSelector`, `ScannerActions`, `ScanProgress`, `ScannerError`, `ScannerWorkspace`.
   - `risk/`: `RiskBadge`, `RiskGauge` (GSAP), `RiskRadar`, `RiskBreakdown`.
   - `scan-report/`: `ReportHeader`, `ThreatSummary`, `HighlightedContent` (React-safe offset rendering), `EvidencePanel`, `UrlDetails` (defanged cards), `SafetyActions`, `LimitationsPanel`, `ScanReportView`.
   - Preserved Phase 01 components: `CyberGlobe`, `ParticleFieldBackdrop`, `AppSidebar`, `AppHeader`, `OperationsCenterDashboard`, analytical charts.
