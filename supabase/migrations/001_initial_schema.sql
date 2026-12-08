-- CyberSentinel Supabase Schema: Sanitized Scan History with Row Level Security
-- Only redacted scan summaries and risk metadata are stored; never raw user submissions.

create table if not exists public.scan_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  scan_id text not null,
  input_type text not null check (input_type in ('text', 'url', 'apk', 'mixed')),
  risk_score integer not null check (risk_score >= 0 and risk_score <= 100),
  risk_level text not null check (risk_level in ('low', 'caution', 'suspicious', 'high', 'critical')),
  categories text[] not null default '{}',
  findings_count integer not null default 0 check (findings_count >= 0),
  analyzed_content_preview text not null,
  summary_payload jsonb not null default '{}'::jsonb,
  analyzed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, scan_id)
);

create index if not exists idx_scan_history_user_analyzed_at
  on public.scan_history (user_id, analyzed_at desc);

alter table public.scan_history enable row level security;

grant select, insert, update, delete on public.scan_history to authenticated;

drop policy if exists "Users can view their own sanitized scan history" on public.scan_history;
create policy "Users can view their own sanitized scan history"
  on public.scan_history
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own sanitized scan history" on public.scan_history;
create policy "Users can insert their own sanitized scan history"
  on public.scan_history
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own sanitized scan history" on public.scan_history;
create policy "Users can update their own sanitized scan history"
  on public.scan_history
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own sanitized scan history" on public.scan_history;
create policy "Users can delete their own sanitized scan history"
  on public.scan_history
  for delete
  to authenticated
  using (auth.uid() = user_id);
