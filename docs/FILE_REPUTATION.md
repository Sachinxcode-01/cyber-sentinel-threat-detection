# Optional File Hash Reputation (`POST /api/reputation/file`)

## Privacy-First Hash-Only Model

- Local APK inspection computes the 64-character lowercase SHA-256 digest in the browser using `crypto.subtle.digest('SHA-256', ...)`.
- External lookups are **disabled by default** (`FILE_REPUTATION_ENABLED=false`, `VIRUSTOTAL_ENABLED=false`) and strictly optional.
- Before sending a SHA-256 digest externally, the UI presents explicit privacy disclosures and requires user consent (`consent: true`) or allows `Skip Reputation Check`.
- **No APK binaries, private filenames, manifests, or user identities are ever uploaded.**

## Endpoint & Provider Controls

- **Endpoint**: `POST /api/reputation/file` (`Content-Type: application/json`, `4 KB` body cap, `Cache-Control: no-store`).
- **Validation**: Strict 64-hex SHA-256 regex, CSRF same-origin validation, per-client sliding-window rate limiting, and provider allowlist (`virustotal`).
- **Provider**: VirusTotal API v3 `GET https://www.virustotal.com/api/v3/files/{sha256}` using server-only `VIRUSTOTAL_API_KEY` (never `NEXT_PUBLIC_`). Unknown hashes are never submitted for scanning.
- **Interpretation**: `harmless` and `undetected` counts are displayed separately; `0` malicious hits or `not-found` never proves a file is safe.
