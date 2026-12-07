# Security & Privacy Architecture (Phase 02)

## Implemented Controls

1. **Strict Input Validation & Sanitization (`src/core/security/input-validation.ts`, `sanitization.ts`):**
   - Zod schemas enforce `4` to `10,000` character bounds and reject whitespace-only or unsupported payloads.
   - Strips ASCII control bytes and Unicode bidirectional override characters (`U+202A–U+202E`, `U+2066–U+2069`).
   - API route enforces `Content-Type: application/json`, `32 KB` max body size, and safe JSON parsing.
2. **XSS & Untrusted Content Prevention (`src/features/scan-report/components/highlighted-content.tsx`):**
   - Submitted text is rendered strictly through React text nodes and `<mark>` offset slices. `dangerouslySetInnerHTML` is never used anywhere.
   - HTML-like tags inside submitted messages are neutralized during rule normalization without execution.
3. **SSRF & Unsafe URL Prevention (`src/core/security/safe-url.ts`, `src/core/detection/rules/url.rules.ts`):**
   - Submitted URLs are **never** fetched, resolved, navigated to, or redirected by either client or server.
   - Dangerous schemes (`javascript:`, `data:`, `vbscript:`, `file:`, `intent:`) are flagged and defanged (`javascript[colon]`).
   - All extracted HTTP/HTTPS URLs are defanged (`hxxp://`, `hxxps://`) and rendered as non-clickable text cards.
   - Loopback, RFC1918, and link-local/metadata IPs (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `localhost`) are flagged as internal/private destinations.
4. **Sensitive Information Redaction (`src/core/security/redaction.ts`):**
   - Redacts sensitive URL query parameters (`token`, `otp`, `pin`, `password`, `aadhaar`, `pan`, etc.) before rendering `UrlDetails`.
   - Masks OTP/PIN values, 12–16 digit numeric identifiers, Bearer tokens, and email local-parts in evidence previews and session history summaries.
5. **In-Memory Zero-Persistence Privacy Model (`src/stores/session-scan.store.ts`):**
   - Scans execute client-locally by default; raw inputs are kept strictly in volatile Zustand memory for the active session and are cleared on page refresh or explicit reset. Nothing is written to `localStorage`, `sessionStorage`, cookies, or a database.
   - `/api/scan` sets `Cache-Control: no-store` and never logs submitted content.
6. **API Rate Limiting (`src/core/security/rate-limiter.ts`):**
   - Sliding-window rate limiter (`30 requests / 60s` per client key, capped bucket map) protects `POST /api/scan`.
7. **HTTP Security Headers (`next.config.ts`):**
   - `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`.

## Known Attack Surfaces & Current Limitations

- **Client-side in-memory rate limiting** on `/api/scan` uses per-process memory and assumes single-instance deployment; multi-instance production deployments should move rate limiting to an edge/shared store.
- **No live URL reputation or binary malware sandbox:** URLs and APK strings are evaluated structurally and lexically without network probing or binary disassembly.
