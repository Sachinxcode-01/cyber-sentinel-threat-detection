# CyberSentinel Phase 05 Threat Model

## 1. Scope & Assets

- **System Under Review**: CyberSentinel Next.js 16 App Router application with Supabase Auth (`@supabase/ssr`), Supabase PostgreSQL (`profiles`, `user_preferences`, `scan_history`), and Public Guest Mode scanning.
- **Protected Assets**:
  - Supabase Auth session cookies (`sb-*-auth-token`) and OAuth PKCE code verifiers.
  - Server-only privileged credentials (`SUPABASE_SECRET_KEY`, `DATABASE_URL`).
  - User-owned database rows (`public.profiles`, `public.user_preferences`, `public.scan_history`).
  - Destructive account lifecycle actions (password change, email change, global sign-out, permanent account deletion).

## 2. Principals & Trust Boundaries

| Principal | Capabilities |
|---|---|
| **Unauthenticated Guest** | Access `/dashboard`, `/scan/*`, `/intelligence`, `/awareness`, `/emergency`, `/legal/*`, `/privacy`, `/terms`, `/contact`; cannot access `/profile`, `/history`, `/settings/*`, `/api/history`, or `/api/account/delete`. |
| **Authenticated User (Email/Password)** | Access personal workspace, update own profile/preferences/history, request email change, change password with current password verification, delete own account with reauthentication. |
| **Authenticated User (Google OAuth)** | Access personal workspace, update own profile/preferences/history, request verified password setup without nonexistent current password prompt, delete own account within recent-auth window. |
| **Privileged Server Admin Context** | Isolated to `src/lib/supabase/admin.server.ts`, invoked exclusively by `POST /api/account/delete` after session + confirmation + reauth verification. |

## 3. Threats & Mitigations

- **Open Redirects & Callback Hijacking**: Mitigated by `sanitizeRedirectPath()` (`src/core/auth/redirect-policy.ts`) and `getTrustedCallbackOrigin()` (`src/core/security/origin-validation.ts`).
- **Host Header Spoofing**: Mitigated by gating loopback origin/host trust on `NODE_ENV !== 'production'` and rejecting `X-Forwarded-Host: localhost` HTTPS bypass when `Host` is public (`src/proxy.ts`).
- **Cross-Site Request Forgery (CSRF)**: Mitigated by `validateServerActionOrigin()` and `validateApiCsrf()` (`src/core/security/csrf.ts`), rejecting cross-site and `same-site` `Sec-Fetch-Site` headers, paired with `SameSite=Lax` cookies.
- **Cross-Tenant Data Access / IDOR**: Mitigated by PostgreSQL RLS (`auth.uid()`), `REVOKE ALL FROM anon, public`, explicit server-side `.eq('user_id', ...)` / `.eq('id', ...)` scoping, and ignoring client-supplied user IDs.
- **Private Response / Cookie Caching**: Mitigated by `SESSION_CACHE_HEADERS` (`Cache-Control: private, no-store, no-cache, must-revalidate`) emitted on protected/auth routes and whenever `updateSession()` writes auth cookies (`src/lib/supabase/proxy.ts`).
- **Account Enumeration & Raw Error Leaks**: Mitigated by uniform responses on `/forgot-password`, duplicate `/register`, verification resend, and allowlisted error mapping (`src/core/auth/auth-errors.ts`).
