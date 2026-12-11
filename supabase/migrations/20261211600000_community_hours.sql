-- Community hours, part 1: the tracker (Matt, 11 December 2026, design
-- https://claude.ai/artifact/GKLozeZeoef3Y3TZxoURNn, "Go with all
-- recommendations"). docs/specs/community-hours.md holds the rules.
--
-- Each athlete has a target of community hours for the season, set once by an
-- admin for the club, plus extra hours an admin gives chosen athletes under a
-- label the club names (such as "AUSTEAM"). Athletes log hours they did, and
-- a verified parent logs for a child under 18; the committee and admins
-- approve them or send them back with a reason. Nobody approves their own
-- hours, their own child's, or hours they logged.
--
-- Who reads what:
--   - an athlete: their own hours;
--   - a verified parent or guardian: their child's (under 18);
--   - coaches and managers: totals for their own squads' and teams' athletes,
--     never what the hours were for;
--   - the committee and admins: everything.
-- Nothing here is shown to other members: there is no list of who did what.
--
-- The feature is a Club features switch, "communityHours", off until an admin
-- turns it on, and can be for pilot teams only. While it is off every function
-- below returns nothing or refuses.
--
-- The tables are read and written only through the functions below.
-- Additive only: one type, three tables, new functions, and member_todos
-- gains two to-dos (its old body is kept under a new name, as before).

begin;

do $$ begin
  create type public.community_hours_status as enum ('pending', 'approved', 'returned', 'withdrawn');
exception when duplicate_object then null; end $$;

-- The club's target for a season. A season with no row uses the latest
-- earlier season's, so a new season keeps the target until an admin changes it.
create table if not exists public.community_hour_seasons (
  season integer primary key,
  target_hours numeric(5, 1) not null
    check (target_hours >= 0 and target_hours <= 500 and target_hours * 2 = floor(target_hours * 2)),
  -- What the club calls extra hours, such as "AUSTEAM".
  extra_label text not null default 'Extra'
    check (length(btrim(extra_label)) between 1 and 40),
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Extra hours an admin gives one athlete for one season. They don't carry
-- into the next season.
create table if not exists public.community_hour_extras (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  season integer not null,
  hours numeric(5, 1) not null
    check (hours >= 0 and hours <= 500 and hours * 2 = floor(hours * 2)),
  set_by uuid references public.profiles (id) on delete set null,
  set_at timestamptz not null default now(),
  primary key (profile_id, season)
);

-- Hours an athlete did, in half hours, waiting for the committee, approved,
-- sent back with a reason, or withdrawn. Nothing is deleted.
create table if not exists public.community_hour_entries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  season integer not null,
  done_on date not null,
  hours numeric(4, 1) not null
    check (hours > 0 and hours <= 24 and hours * 2 = floor(hours * 2)),
  -- What they did and where.
  what text not null check (length(btrim(what)) between 3 and 300),
  status public.community_hours_status not null default 'pending',
  logged_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  decided_by uuid references public.profiles (id) on delete set null,
  decided_at timestamptz,
  -- Why it was sent back.
  decision_note text check (length(decision_note) <= 300)
);

create index if not exists community_hour_entries_person_idx
  on public.community_hour_entries (profile_id, season);
create index if not exists community_hour_entries_waiting_idx
  on public.community_hour_entries (created_at) where status = 'pending';

alter table public.community_hour_seasons enable row level security;
alter table public.community_hour_extras enable row level security;
alter table public.community_hour_entries enable row level security;

-- An AI assistant's sign-in reads no table (AI-1).
drop policy if exists "no AI assistant sign-ins" on public.community_hour_seasons;
create policy "no AI assistant sign-ins" on public.community_hour_seasons as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.community_hour_extras;
create policy "no AI assistant sign-ins" on public.community_hour_extras as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.community_hour_entries;
create policy "no AI assistant sign-ins" on public.community_hour_entries as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
revoke all on public.community_hour_seasons from public, anon, authenticated;
revoke all on public.community_hour_extras from public, anon, authenticated;
revoke all on public.community_hour_entries from public, anon, authenticated;
grant all on public.community_hour_seasons to service_role;
grant all on public.community_hour_extras to service_role;
grant all on public.community_hour_entries to service_role;

-- ---------------------------------------------------------------------------
-- Who may do what
-- ---------------------------------------------------------------------------

-- The club has turned Community hours on for the signed-in member (pilot
-- teams included), and they're approved.
create or replace function public.community_hours_on()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_approved()
    and coalesce((public.member_features() ->> 'communityHours')::boolean, false);
$$;
revoke execute on function public.community_hours_on() from public, anon, authenticated;

-- Whether a member is under 18, by the checked date of birth, else the one
-- they gave, else the under-18 mark.
create or replace function public.community_hours_child(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select public.is_minor(coalesce(p.date_of_birth, p.declared_date_of_birth), p.under_17)
    from public.profiles p where p.id = p_profile_id
  ), false);
