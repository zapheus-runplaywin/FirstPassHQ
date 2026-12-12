-- Temporary team places, tours for squads, bringing athletes in for a tour
-- and marking a team's athletes Not touring (docs/specs/tours.md, TOUR-9 to
-- TOUR-12; Matt, 12 December 2026, thread "Add tour rosters and tasks for
-- managers": "Go, head coach and admins").
--
-- A temporary place puts an athlete in a team between two dates while they
-- keep their own team. For those dates the place is an ordinary row in
-- team_members (marked with the place), so rosters, chat groups, fixtures,
-- game goals and attendance all count them, and the one-team-per-athlete
-- rule skips it. sync_temporary_places() adds the row on the first day and
-- takes it away after the last; anything recorded while they were there
-- stays with the team.
--
-- Additive only: two tables, nullable columns on team_members and tours,
-- new functions, and new versions of existing ones. Nothing is dropped
-- except the old five-argument admin_save_tour, replaced by one that takes
-- the same five arguments and three more with defaults.

begin;

-- ---------------------------------------------------------------------------
-- Tables and columns
-- ---------------------------------------------------------------------------

create table if not exists public.team_temporary_places (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  starts_on date not null,
  ends_on date not null,
  -- Set when the place is for a tour: its days follow the tour's.
  tour_id uuid references public.tours (id) on delete cascade,
  given_by uuid references public.profiles (id) on delete set null,
  given_at timestamptz not null default now(),
  constraint team_temporary_places_days check (ends_on >= starts_on and ends_on - starts_on <= 92),
  constraint team_temporary_places_one_per_tour unique (tour_id, team_id, profile_id)
);
create index if not exists team_temporary_places_team_idx on public.team_temporary_places (team_id);
create index if not exists team_temporary_places_profile_idx on public.team_temporary_places (profile_id);
alter table public.team_temporary_places enable row level security;
drop policy if exists "no AI assistant sign-ins" on public.team_temporary_places;
create policy "no AI assistant sign-ins" on public.team_temporary_places
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
revoke all on public.team_temporary_places from public, anon, authenticated;
grant all on public.team_temporary_places to service_role;

create table if not exists public.tour_not_touring (
  tour_id uuid not null references public.tours (id) on delete cascade,
  team_id uuid not null references public.teams (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  marked_by uuid references public.profiles (id) on delete set null,
  marked_at timestamptz not null default now(),
  primary key (tour_id, team_id, profile_id)
);
alter table public.tour_not_touring enable row level security;
drop policy if exists "no AI assistant sign-ins" on public.tour_not_touring;
create policy "no AI assistant sign-ins" on public.tour_not_touring
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
revoke all on public.tour_not_touring from public, anon, authenticated;
grant all on public.tour_not_touring to service_role;

-- The temporary place a row comes from, and its last day; null for a
-- permanent place. The app reads temporary_until to label it.
alter table public.team_members
  add column if not exists temporary_place_id uuid
    references public.team_temporary_places (id) on delete cascade,
  add column if not exists temporary_until date;
create index if not exists team_members_temporary_place_idx
  on public.team_members (temporary_place_id) where temporary_place_id is not null;

alter table public.tours
  add column if not exists bring_in boolean not null default false,
  -- Off: only from the team's squad. On: from any of this season's squads
  -- and teams too (Matt, 12 December 2026).
  add column if not exists bring_in_outside boolean not null default false,
  add column if not exists place_days_before smallint not null default 2,
  add column if not exists place_days_after smallint not null default 1;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'tours_place_days') then
    alter table public.tours add constraint tours_place_days
      check (place_days_before between 0 and 7 and place_days_after between 0 and 7);
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- One team per athlete: a temporary place doesn't count
-- ---------------------------------------------------------------------------

create or replace function public.athlete_other_group(
  p_profile_id uuid,
  p_team_id uuid
)
returns public.teams
language sql
stable
security definer
set search_path = ''
as $$
  select o.*
  from public.teams g
  join public.team_members m on m.profile_id = p_profile_id and m.team_role = 'athlete'
    and m.temporary_place_id is null
  join public.teams o on o.id = m.team_id
  where g.id = p_team_id
    and o.id <> g.id
    and o.kind = g.kind
    and o.season = g.season
    and not o.archived
  order by o.sort_order, o.name
  limit 1;
$$;
revoke execute on function public.athlete_other_group(uuid, uuid) from public, anon, authenticated;

create or replace function public.check_one_group_per_athlete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group public.teams;
  v_other public.teams;
  v_name text;
begin
  -- A temporary place sits beside the athlete's own team (TOUR-9).
  if new.team_role <> 'athlete' or new.temporary_place_id is not null then
    return null;
  end if;
  select * into v_group from public.teams where id = new.team_id;
  if v_group.archived then
    return null;
  end if;
  -- Two saves at once for the same athlete take turns, so both can't pass.
  perform pg_advisory_xact_lock(hashtext('one_group_per_athlete'), hashtext(new.profile_id::text));
  v_other := public.athlete_other_group(new.profile_id, new.team_id);
  if v_other.id is not null then
    select coalesce(nullif(preferred_name, ''), full_name, email, 'This athlete')
    into v_name from public.profiles where id = new.profile_id;
    raise exception '% is already in %. An athlete can be in only one % at a time.',
      v_name, v_other.name, v_group.kind
      using errcode = '23505';
  end if;
  return null;
end;
$$;
revoke execute on function public.check_one_group_per_athlete() from public, anon, authenticated;

drop trigger if exists team_members_one_group_per_athlete on public.team_members;
create trigger team_members_one_group_per_athlete
  after insert or update of team_id, profile_id, team_role, temporary_place_id on public.team_members
  for each row execute function public.check_one_group_per_athlete();

create or replace function public.check_one_group_per_athlete_on_restore()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile uuid;
  v_other public.teams;
  v_name text;
begin
  if new.archived or not (old.archived or new.season <> old.season or new.kind <> old.kind) then
    return new;
  end if;
  for v_profile in
    select profile_id from public.team_members
    where team_id = new.id and team_role = 'athlete' and temporary_place_id is null
  loop
    select o.* into v_other
    from public.team_members m
    join public.teams o on o.id = m.team_id
    where m.profile_id = v_profile and m.team_role = 'athlete' and m.temporary_place_id is null
      and o.id <> new.id and o.kind = new.kind and o.season = new.season and not o.archived
    limit 1;
    if v_other.id is not null then
      select coalesce(nullif(preferred_name, ''), full_name, email, 'An athlete')
      into v_name from public.profiles where id = v_profile;
      raise exception '% is in % now. Take them out of one of them first: an athlete can be in only one % at a time.',
        v_name, v_other.name, new.kind
        using errcode = '23505';
    end if;
  end loop;
  return new;
end;
$$;
revoke execute on function public.check_one_group_per_athlete_on_restore() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Keeping team_members in step with the places
-- ---------------------------------------------------------------------------

-- Adds the team_members row of each place that is on today, and takes away
-- the row of each that isn't (ended, not started, or its athlete no longer
-- approved). A permanent place in the same team is never touched: the
-- athlete is already there. A place that can't be added (say they coach in
-- that squad) is left for the next run. Returns how many rows changed.
create or replace function public.sync_temporary_places()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := public.club_today();
  v_place record;
  v_changed integer := 0;
  v_n integer;
