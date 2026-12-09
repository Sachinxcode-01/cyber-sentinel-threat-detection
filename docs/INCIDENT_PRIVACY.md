# Incident Privacy & Data Lifecycle

## Privacy-First Storage Rules
1. **Volatile Session Memory by Default (`src/stores/session-scan.store.ts`):** Active scans and `transientOriginalText` live strictly in browser RAM and clear on refresh or sign-out (`SupabaseAuthProvider.tsx`).
2. **Explicit Opt-In Cloud Synchronization (`src/components/history/CloudHistorySync.tsx`, `src/stores/compliance-store.ts`):**
   - `cloudHistorySyncConsent` defaults to `false`.
   - Even when signed in and opted in, `buildPersistScanPayload` (`src/lib/supabase/history-schema.ts`) never persists raw message bodies or unredacted URLs — only redacted summaries, defanged URLs, risk scores, and category tags.
3. **Sensitive Data Redaction (`src/core/security/redaction.ts`):**
   - Masks labeled OTP/PIN/CVV/password values, Bearer tokens, email local parts, UPI Virtual Payment Addresses (`[REDACTED_UPI]`), 10-digit Indian phone numbers (`[REDACTED_PHONE]`), and 9–18 digit Aadhaar/card/account numbers (`[REDACTED_NUMBER]`).
4. **Public Telemetry & Analytics Isolation:**
   - `LiveTelemetryFeed.tsx` sanitizes any session indicator displayed locally and never transmits user scans to `/api/telemetry` or external feeds.
   - `POST /api/analytics` accepts strictly enumerated non-PII UI events when `cookiePreferences.diagnostics` is enabled.
5. **External Lookup Consent:**
   - `POST /api/reputation` requires `consent: true`.
   - `POST /api/scan` requires `consentExternalIntel: true` (default `false`) and `THREAT_INTELLIGENCE_ENABLED=true` before querying external URL reputation providers.
   - `POST /api/assistant` enforces `consent: true` before dispatching redacted prompts to external LLM providers.
