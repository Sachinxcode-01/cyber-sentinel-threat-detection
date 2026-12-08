# Operations, HTTPS, Analytics & Backup Runbook

## 1. Secret Management
- All external threat intelligence credentials (`VIRUSTOTAL_API_KEY`, `GOOGLE_SAFE_BROWSING_KEY`, `URLHAUS_AUTH_KEY`, `MALWAREBAZAAR_AUTH_KEY`, `PHISHTANK_API_KEY`, `ALIENVAULT_OTX_API_KEY`, `CHAINABUSE_API_KEY`, `REPUTATION_CACHE_HMAC_SECRET`) are read exclusively server-side in `src/config/environment.server.ts`.
- Never prefix secret keys with `NEXT_PUBLIC_`. Local `.env` and `.env*.local` files are excluded via `.gitignore`.

## 2. HTTPS Enforcement & Security Headers
- `src/proxy.ts` enforces HTTP-to-HTTPS permanent redirects (`308`) when `x-forwarded-proto: http` is received for non-local hosts in production, and emits `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`.
- `next.config.ts` sets `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-DNS-Prefetch-Control: off`, `Content-Security-Policy`, and immutable/revalidating `Cache-Control` headers for `/icons/*`, `/branding/*`, `/geo/*`, and `/manifest/*`.

## 3. Automated Backups & Recovery
- **Stateless Application Data:** CyberSentinel intentionally persists zero raw user scan submissions on any server database (`storage: 'none'` in `/api/health`).
- **User-Initiated Local Backups:** Users can export and restore workspace preferences, consent settings, and sanitized scan summaries via `/settings` (`src/lib/session-backup.ts`).
- **Infrastructure & Config Backups (Hosting Responsibility):**
  1. Enable automated Git repository mirroring/backups and immutable release tags in CI (`main` branch).
  2. Back up encrypted production environment variables in your hosting provider's secret vault (e.g., Vercel / AWS Secrets Manager / Cloud Run) outside version control.
  3. If a shared distributed store (e.g., Redis for multi-instance rate limiting) is attached later, enable automated daily snapshots and point-in-time recovery at the managed service level.

## 4. Privacy-First Analytics
- `AnalyticsProvider` (`src/components/analytics/AnalyticsProvider.tsx`) tracks anonymous route views and Core Web Vitals (`useReportWebVitals`) to `POST /api/analytics` only when diagnostics consent is granted and `Do Not Track` is not enabled.
