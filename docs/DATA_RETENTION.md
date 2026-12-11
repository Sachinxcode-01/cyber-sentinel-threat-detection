# Data Retention — CyberSentinel Phase 09

## Retention Options

| Option | `retention_days` value | Behaviour |
|---|---|---|
| Session only | — | Cloud history disabled; nothing stored |
| 7 days | `7` | `expires_at = NOW() + 7 days` on save |
| 30 days | `30` | `expires_at = NOW() + 30 days` |
| 90 days (default) | `90` | `expires_at = NOW() + 90 days` |
| 1 year | `365` | `expires_at = NOW() + 365 days` |
| Until manually deleted | `-1` | `expires_at = NULL` |

Cloud history is **disabled by default**. When a user enables it, the UI recommends 90 days.

## How Expiration Works

The `expires_at` column is set by the application at record creation, based on the user's `retention_days` preference. The API's history list query filters out expired records with `.is('expires_at', null)` **combined** with a range check; records whose `expires_at < NOW()` are excluded from query results immediately.

Permanent deletion of expired rows from the database requires a periodic cleanup job.

## Scheduled Cleanup

The `public.cleanup_expired_scan_history()` function deletes up to 500 expired rows per invocation, in a bounded batch to avoid lock contention.

### Configuring pg_cron

```sql
-- Enable pg_cron extension (Supabase dashboard: Database > Extensions)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule daily cleanup at 02:00 UTC
SELECT cron.schedule(
  'cleanup-expired-history',
  '0 2 * * *',
  $$ SELECT public.cleanup_expired_scan_history() $$
);
```

The function requires `postgres` or `service_role` — it is revoked from `anon`, `authenticated`, and `public`.

**Status: Pending configuration.** The function exists in migration 006. `pg_cron` scheduling must be configured in the Supabase dashboard.

## Backup Retention

Supabase Point-in-Time Recovery (PITR) backups retain copies of database state independently of active record deletion. After a user deletes their history or account, PITR backups may contain copies for the duration of the PITR window (typically 7–30 days depending on plan). This limitation is disclosed in the Privacy Centre UI and Privacy Policy.

## Preference Changes

Shortening the retention period does **not** automatically delete existing records with longer expiry. Users must use "Delete All History" to remove existing records. Future records will use the new retention period.
