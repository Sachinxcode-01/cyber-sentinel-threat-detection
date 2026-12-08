import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('PostgreSQL Row Level Security (RLS) policy contract', () => {
  const migration001 = readFileSync(
    resolve(process.cwd(), 'supabase/migrations/001_initial_schema.sql'),
    'utf8',
  );
  const migration002 = readFileSync(
    resolve(process.cwd(), 'supabase/migrations/002_create_profiles.sql'),
    'utf8',
  );
  const migration003 = readFileSync(
    resolve(process.cwd(), 'supabase/migrations/003_create_user_preferences.sql'),
    'utf8',
  );
  const migration004 = readFileSync(
    resolve(process.cwd(), 'supabase/migrations/004_enable_rls_policies.sql'),
    'utf8',
  );

  it('enables RLS and revokes anonymous grants across all user-owned tables', () => {
    expect(migration001).toContain('alter table public.scan_history enable row level security');
    expect(migration004).toContain('revoke all on public.profiles from anon, public');
    expect(migration004).toContain('revoke all on public.user_preferences from anon, public');
    expect(migration004).toContain('revoke all on public.scan_history from anon, public');
    expect(migration004).toContain('alter table public.profiles enable row level security');
    expect(migration004).toContain('alter table public.user_preferences enable row level security');
  });

  it('enforces auth.uid() ownership predicates for SELECT, INSERT, and UPDATE', () => {
    expect(migration004).toMatch(/on public\.profiles\s+for select\s+to authenticated\s+using \(\(select auth\.uid\(\)\) = id\)/i);
    expect(migration004).toMatch(/on public\.profiles\s+for insert\s+to authenticated\s+with check \(\(select auth\.uid\(\)\) = id\)/i);
    expect(migration004).toMatch(/on public\.profiles\s+for update\s+to authenticated\s+using \(\(select auth\.uid\(\)\) = id\)\s+with check \(\(select auth\.uid\(\)\) = id\)/i);

    expect(migration004).toMatch(/on public\.user_preferences\s+for select\s+to authenticated\s+using \(\(select auth\.uid\(\)\) = user_id\)/i);
    expect(migration004).toMatch(/on public\.user_preferences\s+for insert\s+to authenticated\s+with check \(\(select auth\.uid\(\)\) = user_id\)/i);
    expect(migration004).toMatch(/on public\.user_preferences\s+for update\s+to authenticated\s+using \(\(select auth\.uid\(\)\) = user_id\)\s+with check \(\(select auth\.uid\(\)\) = user_id\)/i);
  });

  it('protects auth.users signup trigger with SECURITY DEFINER and fixed empty search_path', () => {
    expect(migration002).toContain('set search_path = \'\'');
    expect(migration003).toContain('security definer');
    expect(migration003).toContain('set search_path = \'\'');
    expect(migration003).toContain('on conflict (id) do nothing');
    expect(migration003).toContain('on conflict (user_id) do nothing');
  });
});
