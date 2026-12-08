# CyberSentinel Authentication Security Controls

## 1. Authentication Protections

- **Supabase Auth SSR (`@supabase/ssr`)**: Cookie-based HTTP session management with PKCE OAuth flow; tokens are never stored in custom application `localStorage`.
- **Passphrase Policy**: Minimum 12 characters (`AUTH_CONFIG.minPasswordLength`), supporting up to 128-character passphrases, password managers, and paste (`WCAG 2.2 AA` Accessible Authentication).
- **Email Verification & Recovery**: Token hashes verified via `/auth/confirm` (`verifyOtp`) and PKCE codes exchanged via `/auth/callback` (`exchangeCodeForSession`). Password reset requires a verified recovery session and revokes active sessions globally (`signOut({ scope: 'global' })`) upon completion.
- **Enumeration Resistance**: `/forgot-password`, duplicate `/register`, and verification resend actions return uniform non-enumerating notices and mapped error codes (`src/core/auth/auth-errors.ts`).

## 2. Authorization Boundaries

- **Defense-in-Depth**: `src/proxy.ts` enforces convenience redirects and `Cache-Control: private, no-store`, while every protected layout (`src/app/(protected)/layout.tsx`), page (`requireAuth()`), Server Action (`getCurrentUser()`), API route (`/api/history`, `/api/account/delete`), and PostgreSQL table (RLS `auth.uid()`) performs independent server-side verification.
- **No Client-Supplied Ownership**: User identity is always derived from verified server-side Supabase Auth calls (`getClaims()` / `getUser()` / JWKS `verifyCredentials`).

## 3. Redirect, Host, and CSRF Protections

- **Open Redirect Prevention**: `sanitizeRedirectPath()` (`src/core/auth/redirect-policy.ts`) permits only single-slash relative internal paths outside auth-loop routes, rejecting `//`, `/\`, backslashes, control characters, and external schemes.
- **Trusted Origin Resolution**: `getTrustedCallbackOrigin()` and `getTrustedActionOrigin()` (`src/core/security/origin-validation.ts`) validate callback origins against `NEXT_PUBLIC_APP_URL` / loopback hosts rather than trusting arbitrary `X-Forwarded-Host` headers.
- **CSRF Protection**: Mutating Server Actions validate `Origin`, `Host`, and `Sec-Fetch-Site` via `validateServerActionOrigin()`, and mutating API routes enforce `validateApiCsrf()`.

## 4. Account Deletion & Secret Handling

- **Account Deletion (`POST /api/account/delete`)**: Requires verified session, `DELETE MY ACCOUNT` confirmation phrase, password reauthentication (for email/password accounts) or recent login within 15 minutes (for OAuth accounts), and server-only `SUPABASE_SECRET_KEY`.
- **Server-Only Secrets**: `SUPABASE_SECRET_KEY` and `DATABASE_URL` never use `NEXT_PUBLIC_` prefixes and `src/lib/supabase/admin.server.ts` / `src/config/env.server.ts` throw if imported in a browser context.

## 5. Rate Limiting & Limitations

- Application-side sliding-window limiters (`src/core/security/rate-limit.ts`) complement Supabase Auth's built-in limits.
- **Multi-Instance Limitation**: Process-local sliding windows protect single-instance deployments; multi-instance production deployments should enforce Cloudflare / Edge WAF rate-limiting rules and optional Turnstile bot protection configured in Supabase Auth.
