# Google OAuth & Supabase Setup Guide

## 1. Google Cloud Console Configuration

1. Open [Google Cloud Console](https://console.cloud.google.com/) and select or create the **CyberSentinel** project.
2. Navigate to **Google Auth Platform** (or **APIs & Services -> OAuth consent screen**):
   - **Application name**: `CyberSentinel`
   - **Audience**: External (add test users while in Testing status; publish to Production when ready).
   - **Support & Developer Contact**: Project security/support email.
   - **Scopes**: Keep only default OIDC scopes (`openid`, `email`, `profile`). Do **not** add Gmail, Drive, Contacts, or Calendar scopes.
3. Navigate to **Clients -> Create Client** (or **Credentials -> Create Credentials -> OAuth client ID**):
   - **Application type**: `Web application`
   - **Authorized JavaScript origins**:
     - Development: `http://localhost:3000`
     - Production: `https://<YOUR-PRODUCTION-DOMAIN>`
   - **Authorized redirect URIs**:
     - Enter the **Supabase Auth callback URL** from your Supabase Dashboard (**Authentication -> Sign In / Providers -> Google**), typically:
       `https://<PROJECT_REF>.supabase.co/auth/v1/callback`
     - For this repository's configured Supabase project:
       `https://vvqrxjktuqwlhofayzqz.supabase.co/auth/v1/callback`
4. Copy the generated **Client ID** and **Client Secret**.

## 2. Supabase Dashboard Configuration

1. Open your Supabase project -> **Authentication -> Sign In / Providers -> Google**.
2. Toggle **Enable Sign in with Google** to ON.
3. Paste the Google **Client ID** and **Client Secret** (never put the Client Secret in `.env.local` or client bundles).
4. Save the provider configuration.

## 3. Supabase URL Configuration

Under **Authentication -> URL Configuration**:

- **Site URL** (Development): `http://localhost:3000`
- **Site URL** (Production): `https://<YOUR-PRODUCTION-DOMAIN>`
- **Redirect URLs** (Allowlist exact application callbacks, avoiding broad wildcards in production):
  - Development:
    - `http://localhost:3000/auth/callback`
    - `http://localhost:3000/auth/confirm`
    - `http://localhost:3000/reset-password`
  - Production:
    - `https://<YOUR-PRODUCTION-DOMAIN>/auth/callback`
    - `https://<YOUR-PRODUCTION-DOMAIN>/auth/confirm`
    - `https://<YOUR-PRODUCTION-DOMAIN>/reset-password`

## 4. Environment Variables (`.env.local`)

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://<PROJECT_REF>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<YOUR_PUBLISHABLE_KEY>
SUPABASE_SECRET_KEY=<YOUR_SERVER_ONLY_SECRET_KEY>
```

## 5. Email Templates & SMTP

- Branded HTML templates are stored in `supabase/templates/`:
  - Core auth templates (`confirm-signup.html`, `reset-password.html`, `change-email.html`, `invite.html`, `magic-link.html`, `reauthentication.html`) using cross-device `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}` links (and `{{ .Token }}` OTP for reauthentication)
  - Security notification templates (`password-changed-notification.html`, `email-changed-notification.html`, `phone-changed-notification.html`, `identity-linked-notification.html`, `identity-unlinked-notification.html`, `mfa-factor-enrolled-notification.html`, `mfa-factor-unenrolled-notification.html`)
  - All templates include the CyberSentinel logo (`{{ .SiteURL }}/icons/icon-192x192.png`), verified website links, tailored step-by-step instructions, and zero tracking pixels. See `docs/EMAIL_TEMPLATES_PRODUCTION.md` for Dashboard sync instructions.
- Local Supabase CLI reads Gmail SMTP settings from `[auth.email.smtp]`, `[auth.email.template.*]`, and `[auth.email.notification.*]` in `supabase/config.toml` using `env(SMTP_USER)` and `env(SMTP_PASS)`.
- For hosted Supabase Auth emails (cloud project `vvqrxjktuqwlhofayzqz`), configure Custom SMTP under **Authentication -> Emails / SMTP Settings** (`smtp.gmail.com`, port `465`, TLS/SSL enabled, sender email & app password stored only in secrets/Dashboard) and paste the core + Security HTML templates from `supabase/templates/` under **Authentication -> Emails -> Templates**.
- Application-level contact & incident emails (`POST /api/contact`) send directly via Nodemailer using `SMTP_*` environment variables in `.env.local`.

## 6. Troubleshooting

- **Error: `provider_unavailable` / "Unsupported provider: google"**: Google provider is not yet enabled in Supabase Dashboard -> Authentication -> Providers -> Google.
- **Redirect goes to `localhost:3000` in production**: Ensure `NEXT_PUBLIC_APP_URL` and Supabase **Site URL** match your production domain.
- **Callback `redirect_uri_mismatch` from Google**: Google Cloud Console's Authorized Redirect URI must point to `https://<PROJECT_REF>.supabase.co/auth/v1/callback`, **not** `/auth/callback` on your Next.js app directly.