begin
  delete from public.team_members m
  using public.team_temporary_places p
  where m.temporary_place_id = p.id
    and (v_today < p.starts_on or v_today > p.ends_on
      or not exists (select 1 from public.profiles pr where pr.id = p.profile_id and pr.status = 'approved'));
  get diagnostics v_n = row_count;
  v_changed := v_changed + v_n;

  -- A place whose last day moved keeps its label right.
  update public.team_members m
  set temporary_until = p.ends_on
  from public.team_temporary_places p
  where m.temporary_place_id = p.id and m.temporary_until is distinct from p.ends_on;

  for v_place in
    select p.* from public.team_temporary_places p
    join public.teams t on t.id = p.team_id and not t.archived
    join public.profiles pr on pr.id = p.profile_id and pr.status = 'approved'
    where v_today between p.starts_on and p.ends_on
      and not exists (
        select 1 from public.team_members m
        where m.team_id = p.team_id and m.profile_id = p.profile_id
      )
  loop
    begin
      insert into public.team_members
        (team_id, profile_id, team_role, selection, temporary_place_id, temporary_until)
      select v_place.team_id, v_place.profile_id, 'athlete',
        case when t.kind = 'team' then 'touring'::public.team_selection end,
        v_place.id, v_place.ends_on
      from public.teams t where t.id = v_place.team_id;
      v_changed := v_changed + 1;
    exception when others then
      raise notice 'Temporary place % not added: %', v_place.id, sqlerrm;
    end;
  end loop;
  return v_changed;
end;
$$;
revoke execute on function public.sync_temporary_places() from public, anon, authenticated;

-- Runs at the start of each club day (hourly, so any time zone is covered).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if exists (select 1 from cron.job where jobname = 'sync-temporary-places') then
      perform cron.unschedule('sync-temporary-places');
    end if;
    perform cron.schedule('sync-temporary-places', '5 * * * *', 'select public.sync_temporary_places()');
  else
    raise notice 'pg_cron is not available here, so temporary places are not synced on a timer';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Who is on a tour
-- ---------------------------------------------------------------------------

-- Whether an athlete of the team was marked Not touring for this tour.
create or replace function public.tour_not_touring_of(p_tour_id uuid, p_team_id uuid, p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.tour_not_touring n
    where n.tour_id = p_tour_id and n.team_id = p_team_id and n.profile_id = p_profile_id
  );
$$;
revoke execute on function public.tour_not_touring_of(uuid, uuid, uuid) from public, anon, authenticated;

