# CyberSentinel Authentication Architecture (Phase 05)

## Overview

CyberSentinel uses **Supabase Auth** with **Next.js App Router** and **`@supabase/ssr`** for cookie-based Server-Side Rendering (SSR) authentication, alongside **Public Guest Mode** so essential threat scanning remains accessible without mandatory login.

## Authentication Methods

1. **Email & Password** (`/login`, `/register`):
   - Validated via Zod (`loginSchema`, `registerSchema`) and React Hook Form on client and Server Actions (`signInAction`, `signUpAction`).
   - Minimum password length: `12` characters (supporting long passphrases up to `128` characters, password managers, and paste).
   - Email confirmation handled via `/auth/callback` (PKCE code exchange) and `/auth/confirm` (`verifyOtp`), with masked-email status and resend cooldown on `/verify-email`.
2. **Google OAuth (PKCE)** (`/login`, `/register` -> `/auth/callback`):
   - Uses Supabase Auth's built-in Google OAuth provider (`signInWithOAuth({ provider: 'google' })`).
   - Requests minimal identity scopes (`openid`, `email`, `profile`)—never requests Gmail, Google Drive, Contacts, or Calendar access.
   - Exchanges authorization codes server-side via `exchangeCodeForSession()` and verifies identity with `getUser()`.

## Session Management & Verification

- **Server Request Refresh**: `src/proxy.ts` delegates to `src/lib/supabase/proxy.ts` (`updateSession`) to refresh SSR cookies and verify JWT claims via `supabase.auth.getClaims()` when Supabase auth cookies are present.
- **Authoritative Identity Verification**: Protected Server Components, Server Actions, and destructive API endpoints verify identity via `getCurrentUser()` (`supabase.auth.getUser()`) or JWKS cryptographic verification (`src/lib/supabase/context.ts`). Unverified `getSession()` is never trusted for server-side authorization.
- **Client Synchronization**: `SupabaseAuthProvider` listens to `onAuthStateChange` for multi-tab synchronization and calls `getUser()` instead of relying on unverified localStorage tokens.
- **Password Recovery Policy**: `/forgot-password` returns an enumeration-resistant confirmation message; `/reset-password` requires a verified recovery session and signs out globally (`scope: 'global'`) upon password update so users re-authenticate cleanly.
- **Caching**: Protected and authentication routes emit `Cache-Control: private, no-store, no-cache, must-revalidate`.

## Route Access Policy

Centralized in `src/config/routes.config.ts` and `src/core/auth/route-policy.ts`:

- **Public Routes**: `/`, `/dashboard`, `/scan`, `/scan/phishing`, `/scan/url`, `/scan/digital-arrest`, `/scan/application`, `/intelligence`, `/analytics`, `/awareness`, `/emergency`, `/assistant`, `/legal`, `/privacy`, `/terms`, `/contact`.
- **Guest Auth Routes**: `/login`, `/register`, `/forgot-password`, `/verify-email` (authenticated visitors to `/login` and `/register` are redirected to `/dashboard` or validated `?next=`).
- **Auth Processing Routes**: `/auth/callback`, `/auth/confirm`, `/reset-password`, `/auth-error`.
- **Protected Routes**: `/profile`, `/history`, `/settings`, `/settings/account`, `/settings/security`, `/settings/privacy`, `/settings/preferences`. Unauthenticated requests redirect to `/login?next=<validated-internal-path>`.
