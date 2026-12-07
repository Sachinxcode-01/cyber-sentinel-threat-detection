# Privacy & Consent Architecture (Phase 03)

## 1. Local Analysis by Default

- All URL structural parsing, brand impersonation heuristics, Unicode homograph checks, and message threat scoring run locally by default with zero external network transmission.
- Declining external threat intelligence never blocks or degrades local analysis.

## 2. Explicit Per-Lookup Consent

- External lookups via `POST /api/reputation` require `consent: true` and explicit user approval in the `IntelligenceConsent` UI (`src/features/threat-intelligence/components/intelligence-consent.tsx`).
- The consent dialog discloses each selected provider, exact data shared (4-byte SHA-256 hash prefixes for Google Safe Browsing v5 vs. sanitized URL for URLhaus), lookup purpose, and optionality.

## 3. Sensitive URL Protection (`src/core/security/url-policy.ts`, `sensitive-url-redaction.ts`)

- Query parameters matching sensitive patterns (`token`, `auth`, `access_token`, `session`, `reset_token`, `otp`, `pin`, `password`, `api_key`, `aadhaar`, `pan`, `upi`, `email`, `phone`, or high-entropy values) are masked as `[REDACTED]` in UI reports and exports.
- URLs containing embedded credentials (`@`), sensitive parameters, or internal/private hosts are automatically excluded from external reputation lookups by default with a clear explanation (redacting parameters could alter URL meaning).

## 4. Caching & Data Retention

- **In-Memory Session Store:** Scan results and sanitized intelligence records remain strictly in transient Zustand memory (`src/stores/session-scan.store.ts`) and reset on page refresh. Raw URLs are never persisted in intelligence activity logs.
- **Server Cache (`src/services/cache/memory-cache.ts`):** Bounded in-memory cache stores reputation results under server-keyed **HMAC-SHA256** identifiers (`createHmacCacheKey`) so readable private URLs are never kept in cache keys. Entries strictly honor TTL expiration.
