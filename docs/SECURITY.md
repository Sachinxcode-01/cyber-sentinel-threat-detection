# Security Foundation (Phase 01)

## Implemented Controls

- **Strict Input Validation & Sanitization (`src/core/detection/scanner-schema.ts`, `src/core/security/input-sanitizer.ts`):**
  - Enforces bounded input length (`4` to `2000` characters) via Zod.
  - Strips ASCII control characters and Unicode bidirectional override characters (`U+202A–U+202E`, `U+2066–U+2069`).
  - Defangs URL schemes (`http://` → `hxxp://`, `https://` → `hxxps://`) in user-facing previews so suspicious links cannot become accidental clickable hyperlinks.
- **Zero Execution / Zero Probing:**
  - Submitted URLs, messages, and APK names are never fetched, opened, executed, or rendered with `dangerouslySetInnerHTML`.
- **Privacy-First Zero Storage (Phase 01):**
  - No user submissions are persisted to localStorage, cookies, logs, or databases during Phase 01.
- **HTTP Security Headers (`next.config.ts`):**
  - `Content-Security-Policy` (`default-src 'self'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`)
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy` disabling camera, microphone, and geolocation.
- **No Client-Side Secrets:**
  - `.env.example` documents public non-secret configuration only.

## Known Phase 01 Limitations & Future Requirements

- No server-side rate limiting or malware sandbox exists yet (no backend scan API is exposed in Phase 01).
- Phase 02 backend detection endpoints will require request rate limiting, strict SSRF protection / isolated fetch sandboxes, and structured audit logging free of raw PII.
