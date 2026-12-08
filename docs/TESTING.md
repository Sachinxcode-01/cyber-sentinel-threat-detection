# Testing & Validation Report (Phase 03)

## Test Commands

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
npm audit
```

## Synthetic Fixtures

All fixtures in `tests/fixtures/` use fictional messages, RFC 2606 reserved `.example` domains, and mocked provider payloads—never real user credentials or live malicious websites:

- `tests/fixtures/benign-urls.json`: Standard HTTPS, verified official banking/government domains, and neutral unfamiliar domains.
- `tests/fixtures/unicode-urls.json`: Mixed-script homograph Punycode, direct Cyrillic confusables, and legitimate single-script IDN test cases.
- `tests/fixtures/suspicious-urls.json`: Brand-subdomain spoofing, raw IP login URLs, embedded `user@host` authority, `.apk` download paths, and URL shorteners.
- `tests/fixtures/provider-responses/`: Mocked official response schemas for Google Safe Browsing v5 (`google-safe-browsing-no-match.json`) and abuse.ch URLhaus (`urlhaus-listed.json`, `urlhaus-no-results.json`).
- `tests/fixtures/legitimate-messages.json`, `phishing-messages.json`, `digital-arrest-messages.json`, `evaluation-dataset.json`: Phase 02 message detection fixtures preserved.

## Test Coverage

- **Unit & Integration & Security (`npm run test`):** `22` test files (`89` tests total):
  - `tests/unit/url/url-analysis.test.ts` (7 tests): WHATWG + `tldts` parsing, query redaction, benign/unfamiliar URL tolerance, IPv4/IPv6/decimal/hex/octal/shorthand/cloud-metadata IP classification, UTS #39 homographs & legitimate IDN support, brand impersonation heuristics, indicator strengths (`strong`/`moderate`/`weak`), Safe Browsing v5 canonicalization.
  - `tests/unit/intelligence/reputation-aggregation.test.ts` (4 tests): consent refusal, conflicting results aggregation, HMAC cache key isolation, partial failure resilience, cache expiration.
  - `tests/unit/scoring/hybrid-scoring.test.ts` (3 tests): multi-provider threat deduplication, expired/unavailable/no-match neutrality, hybrid scan merging without duplicate scan records.
  - `tests/integration/reputation/reputation-api.test.ts` (3 tests): mocked Google Safe Browsing v5 full-SHA-256 matching vs. prefix collisions, URLhaus listed/`no_results`/`429`/missing-key handling, `POST /api/reputation` consent, internal URL guard, and rate limiting.
  - `tests/security/url-security.test.ts` (4 tests): intercepted `fetch` proof that no outbound call ever targets user-submitted URLs, SSRF target blocking (localhost, RFC1918, alternate IPs, cloud metadata, embedded credentials, sensitive params), allowlist/redirect/oversized-body/timeout/schema enforcement, and zero secret leakage.
  - Multi-layered engine, telemetry, legal & storage suites: `threat-engine-upgrade.test.ts` (6), `production-checklist.test.ts` (6), `legal-controls.test.tsx` (4), `legal-compliance.test.ts` (3), `site-and-metadata.test.ts` (5), `api-history.test.ts` (4), `supabase-env-and-history.test.ts` (4).
  - Preserved Phase 02 suites: `normalizer-and-url.test.ts` (3), `detectors.test.ts` (5), `evaluation.test.ts` (1), `scoring-engine.test.ts` (3), `security-controls.test.ts` (7), `dashboard-data.test.ts` (3), `scanner-schema.test.ts` (7), `api-scan.test.ts` (4), `scanner-bar.test.tsx` (2), `scanner-report.test.tsx` (1).
- **End-to-End (`npm run test:e2e`):** `5` Playwright Chromium tests across `dashboard.spec.ts` (3), `url-scanner.spec.ts` (1), and `threat-intelligence.spec.ts` (1), covering desktop (`1920px`–`1024px`), tablet (`768px`), and mobile (`390px`, `360px`) viewports.
- **Live Provider Verification Status:** External threat intelligence adapters are implemented and verified with mocked official response schemas; live external lookups are not run without user-supplied API keys in `.env.local`.
