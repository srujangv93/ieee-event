-- 2. HELPERS (security definer = run with the owner's rights) --------
grant usage on schema private to authenticated;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create function private.my_team(p_event uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select team_id from public.team_members
  where event_id = p_event and user_id = (select auth.uid());
$$;

-- Used in policies as "in (select ...)": the database runs it once per
-- query instead of once per row.
create function private.my_teams() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select team_id from public.team_members
  where user_id = (select auth.uid());
$$;

create function private.my_open_events() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.event_id
  from public.team_members m join public.events e on e.id = m.event_id
  where m.user_id = (select auth.uid()) and e.status in ('live', 'ended');
$$;

-- 3. ROW LEVEL SECURITY ----------------------------------------------
alter table public.profiles     enable row level security;
alter table public.events       enable row level security;
alter table public.teams        enable row level security;
alter table public.team_members enable row level security;
alter table public.questions    enable row level security;
alter table public.submissions  enable row level security;

-- Clients may read. All writes go through the functions below or an admin.
revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
grant update (status, ends_at) on public.events to authenticated;
grant select, insert, update, delete on all tables in schema public
  to service_role;
grant usage on schema private to service_role;
grant select, insert, update, delete on all tables in schema private
  to service_role;

create policy "read own profile or admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy "read published events" on public.events
  for select to authenticated
  using (status <> 'draft' or (select private.is_admin()));

create policy "admin updates events" on public.events
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "read own team or admin" on public.teams
  for select to authenticated
  using (id in (select private.my_teams()) or (select private.is_admin()));

create policy "read own team members or admin" on public.team_members
  for select to authenticated
  using (team_id in (select private.my_teams()) or (select private.is_admin()));

create policy "read questions once event is live" on public.questions
  for select to authenticated
  using (event_id in (select private.my_open_events())
         or (select private.is_admin()));

create policy "read own team submissions or admin" on public.submissions
  for select to authenticated
  using (team_id in (select private.my_teams()) or (select private.is_admin()));