-- The people on a touring team for this tour: its athletes, coaches,
-- managers and physios, less athletes marked Not touring, plus the athletes
-- brought in for the tour (even before their place starts, so they can be
-- given tasks ahead).
create or replace function public.tour_people(p_tour_id uuid, p_team_id uuid)
returns table (profile_id uuid, full_name text, team_role text, is_minor boolean, brought_in boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select x.profile_id, x.full_name, x.team_role, x.is_minor, x.brought_in
  from (
    select distinct on (p.id) p.id as profile_id, public.member_display_name(p.id) as full_name,
      tm.team_role::text as team_role,
      public.is_minor(coalesce(p.date_of_birth, p.declared_date_of_birth), p.under_17) as is_minor,
      false as brought_in
    from public.team_members tm
    join public.profiles p on p.id = tm.profile_id
    where tm.team_id = p_team_id
      and tm.team_role in ('athlete', 'coach', 'manager', 'physio')
      and tm.temporary_place_id is null
      and p.status = 'approved'
      and not (tm.team_role = 'athlete' and public.tour_not_touring_of(p_tour_id, p_team_id, p.id))
    order by p.id,
      case tm.team_role when 'manager' then 0 when 'coach' then 1 when 'physio' then 2 else 3 end
  ) x
  union all
  select p.id, public.member_display_name(p.id), 'athlete',
    public.is_minor(coalesce(p.date_of_birth, p.declared_date_of_birth), p.under_17), true
  from public.team_temporary_places tp
  join public.profiles p on p.id = tp.profile_id and p.status = 'approved'
  where tp.tour_id = p_tour_id and tp.team_id = p_team_id
    and not exists (
      select 1 from public.team_members tm
      where tm.team_id = p_team_id and tm.profile_id = p.id and tm.temporary_place_id is null
        and tm.team_role in ('athlete', 'coach', 'manager', 'physio')
    );
$$;
revoke execute on function public.tour_people(uuid, uuid) from public, anon, authenticated;

create or replace function public.tour_is_on(p_tour_id uuid, p_team_id uuid, p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.tour_people(p_tour_id, p_team_id) x where x.profile_id = p_profile_id);
$$;
revoke execute on function public.tour_is_on(uuid, uuid, uuid) from public, anon, authenticated;

-- Who sees a touring team's roster (TOUR-2, TOUR-11): admins; the team's
-- coaches, managers and physios; everyone on the tour; and the parents of
-- an athlete on it. An athlete marked Not touring, and a parent whose only
-- child in the team is, no longer see it.
create or replace function public.can_see_tour_team(p_tour_id uuid, p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.tours_on()
    and public.tour_has_team(p_tour_id, p_team_id)
    and (
      public.is_admin()
      or exists (
        select 1 from public.team_members tm
        join public.teams t on t.id = tm.team_id
        where tm.team_id = p_team_id and tm.profile_id = auth.uid() and not t.archived
          and tm.team_role in ('coach', 'manager', 'physio')
      )
      or public.tour_is_on(p_tour_id, p_team_id, auth.uid())
      or exists (
        select 1 from public.guardianships g
        where g.guardian_id = auth.uid()
          and public.tour_is_on(p_tour_id, p_team_id, g.athlete_id)
      )
    );
$$;

-- The team's head coach (TOUR-10). Admins too, where the tour allows it.
create or replace function public.can_bring_in_for_tour(p_tour_id uuid, p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.tours_on()
    and public.tour_has_team(p_tour_id, p_team_id)
    and coalesce((select t.bring_in from public.tours t where t.id = p_tour_id), false)
    and (select g.kind from public.teams g where g.id = p_team_id) = 'team'
    and (
      public.is_admin()
      or (public.has_role('coach') and exists (
        select 1 from public.team_members tm
        join public.teams t on t.id = tm.team_id
        where tm.team_id = p_team_id and tm.profile_id = auth.uid()
          and tm.team_role = 'coach' and tm.coach_title = 'head_coach'
          and tm.temporary_place_id is null and not t.archived
      ))
    );
$$;
revoke execute on function public.can_bring_in_for_tour(uuid, uuid) from public, anon;
grant execute on function public.can_bring_in_for_tour(uuid, uuid) to authenticated;

-- Admins, the team's head coach and the team's managers (TOUR-11).
create or replace function public.can_mark_not_touring(p_tour_id uuid, p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.tours_on()
    and public.tour_has_team(p_tour_id, p_team_id)
    and (
      public.is_admin()
      or exists (
        select 1 from public.team_members tm
        join public.teams t on t.id = tm.team_id
        where tm.team_id = p_team_id and tm.profile_id = auth.uid()
          and tm.temporary_place_id is null and not t.archived
          and ((tm.team_role = 'coach' and tm.coach_title = 'head_coach' and public.has_role('coach'))
            or (tm.team_role = 'manager' and public.has_role('manager')))
      )
    );
$$;
revoke execute on function public.can_mark_not_touring(uuid, uuid) from public, anon;
grant execute on function public.can_mark_not_touring(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Bringing athletes in, and Not touring
-- ---------------------------------------------------------------------------

-- Who can be brought in: athletes of the team's squad, and where the tour
-- allows it any other athlete in this season's squads and teams (squad
-- first). Never the team's own athletes, anyone already brought in, or an
-- athlete touring with another team on the same tour: nobody moves between
-- touring teams (Matt, 12 December 2026).
create or replace function public.tour_bring_in_choices(p_tour_id uuid, p_team_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.can_bring_in_for_tour(p_tour_id, p_team_id) then coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', x.id, 'name', x.name, 'group', x.group_name, 'in_squad', x.in_squad, 'is_minor', x.is_minor
    ) order by x.in_squad desc, x.sort_order, x.name)
    from (
      select distinct on (p.id) p.id, public.member_display_name(p.id) as name,
        g.name as group_name, g.sort_order,
        (g.id = t.squad_id or g.squad_id = t.squad_id) and t.squad_id is not null as in_squad,
        public.is_minor(coalesce(p.date_of_birth, p.declared_date_of_birth), p.under_17) as is_minor
      from public.teams t
      join public.teams g on g.season = t.season and not g.archived and g.id <> t.id
      join public.team_members m on m.team_id = g.id and m.team_role = 'athlete'
        and m.temporary_place_id is null
      join public.profiles p on p.id = m.profile_id and p.status = 'approved'
      where t.id = p_team_id
        and not exists (
          select 1 from public.team_members own
          where own.team_id = p_team_id and own.profile_id = p.id and own.temporary_place_id is null
        )
        and not exists (
          select 1 from public.team_temporary_places tp
          where tp.tour_id = p_tour_id and tp.team_id = p_team_id and tp.profile_id = p.id
        )
        and not exists (
          select 1 from public.tour_teams ot
          where ot.tour_id = p_tour_id and ot.team_id <> p_team_id
            and public.tour_is_on(p_tour_id, ot.team_id, p.id)
        )
        and (
          (t.squad_id is not null and (g.id = t.squad_id or g.squad_id = t.squad_id))
          or (select tr.bring_in_outside from public.tours tr where tr.id = p_tour_id)
        )
      order by p.id, ((g.id = t.squad_id or g.squad_id = t.squad_id) and t.squad_id is not null) desc,
        g.kind desc, g.sort_order
    ) x
  ), '[]'::jsonb) end;
$$;
revoke execute on function public.tour_bring_in_choices(uuid, uuid) from public, anon;
grant execute on function public.tour_bring_in_choices(uuid, uuid) to authenticated;

create or replace function public.bring_in_for_tour(p_tour_id uuid, p_team_id uuid, p_profile_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tour public.tours;
  v_id uuid;
begin
  if not public.can_bring_in_for_tour(p_tour_id, p_team_id) then
    raise exception 'Only an admin or the team''s head coach brings athletes in, on a tour that allows it.'
      using errcode = '42501';
  end if;
  if not exists (
    select 1 from jsonb_array_elements(public.tour_bring_in_choices(p_tour_id, p_team_id)) c
    where c ->> 'id' = p_profile_id::text
  ) then
    raise exception 'Bring in an athlete from this season''s squads and teams who isn''t in the team.';
  end if;
  select * into v_tour from public.tours where id = p_tour_id;
  insert into public.team_temporary_places (team_id, profile_id, starts_on, ends_on, tour_id, given_by)
  values (p_team_id, p_profile_id, v_tour.starts_on - v_tour.place_days_before,
    v_tour.ends_on + v_tour.place_days_after, p_tour_id, auth.uid())
  returning id into v_id;
  perform public.sync_temporary_places();
  return v_id;
end;
$$;
revoke execute on function public.bring_in_for_tour(uuid, uuid, uuid) from public, anon;
grant execute on function public.bring_in_for_tour(uuid, uuid, uuid) to authenticated;

-- Takes a brought-in athlete off the tour: their temporary place goes, and
-- any of their tasks not done go back to the managers to give out.
create or replace function public.take_off_tour(p_tour_id uuid, p_team_id uuid, p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.is_admin() and public.tours_on() and public.tour_has_team(p_tour_id, p_team_id))
     and not public.can_bring_in_for_tour(p_tour_id, p_team_id) then
    raise exception 'Only an admin or the team''s head coach takes a brought-in athlete off.'
      using errcode = '42501';
  end if;
  delete from public.team_temporary_places
  where tour_id = p_tour_id and team_id = p_team_id and profile_id = p_profile_id;
  perform public.unassign_from_tour(p_tour_id, p_team_id, p_profile_id);
end;
$$;
revoke execute on function public.take_off_tour(uuid, uuid, uuid) from public, anon;
grant execute on function public.take_off_tour(uuid, uuid, uuid) to authenticated;

-- Hands back every task of someone no longer on the tour that isn't done.
create or replace function public.unassign_from_tour(p_tour_id uuid, p_team_id uuid, p_profile_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.tour_task_days d
  set assignee_id = null, assigned_by = null, assigned_at = null, accepted_at = null
  from public.tour_tasks k
  where k.id = d.task_id and k.tour_id = p_tour_id and k.team_id = p_team_id
    and d.assignee_id = p_profile_id and d.done_at is null;
$$;
revoke execute on function public.unassign_from_tour(uuid, uuid, uuid) from public, anon, authenticated;

create or replace function public.set_not_touring(p_tour_id uuid, p_team_id uuid, p_profile_id uuid, p_not_touring boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_mark_not_touring(p_tour_id, p_team_id) then
    raise exception 'Only an admin, the team''s head coach or its managers mark who isn''t touring.'
      using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.team_members tm
    where tm.team_id = p_team_id and tm.profile_id = p_profile_id
      and tm.team_role = 'athlete' and tm.temporary_place_id is null
  ) then
    raise exception 'Only the team''s own athletes can be marked Not touring.';
  end if;
  if p_not_touring then
    insert into public.tour_not_touring (tour_id, team_id, profile_id, marked_by)
    values (p_tour_id, p_team_id, p_profile_id, auth.uid())
    on conflict do nothing;
    perform public.unassign_from_tour(p_tour_id, p_team_id, p_profile_id);
  else
    delete from public.tour_not_touring
    where tour_id = p_tour_id and team_id = p_team_id and profile_id = p_profile_id;
  end if;
end;
$$;
revoke execute on function public.set_not_touring(uuid, uuid, uuid, boolean) from public, anon;
grant execute on function public.set_not_touring(uuid, uuid, uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- The roster, giving out, and setting up a tour
-- ---------------------------------------------------------------------------

create or replace function public.assign_tour_task_day(p_day_id uuid, p_assignee_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task public.tour_tasks := public.tour_task_of_day(p_day_id);
  v_day public.tour_task_days;
begin
  if v_task.id is null or not public.can_run_tour_team(v_task.tour_id, v_task.team_id) then
    raise exception 'Only the team''s managers give out its tour tasks.' using errcode = '42501';
  end if;
  select * into v_day from public.tour_task_days where id = p_day_id;
  if v_day.skipped_at is not null then
    raise exception 'That day is skipped. Put it back first.';
  end if;
  if p_assignee_id is not null and not public.tour_is_on(v_task.tour_id, v_task.team_id, p_assignee_id) then
    raise exception 'Tour tasks go to the people on the tour: the team''s athletes, coaches, managers and physios.';
  end if;
  if v_day.assignee_id is not distinct from p_assignee_id then
    return;
  end if;
  update public.tour_task_days
  set assignee_id = p_assignee_id,
    assigned_by = case when p_assignee_id is null then null else auth.uid() end,
    assigned_at = case when p_assignee_id is null then null else now() end,
    accepted_at = null, done_at = null, done_by = null,
    handed_back_by = case when p_assignee_id is null then handed_back_by end,
    handed_back_at = case when p_assignee_id is null then handed_back_at end
  where id = p_day_id;
end;
$$;

create or replace function public.tour_roster(p_tour_id uuid, p_team_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.can_see_tour_team(p_tour_id, p_team_id) then jsonb_build_object(
    'tour', (select jsonb_build_object('id', t.id, 'name', t.name, 'starts_on', t.starts_on, 'ends_on', t.ends_on,
               'bring_in', t.bring_in, 'bring_in_outside', t.bring_in_outside)
             from public.tours t where t.id = p_tour_id),
    'team', (select jsonb_build_object('id', g.id, 'name', g.name, 'kind', g.kind) from public.teams g where g.id = p_team_id),
    'can_run', public.can_run_tour_team(p_tour_id, p_team_id),
    'can_skip', public.can_skip_tour_task(p_tour_id, p_team_id),
    'can_bring_in', public.can_bring_in_for_tour(p_tour_id, p_team_id),
    'can_mark_touring', public.can_mark_not_touring(p_tour_id, p_team_id),
    'is_admin', public.is_admin(),
    'me', auth.uid(),
    'my_children', coalesce((
      select jsonb_agg(g.athlete_id)
      from public.guardianships g
      where g.guardian_id = auth.uid() and public.tour_parent_of(g.athlete_id)
    ), '[]'::jsonb),
    'people', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.profile_id, 'name', p.full_name, 'role', p.team_role,
        'brought_in', p.brought_in)
        order by p.full_name)
      from public.tour_people(p_tour_id, p_team_id) p
    ), '[]'::jsonb),
    -- Who isn't touring, for whoever marks it (names only, no reason).
    'not_touring', case when public.can_mark_not_touring(p_tour_id, p_team_id) then coalesce((
      select jsonb_agg(jsonb_build_object('id', n.profile_id, 'name', public.member_display_name(n.profile_id))
        order by public.member_display_name(n.profile_id))
      from public.tour_not_touring n
      where n.tour_id = p_tour_id and n.team_id = p_team_id
    ), '[]'::jsonb) else '[]'::jsonb end,
    'tasks', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', k.id, 'title', k.title, 'repeats', k.repeats, 'on_day', k.on_day, 'at_time', k.at_time
      ) order by k.sort_order, k.at_time nulls last, k.created_at)
      from public.tour_tasks k where k.tour_id = p_tour_id and k.team_id = p_team_id
    ), '[]'::jsonb),
    'days', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id,
        'task_id', d.task_id,
        'day', d.day,
        'assignee_id', d.assignee_id,
        'assignee_name', case when d.assignee_id is null then null else public.member_display_name(d.assignee_id) end,
        'accepted', d.accepted_at is not null,
        'done', d.done_at is not null,
        'skipped', d.skipped_at is not null,
        'handed_back', d.handed_back_at is not null and d.assignee_id is null
      ) order by d.day)
      from public.tour_task_days d join public.tour_tasks k on k.id = d.task_id
      where k.tour_id = p_tour_id and k.team_id = p_team_id
    ), '[]'::jsonb)
  ) end;
