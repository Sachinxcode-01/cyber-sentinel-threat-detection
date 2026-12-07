# Testing & Validation Report (Phase 02)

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

All fixtures in `tests/fixtures/` use fictional messages and RFC 2606 reserved `.example` / `.org` / `.test` domains—never real user credentials or personal messages:

- `tests/fixtures/legitimate-messages.json`: Legitimate safety advisories, bank statements, payment receipts, branch KYC confirmations, and job application acknowledgments containing sensitive words (`OTP`, `bank`, `police`, `payment`, `account`, `KYC`, `verification`, `application`).
- `tests/fixtures/phishing-messages.json`: Synthetic KYC, electricity disconnection, and QR/UPI refund phishing lures.
- `tests/fixtures/digital-arrest-messages.json`: Synthetic authority impersonation + video-call isolation + financial demand scenarios.
- `tests/fixtures/suspicious-urls.json`: Brand-subdomain spoofing, raw IP login URLs, embedded `user@host` authority, `.apk` download paths, and URL shorteners.
- `tests/fixtures/evaluation-dataset.json`: Separate 20-item labelled dataset (10 threat, 10 benign) used solely for evaluation metrics.

## Verified Results

- **Unit & Integration (`npm run test`):** `10` test files passed, `36` tests passed (`vitest run`).
  - `tests/unit/detection/normalizer-and-url.test.ts`: 3 passed (normalization offsets, URL extraction, `tldts` parsing, query redaction).
  - `tests/unit/detection/detectors.test.ts`: 5 passed (phishing, digital arrest, APK indicators, protective & educational false-positive resistance).
  - `tests/unit/detection/evaluation.test.ts`: 1 passed (synthetic 20-case labelled evaluation: TP=10, FP=0, TN=10, FN=0; Precision=1.00, Recall=1.00, F1=1.00, FPR=0.00 on this synthetic benchmark—not generalized production accuracy).
  - `tests/unit/scoring/scoring-engine.test.ts`: 3 passed (thresholds, group deduplication/capping, deterministic scoring).
  - `tests/unit/security/security-controls.test.ts`: 7 passed (XSS/script text safety, dangerous schemes, oversized/empty rejection, bounded runtime, sensitive redaction, SSRF host checks, sliding-window rate limiter).
  - `tests/unit/dashboard-data.test.ts`: 3 passed (sample isolation, empty/live zero state, genuine session metrics).
  - `tests/unit/scanner-schema.test.ts`: 7 passed (input sanitization, URL defanging, length boundaries).
  - `tests/integration/api-scan.test.ts`: 4 passed (`GET /api/health`, `POST /api/scan`, `400`/`413`/`415`/`429` error handling).
  - `tests/integration/scanner-bar.test.tsx`: 2 passed (error preservation, live session scan execution & reset).
  - `tests/integration/scanner-report.test.tsx`: 1 passed (XSS-safe plain-text rendering of `<script>` tags, non-clickable defanged URLs).
- **End-to-End & Responsive (`npm run test:e2e`):** `3` Playwright tests passed (`chromium`):
  - Dashboard live empty state -> real scan submission -> live metric updates -> `/scan` full report -> clear assessment -> Sample Data demo toggle -> zero console/page errors.
  - Zero horizontal overflow across `1920px`, `1440px`, `1280px`, `1024px`, `768px`, `390px`, and `360px` viewports.
  - All `13` workspace routes verified cleanly (`HTTP < 400`).
- **Static Quality & Security:**
  - `npm run lint`: 0 errors, 0 warnings.
  - `npm run typecheck`: 0 TypeScript errors.
  - `npm run build`: Production build succeeded across all 19 routes.
  - `npm audit`: 0 vulnerabilities.
