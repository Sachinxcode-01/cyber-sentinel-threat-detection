# Threat Intelligence Provider Integration Guide

## 1. Environment Configuration

Copy `.env.example` to `.env.local` and configure only the providers you intend to enable. All secrets are **server-only** and must never be prefixed with `NEXT_PUBLIC_`.

```env
THREAT_INTELLIGENCE_ENABLED=false

GOOGLE_SAFE_BROWSING_ENABLED=false
GOOGLE_SAFE_BROWSING_API_KEY=

URLHAUS_ENABLED=false
URLHAUS_AUTH_KEY=

REPUTATION_REQUEST_TIMEOUT_MS=8000
REPUTATION_MAX_URL_LENGTH=4096
REPUTATION_MAX_CONCURRENT_REQUESTS=2
```

When credentials are missing or flags are `false`, CyberSentinel starts cleanly, displays `Not Configured` or `Disabled` honestly on `/intelligence` and the consent dialog, and runs full local URL analysis without error.

## 2. Google Safe Browsing API v5

- **Documentation:** https://developers.google.com/safe-browsing
- **Method:** `GET https://safebrowsing.googleapis.com/v5/hashes:search`
- **Authentication:** `X-Goog-Api-Key` HTTP header (never embedded in client bundles).
- **Privacy:** Uses `buildHostSuffixPathPrefixExpressions()` (`src/core/url/canonicalization.ts`) to compute SHA-256 digests locally and transmit only 4-byte prefixes; full 32-byte hash matching occurs locally.
- **Terms Restriction:** Non-commercial / academic use only. Evaluate Google Web Risk for commercial deployments.

## 3. abuse.ch URLhaus API

- **Documentation:** https://urlhaus.abuse.ch/api/
- **Method:** `POST https://urlhaus-api.abuse.ch/v1/url/` (`application/x-www-form-urlencoded`)
- **Authentication:** `Auth-Key` HTTP header generated from https://auth.abuse.ch/.
- **Read-Only Guarantee:** CyberSentinel never downloads payloads/APKs or submits user URLs to public threat databases.

## 4. Error Handling, Quotas & Verification

- Requests enforce timeouts (`REPUTATION_REQUEST_TIMEOUT_MS`), disable HTTP redirects (`redirect: 'error'`), cap response bodies at `256 KB`, and trigger temporary cooldowns on `429` responses.
- Verify provider configuration status via `GET /api/health` (returns safe state metadata without credentials) and run mocked integration tests with `npm run test`.
- Distinguish clearly between mocked unit/integration tests and live API verification when credentials are provided.
