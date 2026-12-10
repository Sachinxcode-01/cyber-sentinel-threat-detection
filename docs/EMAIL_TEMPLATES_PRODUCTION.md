# CyberSentinel Production Email Architecture

CyberSentinel delivers two complementary email layers—both styled in the CyberSentinel near-black (`#020607` / `#0B1113`) and turquoise (`#19C0BA` / `#37E5DB`) visual system with zero tracking pixels and verified internal website links:

## 1. Supabase Auth Email Templates (`supabase/templates/*.html`)

All interactive authentication emails link directly to CyberSentinel's server-side OTP verification endpoint (`/auth/confirm`) using `{{ .SiteURL }}` and `{{ .TokenHash }}` instead of browser-bound PKCE `{{ .ConfirmationURL }}` links. This ensures links work across different devices, browsers, and mobile email clients while keeping links on the trusted CyberSentinel origin.

| Flow | Template File | Target Website Route | Redirect Destination |
|---|---|---|---|
| Confirm Sign Up | `supabase/templates/confirm-signup.html` | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard` | `/dashboard` (also triggers welcome email) |
| Reset Password | `supabase/templates/reset-password.html` | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password` | `/reset-password` -> `/login?status=password_reset` |
| Change Email | `supabase/templates/change-email.html` | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email_change&next=/settings/account` | `/settings/account?status=email_updated` or `?status=email_pending` |
| Invite Analyst | `supabase/templates/invite.html` | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/dashboard` | `/dashboard` |
| Magic Link | `supabase/templates/magic-link.html` | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=magiclink&next=/dashboard` | `/dashboard` |
| Reauthentication | `supabase/templates/reauthentication.html` | `{{ .Token }}` OTP + `{{ .SiteURL }}/settings/security` | `/settings/security` |

Plus 7 automated security alert notifications (`password-changed-notification.html`, `email-changed-notification.html`, `phone-changed-notification.html`, `identity-linked-notification.html`, `identity-unlinked-notification.html`, `mfa-factor-enrolled-notification.html`, `mfa-factor-unenrolled-notification.html`).

## 2. Application Transactional & Support Emails (`src/services/email/`)

- `POST /api/contact`: Dispatches `buildContactConfirmationEmail` to the submitter and `buildContactDeskAlertEmail` to `SMTP_SUPPORT_INBOX` using Nodemailer with inline CID attachment `public/icons/icon-192x192.png`.
- `sendWelcomeEmailIfEligible`: Dispatches `buildWelcomeEmail` after initial email confirmation (`/auth/confirm`) or first OAuth onboarding (`/auth/callback`).
- `buildTransactionalEmail`: Branded HTML + plain-text layouts (`signup-confirm`, `password-reset`, `email-change`).

## 3. Production Supabase Dashboard Checklist

1. **Authentication -> URL Configuration**:
   - **Site URL**: `https://cyber-sentinel-threat-detection.vercel.app`
   - **Redirect URLs**:
     - `https://cyber-sentinel-threat-detection.vercel.app/auth/callback`
     - `https://cyber-sentinel-threat-detection.vercel.app/auth/confirm`
     - `https://cyber-sentinel-threat-detection.vercel.app/reset-password`
2. **Authentication -> Emails -> Custom SMTP**:
   - Configure `smtp.gmail.com` port `465` (SSL/TLS) with sender credentials stored only in Supabase Dashboard / environment variables.
3. **Sync / Verify Templates**:
   - Verify locally: `npm run verify:emails`
   - Push to hosted Supabase via Management API (with `SUPABASE_ACCESS_TOKEN` and `SUPABASE_PROJECT_REF` set in shell):
     ```bash
     node scripts/verify-and-sync-email-templates.mjs --sync
     ```