$$;

-- The tour list says whether each tour lets athletes be brought in, and its
-- days either side, so the admin's form shows them.
create or replace function public.tour_list()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(x.tour order by x.starts_on desc, x.name), '[]'::jsonb)
  from (
    select t.starts_on, t.name, jsonb_build_object(
      'id', t.id,
      'name', t.name,
      'season', t.season,
      'starts_on', t.starts_on,
      'ends_on', t.ends_on,
      'bring_in', t.bring_in,
      'bring_in_outside', t.bring_in_outside,
      'place_days_before', t.place_days_before,
      'place_days_after', t.place_days_after,
      'teams', (
        select jsonb_agg(jsonb_build_object(
          'id', g.id, 'name', g.name, 'kind', g.kind,
          'can_run', public.can_run_tour_team(t.id, g.id)
        ) order by g.kind desc, g.sort_order, g.name)
        from public.tour_teams tt join public.teams g on g.id = tt.team_id
        where tt.tour_id = t.id and public.can_see_tour_team(t.id, g.id)
      )
    ) as tour
    from public.tours t
    where public.tours_on()
      and exists (
        select 1 from public.tour_teams tt
        where tt.tour_id = t.id and public.can_see_tour_team(t.id, tt.team_id)
      )
  ) x;
$$;

-- Setting up a tour: touring squads as well as teams (TOUR-12), and whether
-- athletes can be brought in, with the days either side (TOUR-10). Moving
-- the tour's days moves the brought-in athletes' places with it.
drop function if exists public.admin_save_tour(uuid, text, date, date, uuid[]);
create or replace function public.admin_save_tour(
  p_id uuid,
  p_name text,
  p_starts_on date,
  p_ends_on date,
  p_team_ids uuid[],
  p_bring_in boolean default null,
  p_days_before integer default null,
  p_days_after integer default null,
  p_bring_in_outside boolean default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := p_id;
  v_season integer := public.conduct_season();
  v_task uuid;
  v_old public.tours;
begin
  if not (public.tours_on() and public.is_admin()) then
    raise exception 'Only admins set up tours.' using errcode = '42501';
  end if;
  if p_name is null or length(btrim(p_name)) not between 1 and 60 then
    raise exception 'Give the tour a name of up to 60 characters.';
  end if;
  if p_starts_on is null or p_ends_on is null or p_ends_on < p_starts_on then
    raise exception 'The last day can''t be before the first day.';
  end if;
  if p_ends_on - p_starts_on > 30 then
    raise exception 'A tour is at most 31 days.';
  end if;
  if coalesce(cardinality(p_team_ids), 0) = 0 then
    raise exception 'Choose at least one touring squad or team.';
  end if;
  if p_days_before is not null and p_days_before not between 0 and 7
     or p_days_after is not null and p_days_after not between 0 and 7 then
    raise exception 'Days either side are 0 to 7.';
  end if;
  if exists (
    select 1 from unnest(p_team_ids) x(team_id)
    where not exists (
      select 1 from public.teams t
      where t.id = x.team_id and t.kind in ('team', 'squad') and not t.archived and t.season = v_season
    )
  ) then
    raise exception 'Touring squads and teams must be this season''s.';
  end if;

  if v_id is null then
    insert into public.tours (season, name, starts_on, ends_on, created_by, bring_in,
      place_days_before, place_days_after, bring_in_outside)
    values (v_season, btrim(p_name), p_starts_on, p_ends_on, auth.uid(), coalesce(p_bring_in, false),
      coalesce(p_days_before, 2), coalesce(p_days_after, 1), coalesce(p_bring_in_outside, false))
    returning id into v_id;
  else
    select * into v_old from public.tours where id = v_id;
    if v_old.id is null then
      raise exception 'That tour no longer exists.';
    end if;
    if exists (
      select 1 from public.tour_tasks k
      where k.tour_id = v_id and k.repeats = 'once' and (k.on_day < p_starts_on or k.on_day > p_ends_on)
    ) then
      raise exception 'A one-off task falls outside these days. Move or delete it first.';
    end if;
    if exists (
      select 1 from public.tour_tasks k
      where k.tour_id = v_id and not (k.team_id = any (p_team_ids))
    ) then
      raise exception 'A team you took off has tasks. Its manager deletes them first.';
    end if;
    if exists (
      select 1 from public.team_temporary_places tp
      where tp.tour_id = v_id and not (tp.team_id = any (p_team_ids))
    ) then
      raise exception 'A team you took off has athletes brought in. Take them off first.';
    end if;
    if p_bring_in is false and exists (select 1 from public.team_temporary_places tp where tp.tour_id = v_id) then
      raise exception 'Athletes are brought in for this tour. Take them off before turning Bring in athletes off.';
    end if;
    update public.tours
    set name = btrim(p_name), starts_on = p_starts_on, ends_on = p_ends_on, updated_at = now(),
      bring_in = coalesce(p_bring_in, bring_in),
      place_days_before = coalesce(p_days_before, place_days_before),
      place_days_after = coalesce(p_days_after, place_days_after),
      bring_in_outside = coalesce(p_bring_in_outside, bring_in_outside)
    where id = v_id;
    delete from public.tour_teams where tour_id = v_id and not (team_id = any (p_team_ids));
    delete from public.tour_not_touring where tour_id = v_id and not (team_id = any (p_team_ids));
    -- Brought-in athletes' places follow the tour's days.
    update public.team_temporary_places tp
    set starts_on = t.starts_on - t.place_days_before, ends_on = t.ends_on + t.place_days_after
    from public.tours t
    where t.id = v_id and tp.tour_id = v_id;
  end if;

  insert into public.tour_teams (tour_id, team_id)
  select v_id, x from unnest(p_team_ids) x
  on conflict do nothing;

  for v_task in select k.id from public.tour_tasks k where k.tour_id = v_id loop
    perform public.sync_tour_task_days(v_task);
  end loop;
  perform public.sync_temporary_places();
  return v_id;
end;
$$;
revoke execute on function public.admin_save_tour(uuid, text, date, date, uuid[], boolean, integer, integer, boolean) from public, anon;
grant execute on function public.admin_save_tour(uuid, text, date, date, uuid[], boolean, integer, integer, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- A team's roster says who is in it on a temporary place, and until when
-- ---------------------------------------------------------------------------
-- Same as before (it gains a column, so it is dropped and made again).
drop function if exists public.team_roster(uuid);
create function public.team_roster(p_team_id uuid)
returns table (profile_id uuid, full_name text, team_role public.team_role,
  coach_title public.coach_title, selection public.team_selection, temporary_until date)
language sql
stable
security definer
set search_path = ''
as $$
  select tm.profile_id, p.full_name, tm.team_role, tm.coach_title, tm.selection, tm.temporary_until
  from public.team_members tm
  join public.profiles p on p.id = tm.profile_id
  where tm.team_id = p_team_id
    and p.status = 'approved'
    and tm.team_role::text <> 'guardian'
    and (public.is_team_member(p_team_id) or public.is_admin())
  order by
    case tm.team_role::text when 'coach' then 0 when 'manager' then 1 when 'physio' then 2 else 3 end,
    case tm.coach_title when 'head_coach' then 0 else 1 end,
    case tm.selection when 'touring' then 0 when 'training_partner' then 1 else 2 end,
    p.full_name;
$$;
revoke execute on function public.team_roster(uuid) from public, anon;
grant execute on function public.team_roster(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Naming a team and saving a member leave temporary places alone
-- ---------------------------------------------------------------------------
-- The same functions as before (20261120100000_one_team_per_athlete.sql and
-- 20261201100000_admin_own_check_and_roles.sql), but a row on a temporary
-- place is never dropped by them: it ends with its place.

create or replace function public.admin_set_team_members(p_team_id uuid, p_members jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_team public.teams;
  v_picks jsonb;
  v_athletes uuid[];
begin
  if not public.is_admin() then
    raise exception 'Only admins can name teams';
  end if;
  select * into v_team from public.teams where id = p_team_id and kind = 'team';
  if v_team.id is null then
    raise exception 'Team not found';
  end if;
  if jsonb_typeof(p_members) <> 'array' then
    raise exception 'p_members must be a JSON array';
  end if;
  if v_team.archived then
    raise exception 'Team not found';
  end if;

  -- Athletes in the team on a temporary place stay as they are: naming the
  -- team neither keeps nor drops them (TOUR-9).
  select coalesce(jsonb_agg(x), '[]'::jsonb) into p_members
  from jsonb_array_elements(p_members) as x
  where not exists (
    select 1 from public.team_members tm
    where tm.team_id = p_team_id and tm.profile_id::text = x ->> 'profile_id'
      and tm.temporary_place_id is not null
  );

  -- Athletes picked here leave the season's other teams first, with any
  -- captaincy there. In a squad's team, they are the squad's athletes;
  -- without a squad, people picked as athletes.
  select coalesce(array_agg(distinct p.id), '{}') into v_athletes
  from jsonb_array_elements(p_members) as x
  join public.profiles p on p.id::text = x ->> 'profile_id'
  where case
    when v_team.squad_id is not null then exists (
      select 1 from public.team_members sm
      where sm.team_id = v_team.squad_id and sm.profile_id = p.id and sm.team_role = 'athlete'
    )
    else coalesce(x ->> 'team_role', (
      select r::text
      from unnest(public.roles_of(p.role, p.extra_roles)) with ordinality as y (r, n)
      where r in ('coach', 'manager', 'athlete', 'physio')
      order by n
      limit 1
    )) = 'athlete'
  end;

  delete from public.team_captains c
  using public.teams o
  where o.id = c.team_id and o.kind = 'team' and o.season = v_team.season
    and not o.archived and o.id <> p_team_id
    and c.profile_id = any (v_athletes);
  delete from public.team_members m
  using public.teams o
  where o.id = m.team_id and o.kind = 'team' and o.season = v_team.season
    and not o.archived and o.id <> p_team_id
    and m.team_role = 'athlete'
    and m.temporary_place_id is null
    and m.profile_id = any (v_athletes);

  if v_team.squad_id is null then
    -- Each pick with the role they're in the team as: the one asked for, or
    -- their first role that belongs in a team.
    select coalesce(jsonb_agg(m || jsonb_build_object(
      'team_role', coalesce(m ->> 'team_role', (
        select r::text
        from unnest(public.roles_of(p.role, p.extra_roles)) with ordinality as x (r, n)
        where r in ('coach', 'manager', 'athlete', 'physio')
        order by n
        limit 1
      )),
      'roles', to_jsonb(public.roles_of(p.role, p.extra_roles)),
      'approved', p.status = 'approved'
    )), '[]'::jsonb)
    into v_picks
    from jsonb_array_elements(p_members) as m
    left join public.profiles p on p.id = (m ->> 'profile_id')::uuid;

    if exists (
      select 1 from jsonb_array_elements(v_picks) as k
      where not coalesce((k ->> 'approved')::boolean, false)
        or coalesce(k ->> 'team_role', '') not in ('coach', 'manager', 'athlete', 'physio')
        or not (k -> 'roles') ? (k ->> 'team_role')
    ) then
      raise exception 'Only approved coaches, managers, physios and athletes can be in a team';
    end if;

    -- Guardians are placed with their athlete, never picked here.
    delete from public.team_members
    where team_id = p_team_id
      and team_role <> 'guardian'
      and temporary_place_id is null
      and not (profile_id::text in (select k ->> 'profile_id' from jsonb_array_elements(v_picks) as k));

    insert into public.team_members (team_id, profile_id, team_role, coach_title, selection)
    select
      p_team_id,
      (k ->> 'profile_id')::uuid,
      (k ->> 'team_role')::public.team_role,
      case when k ->> 'team_role' = 'coach'
        then coalesce((k ->> 'coach_title')::public.coach_title, 'head_coach')
      end,
      case when k ->> 'team_role' = 'athlete'
        then coalesce((k ->> 'selection')::public.team_selection, 'touring')
      end
    from jsonb_array_elements(v_picks) as k
    on conflict (team_id, profile_id) do update set
      team_role = excluded.team_role,
      coach_title = excluded.coach_title,
      selection = excluded.selection;
    return;
  end if;

  -- Everyone picked is in the squad, or a physio already moved into one of
  -- the squad's teams.
  if exists (
    select 1 from jsonb_array_elements(p_members) as m
    where not exists (
      select 1 from public.team_members sm
      join public.teams st on st.id = sm.team_id
      where sm.profile_id = (m ->> 'profile_id')::uuid
        and (sm.team_id = v_team.squad_id
          or (st.squad_id = v_team.squad_id and not st.archived and sm.team_role = 'physio'))
    )
  ) then
    raise exception 'Everyone in a team must be in its squad';
  end if;

  -- A physio no longer picked for any of the squad's teams goes back to the
  -- squad (Matt, 20 October: the squad placement only stays while they
  -- aren't moved into a team).
  insert into public.team_members (team_id, profile_id, team_role)
  select v_team.squad_id, tm.profile_id, 'physio'
  from public.team_members tm
  where tm.team_id = p_team_id
    and tm.team_role = 'physio'
    and not (tm.profile_id::text in (select m ->> 'profile_id' from jsonb_array_elements(p_members) as m))
    and not exists (
      select 1 from public.team_members o
      join public.teams ot on ot.id = o.team_id
      where o.profile_id = tm.profile_id and o.team_role = 'physio'
        and ot.squad_id = v_team.squad_id and not ot.archived and o.team_id <> p_team_id
    )
  on conflict (team_id, profile_id) do nothing;

  -- Athletes, coaches, managers and physios not picked leave the team.
  -- Guardians follow their athlete.
  delete from public.team_members
  where team_id = p_team_id
    and team_role in ('athlete', 'coach', 'manager', 'physio')
    and temporary_place_id is null
    and not (profile_id::text in (select m ->> 'profile_id' from jsonb_array_elements(p_members) as m));

  -- Their role in the team is the same as in the squad (or, for a physio
  -- moved in earlier, the one they already have).
  insert into public.team_members (team_id, profile_id, team_role, coach_title, selection)
  select
    p_team_id,
    sm.profile_id,
    sm.team_role,
    case when sm.team_role = 'coach'
      then coalesce((m ->> 'coach_title')::public.coach_title, sm.coach_title, 'head_coach')
    end,
    case when sm.team_role = 'athlete'
      then coalesce((m ->> 'selection')::public.team_selection, 'touring')
    end
  from jsonb_array_elements(p_members) as m
  join lateral (
    select sm.profile_id, sm.team_role, sm.coach_title
    from public.team_members sm
    join public.teams st on st.id = sm.team_id
    where sm.profile_id = (m ->> 'profile_id')::uuid
      and (sm.team_id = v_team.squad_id
        or (st.squad_id = v_team.squad_id and not st.archived and sm.team_role = 'physio'))
    order by sm.team_id = v_team.squad_id desc
    limit 1
  ) sm on true
  where sm.team_role in ('athlete', 'coach', 'manager', 'physio')
  on conflict (team_id, profile_id) do update set
    team_role = excluded.team_role,
    coach_title = excluded.coach_title,
    selection = excluded.selection;

  -- A physio picked into the team moves out of the squad.
  delete from public.team_members sq
  where sq.team_id = v_team.squad_id
    and sq.team_role = 'physio'
    and exists (
      select 1 from public.team_members tm
      where tm.team_id = p_team_id and tm.profile_id = sq.profile_id and tm.team_role = 'physio'
    );
end;
$$;

create or replace function public.admin_save_member(p_profile_id uuid, p_role app_role, p_status member_status, p_teams jsonb DEFAULT '[]'::jsonb, p_under_17 boolean DEFAULT false, p_guardian_ids uuid[] DEFAULT '{}'::uuid[], p_rejection_reason rejection_reason DEFAULT NULL::rejection_reason, p_extra_roles app_role[] DEFAULT '{}'::app_role[], p_guardian_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_roles public.app_role[] := public.roles_of(p_role, coalesce(p_extra_roles, '{}'));
  v_extra public.app_role[];
  v_default_team_role public.team_role;
  v_placements jsonb;
  v_date_of_birth date;
  v_under_17 boolean;
  v_problem text;
  v_guardian_ids uuid[] := coalesce(p_guardian_ids, '{}');
  v_was_committee boolean;
  v_was_admin boolean;
  v_was_statistician boolean;
  v_was_guardian boolean;
  v_verified boolean;
  v_current_guardians uuid[];
  v_new_guardians uuid[];
  v_exempt_reason text;
  v_volunteer public.profiles;
  v_teams jsonb;
  v_followed uuid[] := '{}';
  v_was_approved boolean;
  v_declared_date_of_birth date;
  v_no_sign_in boolean;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change members';
  end if;
  if p_status = 'approved' and not exists (
    select 1 from public.profiles where id = p_profile_id and nullif(trim(full_name), '') is not null
  ) then
    raise exception 'They have no name yet. Ask them to add their name before approving them';
  end if;
  v_extra := v_roles[2:];
  select
    date_of_birth,
    status = 'approved' and 'committee' = any (public.roles_of(role, extra_roles)),
    status = 'approved' and 'admin' = any (public.roles_of(role, extra_roles)),
    status = 'approved' and 'statistician' = any (public.roles_of(role, extra_roles)),
    status = 'approved' and 'guardian' = any (public.roles_of(role, extra_roles)),
    verified_at is not null,
    wwcc_exempt_reason,
    status = 'approved',
    declared_date_of_birth,
    no_sign_in
  into v_date_of_birth, v_was_committee, v_was_admin, v_was_statistician, v_was_guardian, v_verified, v_exempt_reason,
    v_was_approved, v_declared_date_of_birth, v_no_sign_in
  from public.profiles where id = p_profile_id;
  -- Nobody under 13 joins this year (Matt, 18 November 2026), whichever date
  -- says so: the one the admin checked or the one given at join. Members
  -- already approved keep their approval. A child who never signs in (added
  -- by admin_add_no_app_child) may be under 13 (19 November 2026).
  if p_status = 'approved' and not coalesce(v_was_approved, false)
     and not coalesce(v_no_sign_in, false)
     and (public.is_under_13(v_date_of_birth) or public.is_under_13(v_declared_date_of_birth)) then
    raise exception 'They''re under 13. FirstPass HQ is for members aged 13 and over, so decline their request';
  end if;
  v_under_17 := 'athlete' = any (v_roles) and public.is_minor(v_date_of_birth, p_under_17);

  -- Admins don't change their own roles or approval: another admin does
  -- (Matt, 1 December 2026). Picking which role they hold shows first (the
  -- main role) is still theirs. As the admin saving is always an admin and
  -- can't take that away from themselves, the club always keeps one admin.
  if p_profile_id = auth.uid() then
    if p_status is distinct from 'approved'
       or not exists (
         select 1 from public.profiles me
         where me.id = auth.uid() and me.status = 'approved'
           and (select array_agg(distinct x order by x) from unnest(public.roles_of(me.role, me.extra_roles)) as x)
             = (select array_agg(distinct x order by x) from unnest(v_roles) as x)
       ) then
      raise exception 'Another admin needs to change your roles';
    end if;
  end if;
  if coalesce(v_no_sign_in, false) and v_roles <> array['athlete']::public.app_role[] then
    raise exception 'A child who doesn''t use the app can only be an athlete';
  end if;
  v_problem := public.role_combination_problem(v_roles, v_date_of_birth, p_under_17);
  if v_problem is not null then
    raise exception '%', v_problem;
  end if;
  if jsonb_typeof(p_teams) <> 'array' then
    raise exception 'p_teams must be a JSON array';
  end if;
  if cardinality(v_guardian_ids) > 0 and not v_under_17 then
    raise exception 'Only athletes under 18 have guardians';
  end if;
  if p_profile_id = any (v_guardian_ids) then
    raise exception 'A member cannot be their own guardian';
  end if;
  if exists (
    select 1 from unnest(v_guardian_ids) as g (id)
    where not exists (
      select 1 from public.profiles p
      where p.id = g.id and p.status = 'approved'
        and (p.role = 'guardian' or 'guardian' = any (p.extra_roles))
    )
  ) then
    raise exception 'Guardians must be approved members with the Guardian role';
  end if;
  -- Links that already exist are kept; new ones need a verified guardian.
  if exists (
    select 1 from unnest(v_guardian_ids) as g (id)
    join public.profiles p on p.id = g.id
    where p.verified_at is null
      and not exists (
        select 1 from public.guardianships l
        where l.guardian_id = g.id and l.athlete_id = p_profile_id
      )
  ) then
    raise exception 'Verify a guardian (code in person, or checked against PlayHQ) before linking them to a child';
  end if;
  -- Whether an athlete is a child is never guessed: approving one needs the
  -- date of birth an admin has checked.
  if p_status = 'approved' and 'athlete' = any (v_roles) and v_date_of_birth is null then
    raise exception 'Add their date of birth, checked against PlayHQ or ID, before approving an athlete';
  end if;
  -- Guests get no child-safety protections (no guardian link, copies or
  -- consents), so the Guest role is for adults (Matt, 19 October 2026).
  if p_status = 'approved' and 'guest' = any (v_roles) then
    if v_date_of_birth is null then
      raise exception 'Add their date of birth, checked against PlayHQ or ID, before approving a guest';
    end if;
    if public.is_minor(v_date_of_birth, false) then
      raise exception 'Guests must be 18 or over. Approve them as an athlete with a parent or guardian linked instead';
    end if;
  end if;
  -- An athlete under 18 can be approved before a guardian is linked: they're
  -- locked (is_locked_child) until a verified guardian is (Matt, 20 October
  -- 2026).
  -- A parent or guardian is approved after their child: verified, with at
  -- least one approved child who gave them their code or is linked to them.
  -- Guardians approved before keep their approval.
  if p_status = 'approved' and 'guardian' = any (v_roles) and not coalesce(v_was_guardian, false) then
    if not coalesce(v_verified, false) then
      raise exception 'Verify who they are (their code in person, or checked against PlayHQ or ID) before approving a parent or guardian';
    end if;
    if not exists (
      select 1 from (
        select r.athlete_id from public.guardian_link_requests r where r.guardian_id = p_profile_id
        union
        select g.athlete_id from public.guardianships g where g.guardian_id = p_profile_id
      ) c
      join public.profiles child on child.id = c.athlete_id
      where child.status = 'approved'
        and 'athlete' = any (public.roles_of(child.role, child.extra_roles))
        and public.is_minor(child.date_of_birth, child.under_17)
    ) then
      if exists (select 1 from public.guardian_link_requests r where r.guardian_id = p_profile_id) then
        raise exception 'Approve their child first. A parent or guardian is approved after at least one of their children';
      end if;
      if exists (select 1 from public.no_app_child_requests r where r.guardian_id = p_profile_id) then
        raise exception 'Add their child who won’t use the app first, under Children to add on this page. They''re approved with them';
      end if;
      raise exception 'They haven’t entered their child’s link code yet. Their child sees the code in the app; a parent or guardian needs at least one approved child before they''re approved';
    end if;
  end if;
  -- A coach, manager, physio, committee member or statistician can be
  -- approved with no Working With Children Check recorded (Matt, 29 November
  -- 2026: admins were typing made-up card details with a short expiry to get
  -- past this). They are then treated exactly as a member whose card is
  -- missing: has_role() keeps a coach, manager or physio role paused until a
  -- current check is recorded by an admin (or an application or volunteer
  -- exemption applies), committee and statistician roles follow their checks
  -- dates, and the admin's to-do list, the WWCC report and the member's own
  -- "Add your card" to-do ask for the card. Nobody is treated as cleared.
  -- Admins still need a check, an application or an exemption first: they
  -- can read every child's records and an admin role is never paused for a
  -- missing card. Admins approved before this keep their access; the to-do
  -- list asks for their check.
  if p_status = 'approved' and 'admin' = any (v_roles) and not coalesce(v_was_admin, false)
     and public.needs_wwcc(v_roles, v_exempt_reason)
     and not public.has_current_wwcc(p_profile_id)
     and not public.wwcc_application_open(p_profile_id) then
    raise exception 'Record a current Working With Children Check or an application they''ve lodged, or exempt them with a reason, before making them an admin';
  end if;
  -- A temporary helper is approved once they've accepted the club's
  -- policies and a check or an accepted exemption covers every day they'll
  -- help. One already approved keeps their approval.
  if p_status = 'approved' and 'volunteer' = any (v_roles) then
    select * into v_volunteer from public.profiles where id = p_profile_id;
    if not (v_volunteer.status = 'approved' and v_volunteer.role = 'volunteer') then
      if public.volunteer_details_problem(
           v_volunteer.volunteer_task, v_volunteer.volunteer_from, v_volunteer.volunteer_until
         ) is not null then
        raise exception 'Add what they''ll help with and their first and last day before approving a temporary helper';
      end if;
      if v_volunteer.volunteer_until < public.club_today() then
        raise exception 'Their last day has passed. Change their dates before approving them.';
      end if;
      if not public.has_acknowledged_policies(p_profile_id) then
        raise exception 'They need to accept the club''s code of conduct and safeguarding policy in the app before you approve them';
      end if;
      if not public.volunteer_covered(p_profile_id, v_volunteer.volunteer_from, v_volunteer.volunteer_until) then
        raise exception 'Record a current Working With Children Check that lasts to their last day, or an exemption they''ve accepted that covers all their dates, before approving a temporary helper';
      end if;
    end if;
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_teams) as t
    where not exists (
      select 1 from public.teams g where g.id = (t ->> 'team_id')::uuid and not g.archived
    )
  ) then
    raise exception 'Members can only be added to this season''s squads and teams';
  end if;

  update public.profiles
  set role = p_role,
      extra_roles = v_extra,
      status = p_status,
      under_17 = v_under_17,
      rejection_reason = case when p_status = 'rejected' then p_rejection_reason end
  where id = p_profile_id;
  if not found then
    raise exception 'Member not found';
  end if;

  -- Guardian links: only the ones that change are added or removed, so the
  -- history (written by a trigger) shows real changes, with the reason.
  if length(p_guardian_reason) > 500 then
    raise exception 'Keep the reason under 500 characters';
  end if;
  perform set_config('app.guardian_reason', coalesce(nullif(trim(p_guardian_reason), ''), ''), true);
  select coalesce(array_agg(guardian_id order by guardian_id), '{}') into v_current_guardians
  from public.guardianships where athlete_id = p_profile_id;
  select coalesce(array_agg(distinct g.id order by g.id), '{}') into v_new_guardians
  from unnest(case when p_status = 'approved' then v_guardian_ids else '{}'::uuid[] end) as g (id);
  -- A parent who is also an admin doesn't decide who else is their child's
  -- guardian: another admin does.
  if v_current_guardians is distinct from v_new_guardians
     and auth.uid() = any (v_current_guardians || v_new_guardians) then
    raise exception 'You''re one of their guardians, so another admin needs to change who their guardians are';
  end if;
  delete from public.guardianships
  where athlete_id = p_profile_id and not guardian_id = any (v_new_guardians);
  if not 'guardian' = any (v_roles) or p_status <> 'approved' then
    delete from public.guardianships where guardian_id = p_profile_id;
  end if;
  insert into public.guardianships (guardian_id, athlete_id)
  select g.id, p_profile_id from unnest(v_new_guardians) as g (id)
  on conflict do nothing;
  -- A parent or guardian approved now is linked to the approved children who
  -- gave them their code.
  if p_status = 'approved' and 'guardian' = any (v_roles) and not coalesce(v_was_guardian, false) then
    perform set_config('app.guardian_reason', 'Entered the child’s link code', true);
    insert into public.guardianships (guardian_id, athlete_id)
    select p_profile_id, r.athlete_id
    from public.guardian_link_requests r
    join public.profiles child on child.id = r.athlete_id
    where r.guardian_id = p_profile_id
      and child.status = 'approved'
      and 'athlete' = any (public.roles_of(child.role, child.extra_roles))
      and public.is_minor(child.date_of_birth, child.under_17)
    on conflict do nothing;
  end if;
  perform set_config('app.guardian_reason', '', true);


  if p_status <> 'approved' then
    delete from public.team_members m
    using public.teams g
    where m.profile_id = p_profile_id and g.id = m.team_id and not g.archived;
    return;
  end if;

  -- A guardian's placement in a squad or team their child under 18 is in is
  -- the database's (guardians follow their child into teams, 20 October, and
  -- squads, 20261101000000), not the admin's.
  -- The member page sends it back like any other, so it is set aside here:
  -- it stays without the squad (guardian data audit, 29 October: saving a
  -- guardian or a coach-parent failed the squad rules below) and isn't
  -- removed by a save that leaves it out.
  if 'guardian' = any (v_roles) then
    select coalesce(array_agg(distinct a.team_id), '{}') into v_followed
    from public.guardianships l
    join public.profiles c on c.id = l.athlete_id
    join public.team_members a on a.profile_id = l.athlete_id and a.team_role = 'athlete'
    join public.teams t on t.id = a.team_id and not t.archived
    where l.guardian_id = p_profile_id
      and public.is_minor(c.date_of_birth, c.under_17);
  end if;
  select coalesce(jsonb_agg(t), '[]'::jsonb) into v_teams
  from jsonb_array_elements(p_teams) as t
  where not (t ->> 'team_role' = 'guardian'
             and (t ->> 'team_id')::uuid = any (v_followed));

  if jsonb_array_length(v_teams) > 0 then
    select r::text::public.team_role into v_default_team_role
    from unnest(v_roles) with ordinality as x (r, n)
    where r in ('coach', 'manager', 'athlete', 'guardian', 'physio')
    order by n
    limit 1;
    if v_default_team_role is null then
      raise exception 'Only coaches, managers, physios, athletes and guardians can be added to a squad or team';
    end if;
  end if;

  select coalesce(jsonb_agg(t || jsonb_build_object(
    'team_role', coalesce(t ->> 'team_role', v_default_team_role::text),
    'kind', g.kind,
    'squad_id', g.squad_id
  )), '[]'::jsonb)
  into v_placements
  from jsonb_array_elements(v_teams) as t
  join public.teams g on g.id = (t ->> 'team_id')::uuid;

  if exists (
    select 1 from jsonb_array_elements(v_placements) as p
    where not (p ->> 'team_role')::public.app_role = any (v_roles)
       or p ->> 'team_role' not in ('coach', 'manager', 'athlete', 'guardian', 'physio')
  ) then
    raise exception 'Give them that role before adding them to a squad or team with it';
  end if;

  if exists (
    select 1 from jsonb_array_elements(v_placements) as p
    where p ->> 'squad_id' is not null
      and not exists (
        select 1 from jsonb_array_elements(v_placements) as s
        where s ->> 'team_id' = p ->> 'squad_id'
      )
  ) then
    raise exception 'Add them to the squad before naming them in one of its teams';
  end if;
  if exists (
    select 1 from jsonb_array_elements(v_placements) as p
    join jsonb_array_elements(v_placements) as s on s ->> 'team_id' = p ->> 'squad_id'
    where p ->> 'team_role' <> s ->> 'team_role'
  ) then
    raise exception 'Their role in a team must match their role in its squad';
  end if;

  -- Only the placements that change are removed and added, so a save that
  -- changes nothing doesn't tell parents their child left their team and
  -- rejoined it (What's changed). A followed team stays unless the admin
  -- names the guardian in it in another role (a coach-parent made its coach).
  delete from public.team_members m
  using public.teams g
  where m.profile_id = p_profile_id and g.id = m.team_id and not g.archived
    and m.temporary_place_id is null
    and not exists (
      select 1 from jsonb_array_elements(v_placements) as p
      where (p ->> 'team_id')::uuid = m.team_id and p ->> 'team_role' = m.team_role::text
    )
    and not (
      m.team_role = 'guardian'
      and m.team_id = any (v_followed)
      and not exists (
        select 1 from jsonb_array_elements(v_placements) as p
        where (p ->> 'team_id')::uuid = m.team_id
      )
    );

  update public.team_members m
  set coach_title = case when p ->> 'team_role' = 'coach'
        then coalesce((p ->> 'coach_title')::public.coach_title, 'head_coach')
      end,
      selection = case when p ->> 'team_role' = 'athlete' and p ->> 'kind' = 'team'
        then coalesce((p ->> 'selection')::public.team_selection, 'touring')
      end
  from jsonb_array_elements(v_placements) as p
  where m.profile_id = p_profile_id
    and m.team_id = (p ->> 'team_id')::uuid
    and m.team_role::text = p ->> 'team_role'
    and (m.coach_title is distinct from case when p ->> 'team_role' = 'coach'
           then coalesce((p ->> 'coach_title')::public.coach_title, 'head_coach') end
      or m.selection is distinct from case when p ->> 'team_role' = 'athlete' and p ->> 'kind' = 'team'
           then coalesce((p ->> 'selection')::public.team_selection, 'touring') end);

  insert into public.team_members (team_id, profile_id, team_role, coach_title, selection)
  select
    (p ->> 'team_id')::uuid,
    p_profile_id,
    (p ->> 'team_role')::public.team_role,
    case when p ->> 'team_role' = 'coach'
      then coalesce((p ->> 'coach_title')::public.coach_title, 'head_coach')
    end,
    case when p ->> 'team_role' = 'athlete' and p ->> 'kind' = 'team'
      then coalesce((p ->> 'selection')::public.team_selection, 'touring')
    end
  from jsonb_array_elements(v_placements) as p
  where not exists (
    select 1 from public.team_members m
    where m.team_id = (p ->> 'team_id')::uuid and m.profile_id = p_profile_id
  );

  -- A parent or guardian is placed in their children's squads and teams, so
  -- one approved now, or saved after a coaching place ended, is with them.
  if 'guardian' = any (v_roles) then
    perform public.place_guardians_with_athlete(m.team_id, g.athlete_id)
    from public.guardianships g
    join public.team_members m on m.profile_id = g.athlete_id and m.team_role = 'athlete'
    join public.teams t on t.id = m.team_id and not t.archived
    where g.guardian_id = p_profile_id;
  end if;
end;
$$;

commit;
