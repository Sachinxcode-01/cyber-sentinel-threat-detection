# Threat Intelligence Architecture (Phase 03)

## 1. Provider-Independent Design (`src/services/intelligence/`)

All external threat intelligence providers implement the shared `ReputationProvider` contract (`src/services/intelligence/providers/provider.interface.ts`) and are completely decoupled from React/Next.js UI components.

### Reputation Statuses
- `listed`: Verified active threat-list match returned by the provider.
- `no-match`: Provider returned no matching threat record (never interpreted as proof of safety).
- `unavailable`: Provider is disabled, unconfigured, timed out, or unreachable.
- `not-checked`: Lookup skipped due to missing consent or URL security/privacy policy (e.g., internal IP or sensitive tokens).
- `rate-limited`: Provider or server budget rate limit reached.
- `error`: Provider response failed schema validation or returned malformed output.

## 2. Supported Providers

1. **Local URL & Heuristic Detection Engine:** Always active; runs locally with zero outbound network transmission.
2. **Google Safe Browsing API v5 (`hashes:search`):** Optional privacy-preserving hash-prefix lookup sending only 4-byte SHA-256 prefixes of canonicalized host-suffix/path-prefix expressions. Restricted to non-commercial academic use.
3. **abuse.ch URLhaus (`/v1/url/`):** Optional read-only malware URL lookup requiring an `Auth-Key` header.

## 3. Aggregation & Freshness (`src/services/intelligence/reputation-aggregator.ts`)

- Eligible providers run independently with bounded concurrency (`runWithBoundedConcurrency`) and `Promise.allSettled`-equivalent isolation so one failure never invalidates other results.
- Results are classified as `complete`, `partial`, `local-only`, or `unavailable`.
- Cached responses respect provider-specific TTLs (`cacheDuration` for Google Safe Browsing, 10-minute fair-use TTL for URLhaus) and reject expired entries.
- Provider errors and unavailability never contribute positive or negative risk weight.

## 4. Limitations

- Google Safe Browsing v5 is licensed for non-commercial academic evaluation; commercial deployment requires Google Web Risk.
- URLhaus focuses on malware-distribution URLs and does not provide comprehensive phishing coverage.
- Geographic attacker attribution is never inferred from TLDs, URL strings, or provider matches.
