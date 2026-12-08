# Security Architecture (Phase 03 & Phase 04)

## 1. SSRF & Outbound Network Prevention (`src/core/security/ssrf-protection.ts`)

1. **Zero Target Fetching:** Submitted URLs are **never** used as outbound HTTP destinations by either the browser or Next.js server. They are processed purely as data.
2. **Allowlisted Provider Endpoints Only:** Outbound server HTTP calls are validated by `validateProviderOutboundUrl()` against a fixed HTTPS-only allowlist:
   - `safebrowsing.googleapis.com`
   - `urlhaus-api.abuse.ch`
3. **Canonical IP & Internal Target Filtering (`src/core/url/ip-address-inspector.ts`, `url-policy.ts`):**
   - Rejects external lookup requests for `localhost`, `.local`, `.internal`, loopback (`127.0.0.0/8`, `::1`), RFC1918 private networks (`10/8`, `172.16/12`, `192.168/16`), CGNAT (`100.64/10`), link-local (`169.254/16`, `fe80::/10`), cloud metadata (`169.254.169.254`, `169.254.170.2`, `fd00:ec2::254`, `metadata.google.internal`), ULA (`fc00::/7`), and alternate IPv4 encodings (32-bit decimal integer, hex, octal, shorthand, and IPv4-mapped IPv6).
4. **Redirect & Payload Guards (`src/services/intelligence/provider-errors.ts`):**
   - Outbound provider requests set `redirect: 'error'` to block unexpected HTTP redirects.
   - Request timeouts (`REPUTATION_REQUEST_TIMEOUT_MS`) and response size caps (`256 KB`) are enforced on streaming reads.
   - `next.config.ts` enforces `X-DNS-Prefetch-Control: off`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and strict `Content-Security-Policy` (`connect-src 'self'`).

## 2. Input Validation, XSS Prevention & Redaction

- Zod validation (`src/core/security/input-validation.ts`, `validation.ts`) enforces strict URL length (`<= 4096` for reputation, `<= 10000` for scanner), control/bidi stripping, and JSON body size limits (`16 KB` on `/api/reputation`, `32 KB` on `/api/scan`).
- Defanged URLs (`hxxps://`, `javascript[colon]`) are rendered exclusively as inert React text/button elements — never clickable `<a>` links or `dangerouslySetInnerHTML`.

## 3. Rate Limiting (`src/services/rate-limit/rate-limit.service.ts`)

- Sliding-window per-client limits (`30 req/60s` on `/api/scan`, `20 req/60s` on `/api/reputation`), global provider request budgets, bounded concurrency (`REPUTATION_MAX_CONCURRENT_REQUESTS`), and automatic provider cooldowns on HTTP `429`.
- **Deployment Limitation:** Process-local memory rate limiting is intended as a single-instance / academic deployment fallback. Multi-instance production deployments must swap `RateLimitService` for a shared distributed store (e.g., Redis or edge rate limiter).

## 4. Secret Management

- Credentials (`GOOGLE_SAFE_BROWSING_API_KEY`, `URLHAUS_AUTH_KEY`) are read strictly on the server via `src/config/environment.server.ts`, never prefixed with `NEXT_PUBLIC_`, and never included in API error responses or logs.

## 5. Phase 04 Email & Communication Protections

- **Email & MIME Limits (`src/core/security/processing-limits.ts`):** Enforces 10,000-char text cap, 2 MB `.eml` upload cap (`file-validation.ts`, rejecting MZ/ELF/ZIP binaries), 200 max headers, 20 max embedded URLs per scan, and MIME nesting depth cap (`6`).
- **Inert Content Rendering (`safe-text-rendering.ts`, `message-inspector.tsx`):** HTML emails are converted to plain text via linear tag/script/style stripping—never rendered via `dangerouslySetInnerHTML`, never loading remote tracking pixels, remote images, or remote fonts, and never executing attachments.
- **Privacy & Consent Enforcement:** Raw messages, email bodies, and headers are held strictly in transient browser memory, masked in exports/evidence (`sensitive-data-redaction.ts`), and **never** transmitted to URL reputation providers. Only user-selected eligible public URLs are checked after explicit per-lookup consent.

## 6. Verification

Security controls are verified in `tests/security/url-security.test.ts`, `tests/security/phase04-email-security.test.ts`, and `tests/unit/security/security-controls.test.ts`, including intercepted-fetch proofs that no outbound request is ever made to user-submitted destinations, embedded URLs, image hosts, or sender infrastructure.
