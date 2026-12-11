# History Security — CyberSentinel Phase 09

## Row Level Security Policies

All user-owned tables have RLS enabled. Policies use the `(SELECT auth.uid())` InitPlan pattern for performance (migration 005 hardening, carried forward in migration 006).

### scan_history

| Operation | Policy | Condition |
|---|---|---|
| SELECT | Read own scan history | `(SELECT auth.uid()) = user_id` |
| INSERT | Insert own scan history | `(SELECT auth.uid()) = user_id` |
| UPDATE | Update own scan history | `using + with check: (SELECT auth.uid()) = user_id` |
| DELETE | Delete own scan history | `(SELECT auth.uid()) = user_id` |

Allowed UPDATE columns are enforced at the application layer: only `title` and `is_bookmarked` can be patched via the API. Core assessment data (`risk_score`, `risk_level`, `categories`, `findings_count`, `summary_payload`) is immutable after creation.

### threat_collections

Full CRUD policies, all scoped to `user_id`.

### collection_items

INSERT policy cross-validates both scan and collection ownership. Note that
`collection_items.scan_id` (UUID) is a foreign key to `scan_history.id` (UUID),
not to the distinct client-supplied `scan_history.scan_id` (TEXT). The deployed
policy in migration 006 therefore qualifies the outer column explicitly:

```sql
WITH CHECK (
  (SELECT auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.scan_history sh
    WHERE sh.id = collection_items.scan_id AND sh.user_id = (SELECT auth.uid())
  )
  AND EXISTS (
    SELECT 1 FROM public.threat_collections tc
    WHERE tc.id = collection_items.collection_id AND tc.user_id = (SELECT auth.uid())
  )
)
```

This prevents User A from adding User B's scans to any collection, even their own.

## API Authorization

Every API route:
1. Validates CSRF origin token (mutating routes) via `validateApiCsrf()`
2. Derives the authenticated user from server-side session (`createSupabaseRequestContext`)
3. Never accepts a client-supplied user ID as the deletion/update target
4. Applies `accountMutationRateLimiter` per IP

## Data Minimization

Fields NOT stored in `scan_history`:
- Raw submitted messages
- Full URL content / authentication tokens
- Screenshots or camera frames
- APK binaries or manifests
- Banking details, OTPs, passwords, government IDs
- Complete email bodies

Fields stored (sanitized):
- Risk score, risk level, threat categories
- Redacted content preview (≤500 chars, sensitive tokens stripped)
- Defanged URL indicators (non-executable)
- Finding count, scanner type, engine/rules versions

## Export Security

- JSON export: excludes credentials, tokens, auth records
- CSV export: formula injection prevention on all cell values
- Export requires authenticated session; not cached or publicly accessible
- Download uses a temporary object URL, revoked after 1 second

## Account Deletion

`DELETE /api/account/delete` requires:
- Valid CSRF token
- Current server-side session
- For email/password accounts: current password verification
- For OAuth accounts: recent authentication (session within policy window)

On deletion, Supabase cascades deletion to `profiles`, `user_preferences`, `scan_history`, `threat_collections`, and `collection_items` via `ON DELETE CASCADE` foreign keys.
