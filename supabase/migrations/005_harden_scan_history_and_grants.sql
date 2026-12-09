-- CyberSentinel Phase 06.1: Non-destructive RLS & Function Grant Hardening
-- Optimizes scan_history RLS predicates with InitPlan (select auth.uid())
-- and restricts trigger function execution privileges.

revoke all on public.scan_history from anon, public;
grant select, insert, update, delete on public.scan_history to authenticated;

drop policy if exists "Users can view their own sanitized scan history" on public.scan_history;
create policy "Users can view their own sanitized scan history"
  on public.scan_history
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own sanitized scan history" on public.scan_history;
create policy "Users can insert their own sanitized scan history"
  on public.scan_history
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own sanitized scan history" on public.scan_history;
create policy "Users can update their own sanitized scan history"
  on public.scan_history
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own sanitized scan history" on public.scan_history;
create policy "Users can delete their own sanitized scan history"
  on public.scan_history
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke execute on function public.handle_new_user() from public, anon, authenticated;