$$;
revoke execute on function public.community_hours_child(uuid) from public, anon, authenticated;

-- The signed-in member is a verified parent or guardian of this child under 18.
create or replace function public.community_hours_parent_of(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_verified_guardian_of(p_profile_id) and public.community_hours_child(p_profile_id);
$$;
revoke execute on function public.community_hours_parent_of(uuid) from public, anon, authenticated;

-- Logging, changing and withdrawing hours: the athlete, or a verified parent
-- for a child under 18.
create or replace function public.can_log_community_hours_for(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.community_hours_on()
    and public.is_club_athlete(p_profile_id)
    and (p_profile_id = auth.uid() or public.community_hours_parent_of(p_profile_id));
$$;
revoke execute on function public.can_log_community_hours_for(uuid) from public, anon, authenticated;

-- Reading what someone's hours were for: them, their verified parent while
-- they're under 18, the committee and admins.
create or replace function public.can_see_community_hours_of(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.community_hours_on()
    and (
      p_profile_id = auth.uid()
      or public.community_hours_parent_of(p_profile_id)
      or public.is_committee()
    );
$$;
revoke execute on function public.can_see_community_hours_of(uuid) from public, anon, authenticated;

-- Approving or sending back: the committee and admins, never for their own
-- hours, their own child's, or hours they logged themselves.
create or replace function public.can_decide_community_hours(p_profile_id uuid, p_logged_by uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.community_hours_on()
    and public.is_committee()
    and p_profile_id <> auth.uid()
    and p_logged_by is distinct from auth.uid()
    and not public.is_guardian_of(auth.uid(), p_profile_id);
$$;
revoke execute on function public.can_decide_community_hours(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Targets and totals
-- ---------------------------------------------------------------------------

-- The club's target and its name for extra hours in a season: that season's
-- own, else the latest earlier season's, else none yet.
create or replace function public.community_hours_target(p_season integer)
returns table (target_hours numeric, extra_label text, is_set boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(s.target_hours, 0), coalesce(s.extra_label, 'Extra'), s.season is not null
  from (select true) x
  left join lateral (
    select c.season, c.target_hours, c.extra_label
    from public.community_hour_seasons c
    where c.season <= p_season
    order by c.season desc
    limit 1
  ) s on true;
$$;
revoke execute on function public.community_hours_target(integer) from public, anon, authenticated;

-- One athlete's season in numbers. No access check: callers decide.
create or replace function public.community_hours_totals(p_profile_id uuid, p_season integer)
returns table (
  target_hours numeric,
  extra_hours numeric,
  approved_hours numeric,
  pending_hours numeric,
  returned_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.target_hours,
    coalesce((
      select x.hours from public.community_hour_extras x
      where x.profile_id = p_profile_id and x.season = p_season
    ), 0),
    coalesce(sum(e.hours) filter (where e.status = 'approved'), 0),
    coalesce(sum(e.hours) filter (where e.status = 'pending'), 0),
    (count(*) filter (where e.status = 'returned'))::integer
  from public.community_hours_target(p_season) t
  left join public.community_hour_entries e
    on e.profile_id = p_profile_id and e.season = p_season
  group by t.target_hours;
$$;
revoke execute on function public.community_hours_totals(uuid, integer) from public, anon, authenticated;

-- What the tabs need: the season's target, the member's own hours and their
-- children's, how many logs wait for them to approve, and whether they see
-- athletes' totals. Null while the feature is off for them.
create or replace function public.community_hours_home()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.community_hours_on() then null else jsonb_build_object(
    'season', public.conduct_season(),
    'target_hours', t.target_hours,
    'extra_label', t.extra_label,
    'target_set', t.is_set,
    'people', coalesce((
      select jsonb_agg(jsonb_build_object(
        'profile_id', p.id,
        'full_name', public.member_display_name(p.id),
        'relation', case when p.id = auth.uid() then 'self' else 'guardian' end,
        'target_hours', s.target_hours,
        'extra_hours', s.extra_hours,
        'approved_hours', s.approved_hours,
        'pending_hours', s.pending_hours,
        'returned_count', s.returned_count
      ) order by (p.id = auth.uid()) desc, public.member_display_name(p.id))
      from public.profiles p
      cross join lateral public.community_hours_totals(p.id, public.conduct_season()) s
      where public.can_log_community_hours_for(p.id)
    ), '[]'::jsonb),
    'can_approve', public.is_committee(),
    'to_approve', case when public.is_committee() then (
      select count(*)::integer from public.community_hour_entries e
      where e.status = 'pending' and public.can_decide_community_hours(e.profile_id, e.logged_by)
    ) else 0 end,
    'sees_athletes', public.is_committee() or exists (
      select 1
      from public.team_members staff
      join public.teams g on g.id = staff.team_id and not g.archived
      where staff.profile_id = auth.uid() and staff.team_role in ('coach', 'manager')
        and (
          (staff.team_role = 'coach' and public.has_role('coach'))
          or (staff.team_role = 'manager' and public.has_role('manager'))
        )
    ),
    'can_set', public.is_admin()
  ) end
  from public.community_hours_target(public.conduct_season()) t;
$$;
revoke execute on function public.community_hours_home() from public, anon;
grant execute on function public.community_hours_home() to authenticated;

-- One athlete's logs, newest first, every season: for them, their verified
-- parent, the committee and admins.
create or replace function public.community_hour_entries_of(p_profile_id uuid)
returns table (
  id uuid,
  season integer,
  done_on date,
  hours numeric,
  what text,
  status public.community_hours_status,
  logged_by_name text,
  created_at timestamptz,
  decided_by_name text,
  decided_at timestamptz,
  decision_note text,
  can_change boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.season, e.done_on, e.hours, e.what, e.status,
    case when e.logged_by is distinct from e.profile_id then public.member_display_name(e.logged_by) end,
    e.created_at,
    public.member_display_name(e.decided_by), e.decided_at, e.decision_note,
    e.status in ('pending', 'returned') and public.can_log_community_hours_for(e.profile_id)
  from public.community_hour_entries e
  where e.profile_id = p_profile_id
    and e.status <> 'withdrawn'
    and public.can_see_community_hours_of(p_profile_id)
  order by e.done_on desc, e.created_at desc;
$$;
revoke execute on function public.community_hour_entries_of(uuid) from public, anon;
grant execute on function public.community_hour_entries_of(uuid) to authenticated;

-- Checks a log's date, hours and words, the same for a new one and a change.
create or replace function public.check_community_hours(p_done_on date, p_hours numeric, p_what text)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if p_done_on is null or p_done_on > public.club_today() then
    raise exception 'Choose the day you did the hours. It can’t be in the future.';
  end if;
  if p_done_on < public.club_today() - 365 then
    raise exception 'Hours can be logged for up to a year back.';
  end if;
  if p_hours is null or p_hours <= 0 or p_hours > 24 or p_hours * 2 <> floor(p_hours * 2) then
    raise exception 'Enter the hours in half hours, from 0.5 to 24.';
  end if;
  if length(btrim(coalesce(p_what, ''))) < 3 then
    raise exception 'Say what you did and where.';
  end if;
  if length(btrim(p_what)) > 300 then
    raise exception 'Keep what you did to 300 letters.';
  end if;
end;
$$;
revoke execute on function public.check_community_hours(date, numeric, text) from public, anon, authenticated;

-- An athlete logs hours they did, or a verified parent logs them for a child.
-- They wait for the committee.
create or replace function public.log_community_hours(
  p_profile_id uuid,
  p_done_on date,
  p_hours numeric,
  p_what text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.can_log_community_hours_for(p_profile_id) then
    raise exception 'You can’t log community hours for this person.';
  end if;
  perform public.check_community_hours(p_done_on, p_hours, p_what);
  if (
    select count(*) from public.community_hour_entries e
    where e.profile_id = p_profile_id and e.status = 'pending'
  ) >= 30 then
    raise exception 'There are already 30 logs waiting for approval. Wait for the committee to look at them.';
  end if;

  insert into public.community_hour_entries (profile_id, season, done_on, hours, what, logged_by)
  values (p_profile_id, public.conduct_season(), p_done_on, p_hours, btrim(p_what), auth.uid())
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.log_community_hours(uuid, date, numeric, text) from public, anon;
grant execute on function public.log_community_hours(uuid, date, numeric, text) to authenticated;

-- Changing a log that is waiting or was sent back puts it back in the
-- committee's list. An approved log can't be changed.
create or replace function public.change_community_hours(
  p_id uuid,
  p_done_on date,
  p_hours numeric,
  p_what text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.community_hour_entries;
begin
  select * into v_entry from public.community_hour_entries where id = p_id for update;
  if v_entry.id is null or not public.can_log_community_hours_for(v_entry.profile_id) then
    raise exception 'You can’t change these community hours.';
  end if;
  if v_entry.status not in ('pending', 'returned') then
    raise exception 'These hours have been approved or withdrawn, so they can’t be changed.';
  end if;
  perform public.check_community_hours(p_done_on, p_hours, p_what);

  update public.community_hour_entries
  set done_on = p_done_on, hours = p_hours, what = btrim(p_what), status = 'pending',
      logged_by = auth.uid(), decided_by = null, decided_at = null, decision_note = null,
      updated_at = now()
  where id = p_id;
end;
$$;
revoke execute on function public.change_community_hours(uuid, date, numeric, text) from public, anon;
grant execute on function public.change_community_hours(uuid, date, numeric, text) to authenticated;

-- Withdrawing a log that is waiting or was sent back. It is kept, marked
-- withdrawn, and no longer shows or counts.
create or replace function public.withdraw_community_hours(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.community_hour_entries;
begin
  select * into v_entry from public.community_hour_entries where id = p_id for update;
  if v_entry.id is null or not public.can_log_community_hours_for(v_entry.profile_id) then
    raise exception 'You can’t withdraw these community hours.';
  end if;
  if v_entry.status not in ('pending', 'returned') then
    raise exception 'These hours have been approved or withdrawn already.';
  end if;

  update public.community_hour_entries
  set status = 'withdrawn', updated_at = now()
  where id = p_id;
end;
$$;
revoke execute on function public.withdraw_community_hours(uuid) from public, anon;
grant execute on function public.withdraw_community_hours(uuid) to authenticated;

-- Logs waiting for the signed-in committee member or admin, oldest first.
-- Their own, their child's and ones they logged are left for someone else.
create or replace function public.community_hours_to_approve()
returns table (
  id uuid,
  profile_id uuid,
  full_name text,
  is_child boolean,
  done_on date,
  hours numeric,
  what text,
  logged_by_name text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.profile_id, public.member_display_name(e.profile_id),
    public.community_hours_child(e.profile_id), e.done_on, e.hours, e.what,
    case when e.logged_by is distinct from e.profile_id then public.member_display_name(e.logged_by) end,
    e.created_at
  from public.community_hour_entries e
  where e.status = 'pending'
    and public.can_decide_community_hours(e.profile_id, e.logged_by)
  order by e.created_at, e.id;
$$;
revoke execute on function public.community_hours_to_approve() from public, anon;
grant execute on function public.community_hours_to_approve() to authenticated;

-- The committee or an admin approves a log, or sends it back with a reason.
create or replace function public.decide_community_hours(p_id uuid, p_approve boolean, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.community_hour_entries;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  select * into v_entry from public.community_hour_entries where id = p_id for update;
  if v_entry.id is null or not public.can_decide_community_hours(v_entry.profile_id, v_entry.logged_by) then
    raise exception 'You can’t approve these community hours.';
  end if;
  if v_entry.status <> 'pending' then
    raise exception 'These hours aren’t waiting for approval any more.';
  end if;
  if p_approve is null then
    raise exception 'Choose approve or send back.';
  end if;
  if not p_approve and (v_note is null or length(v_note) < 3) then
    raise exception 'Say why you’re sending these hours back.';
  end if;
  if length(coalesce(v_note, '')) > 300 then
    raise exception 'Keep the reason to 300 letters.';
  end if;

  update public.community_hour_entries
  set status = case when p_approve then 'approved' else 'returned' end::public.community_hours_status,
      decided_by = auth.uid(), decided_at = now(),
      decision_note = case when p_approve then null else v_note end,
      updated_at = now()
  where id = p_id;
end;
$$;
revoke execute on function public.decide_community_hours(uuid, boolean, text) from public, anon;
grant execute on function public.decide_community_hours(uuid, boolean, text) to authenticated;

-- Athletes' totals this season: every athlete for the committee and admins,
-- and their own squads' and teams' athletes for coaches and managers. Totals
-- only: what the hours were for stays with the athlete, their parents and
-- the committee.
create or replace function public.community_hours_progress()
returns table (
  profile_id uuid,
  full_name text,
  is_child boolean,
  groups text,
  target_hours numeric,
  extra_hours numeric,
  approved_hours numeric,
  pending_hours numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, public.member_display_name(p.id), public.community_hours_child(p.id),
    (
      select string_agg(g.name, ', ' order by (g.kind = 'squad') desc, g.name)
      from public.team_members m
      join public.teams g on g.id = m.team_id and not g.archived
      where m.profile_id = p.id and m.team_role = 'athlete'
    ),
    s.target_hours, s.extra_hours, s.approved_hours, s.pending_hours
  from public.profiles p
  cross join lateral public.community_hours_totals(p.id, public.conduct_season()) s
  where public.community_hours_on()
    and public.is_club_athlete(p.id)
    and (public.is_committee() or public.coaches_athlete(p.id) or public.manages_athlete(p.id))
  order by public.member_display_name(p.id), p.id;
$$;
revoke execute on function public.community_hours_progress() from public, anon;
grant execute on function public.community_hours_progress() to authenticated;

-- ---------------------------------------------------------------------------
-- What admins set
-- ---------------------------------------------------------------------------

-- The season's target for every athlete, and what the club calls extra hours.
create or replace function public.admin_set_community_hours_target(p_hours numeric, p_extra_label text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_label text := btrim(coalesce(p_extra_label, ''));
begin
  if not (public.is_admin() and public.community_hours_on()) then
    raise exception 'Only an admin sets the community hours target.';
  end if;
  if p_hours is null or p_hours < 0 or p_hours > 500 or p_hours * 2 <> floor(p_hours * 2) then
    raise exception 'Enter the target in half hours, from 0 to 500.';
  end if;
  if length(v_label) < 1 or length(v_label) > 40 then
    raise exception 'Give extra hours a name of up to 40 letters, such as “Extra”.';
  end if;

  insert into public.community_hour_seasons (season, target_hours, extra_label, updated_by)
  values (public.conduct_season(), p_hours, v_label, auth.uid())
  on conflict (season) do update
    set target_hours = excluded.target_hours, extra_label = excluded.extra_label,
        updated_by = excluded.updated_by, updated_at = now();
end;
$$;
revoke execute on function public.admin_set_community_hours_target(numeric, text) from public, anon;
grant execute on function public.admin_set_community_hours_target(numeric, text) to authenticated;

-- Extra hours for one athlete this season, on top of the club's target. Zero
-- takes them away. An admin who is also an athlete can't set their own.
create or replace function public.admin_set_extra_community_hours(p_profile_id uuid, p_hours numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.is_admin() and public.community_hours_on()) then
    raise exception 'Only an admin sets extra community hours.';
  end if;
  if p_profile_id = auth.uid() then
    raise exception 'Another admin sets your own extra hours.';
  end if;
  if not public.is_club_athlete(p_profile_id) then
    raise exception 'Extra hours are for athletes.';
  end if;
  if p_hours is null or p_hours < 0 or p_hours > 500 or p_hours * 2 <> floor(p_hours * 2) then
    raise exception 'Enter extra hours in half hours, from 0 to 500.';
  end if;

  insert into public.community_hour_extras (profile_id, season, hours, set_by)
  values (p_profile_id, public.conduct_season(), p_hours, auth.uid())
  on conflict (profile_id, season) do update
    set hours = excluded.hours, set_by = excluded.set_by, set_at = now();
end;
$$;
revoke execute on function public.admin_set_extra_community_hours(uuid, numeric) from public, anon;
grant execute on function public.admin_set_extra_community_hours(uuid, numeric) to authenticated;

-- ---------------------------------------------------------------------------
-- To-dos (and their notifications): logs to approve, and logs sent back
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'member_todos_before_community_hours'
  ) then
    alter function public.member_todos(uuid, timestamptz) rename to member_todos_before_community_hours;
  end if;
end;
$$;

revoke execute on function public.member_todos_before_community_hours(uuid, timestamptz) from public, anon, authenticated;

create or replace function public.member_todos(p_profile_id uuid, p_now timestamptz default now())
returns table (todo_key text, title text, detail text, href text)
language plpgsql
set search_path = ''
as $$
declare
  v_old_claims text;
  v_old_sub text;
  r record;
  v_n int;
begin
  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);

  for r in select * from public.member_todos_before_community_hours(p_profile_id, p_now) loop
    todo_key := r.todo_key; title := r.title; detail := r.detail; href := r.href;
    return next;
  end loop;

  perform set_config('request.jwt.claims', json_build_object('sub', p_profile_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_profile_id::text, true);

  if public.community_hours_on() then
    -- Logs waiting for the committee: one to-do, and at most one notification a day.
    select count(*)::int into v_n from public.community_hours_to_approve();
    if v_n > 0 then
      todo_key := 'community-hours-approve:' || to_char((p_now at time zone public.club_timezone())::date, 'YYYY-MM-DD');
      title := 'Approve ' || v_n || case when v_n = 1 then ' log' else ' logs' end || ' of community hours';
      detail := 'Athletes are waiting to have their hours counted';
      href := '/community-hours/approve';
      return next;
    end if;

    -- Logs sent back to the member, or to their child. No reason here: a
    -- notification can show on a locked phone.
    for r in
      select e.id, e.profile_id, public.member_display_name(e.profile_id) as full_name
      from public.community_hour_entries e
      where e.status = 'returned' and public.can_log_community_hours_for(e.profile_id)
      order by e.decided_at, e.id
    loop
      todo_key := 'community-hours-returned:' || r.id;
      title := case when r.profile_id = p_profile_id then 'Fix your community hours'
        else 'Fix ' || coalesce(r.full_name, 'your child') || '’s community hours' end;
      detail := 'The committee sent a log back';
      href := '/community-hours/person?profile=' || r.profile_id;
      return next;
    end loop;
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
end;
$$;

revoke execute on function public.member_todos(uuid, timestamptz) from public, anon, authenticated;

commit;
