# Security Architecture (Phase 06.1)

## 1. SSRF & Outbound Network Prevention (`src/core/security/ssrf-protection.ts`)

1. **Zero Target Fetching:** Submitted URLs are **never** fetched, crawled, or executed by the browser or Next.js server.
2. **Allowlisted Provider Endpoints Only:** `validateProviderOutboundUrl()` restricts outbound server calls to documented HTTPS provider hosts (`safebrowsing.googleapis.com`, `urlhaus-api.abuse.ch`, `mb-api.abuse.ch`, `www.virustotal.com`, `checkurl.phishtank.com`, `otx.alienvault.com`, `api.chainabuse.com`, and RDAP registries).
3. **Canonical IP & Internal Target Filtering:** Rejects `localhost`, `.local`, `.internal`, loopback, RFC 1918 private networks, CGNAT, link-local, cloud metadata endpoints, ULA, and alternate decimal/hex/octal/IPv4-mapped IPv6 representations.
4. **Redirect & Payload Guards:** Outbound fetches use `redirect: 'error'`, bounded timeouts, and streaming byte caps (`256 KB`).

## 2. CSRF, Origin Validation, Input Validation & XSS Prevention

- **API CSRF Enforcement:** All state-changing API endpoints (`/api/reputation`, `/api/scan`, `/api/history`, `/api/assistant`, `/api/contact`, `/api/analytics`, `/api/account/delete`) enforce same-origin / `Sec-Fetch-Site` checks. `isSameOriginRequest` and `validateServerActionOrigin` validate against canonical `host` (and `getTrustedAppUrl()`), never trusting arbitrary unverified `X-Forwarded-Host` headers.
- **Zod Validation & Size Caps:** `input-validation.ts` (`<= 10,000` chars) and `validation.ts` (`<= 4,096` chars, bound to `DEFAULT_MAX_REPUTATION_URL_LENGTH`) enforce strict payload schemas and JSON byte caps (`16 KB`–`32 KB`).
- **Inert Rendering:** User inputs and defanged URLs (`hxxps://`, `javascript[colon]`) are rendered as React text only, never `dangerouslySetInnerHTML`.

## 3. Redaction & Privacy Controls (`src/core/security/redaction.ts`)

- Canonical `redactSensitiveText`, `maskSensitiveEvidence`, `maskEmailAddress`, and `redactUrlQueryParams` mask OTPs, PINs, CVVs, passwords, Bearer tokens, UPI handles (`[REDACTED_UPI]`), 10-digit Indian phone numbers (`[REDACTED_PHONE]`), 9–18 digit numeric IDs/accounts (`[REDACTED_NUMBER]`), and email local parts.
- External reputation queries on `/api/reputation` require `consent: true`; external URL reputation queries in `runUrlReputationEngine` (`/api/scan`) require both `THREAT_INTELLIGENCE_ENABLED=true` and explicit `consentExternalIntel: true`.
- Cloud history synchronization (`CloudHistorySync.tsx`) requires explicit opt-in (`cloudHistorySyncConsent === true`) and clears volatile session memory on sign-out.

## 4. Database, Auth & Secret Management

- PostgreSQL RLS migrations `001`–`005` enforce `(select auth.uid())` owner isolation, revoke `anon`/`public` grants, and restrict `handle_new_user()` trigger execution privileges.
- Server-only secrets are parsed via `src/config/env-utils.ts` (`isConfiguredEnvValue`), rejecting `.env.example` placeholder strings (`YOUR_`, `REPLACE_WITH_`, `•`), and are never exposed via `NEXT_PUBLIC_*`.
- `isAllowedAvatarUrl` restricts OAuth avatars strictly to `https:` URLs on `AUTH_CONFIG.allowedAvatarHosts`.
