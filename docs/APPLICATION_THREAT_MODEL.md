# Application Security Threat Model (Phase 07)

## Trust Boundaries

1. **Untrusted APK File Input -> Browser Web Worker**:
   - *Threats*: Zip bombs (lying `uncompressedSize` or high compression ratio), zip slip / path traversal (`../`), excessive entry counts, duplicate `AndroidManifest.xml` / `META-INF/*` spoofing, malformed binary XML (`AXML`) infinite loops/OOM, malicious `appLabel` XSS payloads.
   - *Mitigations*: Pre-validation (`.apk`, 50 MiB limit), Central Directory verification, path sanitization, duplicate detection, streaming bounded `Inflate` byte cap, AXML node/depth limits, nested archive non-extraction, Worker timeout + termination, React text-only rendering.
2. **Browser Client -> `POST /api/reputation/file`**:
   - *Threats*: Unconsented hash leakage, binary APK upload attempts, CSRF, rate-limit abuse, SSRF via arbitrary provider URLs, credential leakage.
   - *Mitigations*: Explicit `consent: true` Zod check, `application/json` + `4 KB` body limit, `validateApiCsrf`, `reputationRateLimitService`, fixed provider allowlist (`https://www.virustotal.com/api/v3/files/{sha256}`), server-only API key, sanitized error responses.
3. **Session Store -> Cloud History (`CloudHistorySync`)**:
   - *Threats*: Persisting private local APK filenames, raw manifests, or raw file hashes without consent.
   - *Mitigations*: `toSessionScanResult` stores only sanitized summary strings (`Application inspection (<mode>) · Source: <sourceLabel>`), gated by `cloudHistorySyncConsent` (`false` by default) and Supabase RLS.
