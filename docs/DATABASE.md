# CyberSentinel Database Schema & RLS Architecture

## Overview

CyberSentinel stores user-owned data in Supabase PostgreSQL under strict **Row Level Security (RLS)**. No passwords, OAuth access tokens, refresh tokens, or raw unredacted scan submissions are stored in application tables.

## Tables

### 1. `public.profiles` (`supabase/migrations/002_create_profiles.sql`)

| Column | Type | Notes |
|---|---|---|
| `id` | `UUID PRIMARY KEY` | References `auth.users(id) ON DELETE CASCADE` |
| `full_name` | `TEXT NOT NULL DEFAULT ''` | Max 120 chars; initialized from metadata or empty |
| `avatar_url` | `TEXT` | Optional HTTPS avatar URL (max 1024 chars) |
| `created_at` | `TIMESTAMPTZ NOT NULL` | `now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL` | Auto-updated via `public.set_updated_at()` |

### 2. `public.user_preferences` (`supabase/migrations/003_create_user_preferences.sql`)

| Column | Type | Notes |
|---|---|---|
| `user_id` | `UUID PRIMARY KEY` | References `auth.users(id) ON DELETE CASCADE` |
| `preferred_language` | `TEXT NOT NULL DEFAULT 'en'` | Constrained to `'en'` or `'hi'` |
| `reduced_motion` | `BOOLEAN NOT NULL DEFAULT false` | Accessibility motion preference |
| `notifications_enabled` | `BOOLEAN NOT NULL DEFAULT true` | In-app header alert indicator preference |
| `external_reputation_consent` | `BOOLEAN NOT NULL DEFAULT false` | Opt-in preference for external lookups |
| `created_at` | `TIMESTAMPTZ NOT NULL` | `now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL` | Auto-updated via `public.set_updated_at()` |

### 3. `public.scan_history` (`supabase/migrations/001_initial_schema.sql`)

Stores strictly redacted scan previews and risk metadata keyed by `user_id` (`REFERENCES auth.users(id) ON DELETE CASCADE`).

## Idempotent Initialization

- **Database Trigger**: `on_auth_user_created` (`public.handle_new_user()`) runs `AFTER INSERT ON auth.users` with `SECURITY DEFINER`, `SET search_path = ''`, and `ON CONFLICT DO NOTHING` so both Email signup and Google OAuth create a single `profiles` + `user_preferences` row atomically.
- **Application Fallback**: `ensureUserProfileAndPreferences()` (`src/features/auth/services/profile-init.server.ts`) uses idempotent `upsert(..., { ignoreDuplicates: true })` during callbacks and profile loads.

## Row Level Security (`supabase/migrations/004_enable_rls_policies.sql`)

- `REVOKE ALL ON public.profiles, public.user_preferences, public.scan_history FROM anon, public;`
- `GRANT SELECT, INSERT, UPDATE ON public.profiles, public.user_preferences TO authenticated;`
- Policies require `((SELECT auth.uid()) = id)` on `profiles` and `((SELECT auth.uid()) = user_id)` on `user_preferences` for `SELECT`, `INSERT`, and `UPDATE` (including `WITH CHECK` to prevent ownership reassignment).

## Account Deletion Lifecycle

Authorized deletion via `POST /api/account/delete` calls `adminClient.auth.admin.deleteUser(verifiedUserId)`. PostgreSQL `ON DELETE CASCADE` foreign keys automatically remove the user's `profiles`, `user_preferences`, and `scan_history` records.

## Applying Migrations

1. Link your Supabase project (`supabase link --project-ref <PROJECT_REF>`) or run SQL files in order (`001` through `004`) in the Supabase SQL Editor.
2. Verify RLS policies using two independent test users before enabling production traffic.
