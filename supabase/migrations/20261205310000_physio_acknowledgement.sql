-- Physio acknowledgement and "seen a physio" on injury reports (Matt,
-- 5 December 2026: "Add a step in the injury reporting process to allow the
-- physio to acknowledge the injury report and optionally add notes. When the
-- injury is first reported the report should include a checkbox to say if
-- the athlete has seen a physio. If they have and it isn't the club or team
-- physio then they should add details (name and practice) of the medical
-- professional. The report should be able to be updated with these details
-- later.")
--
-- 1. Seen a physio. Reporting an injury says whether the athlete has seen a
--    physio and, if so, whether it was the club's or team's physio. When it
--    was someone else, their name and practice are needed. The athlete or
--    their parents and guardians can change it later (update_injury_physio_seen),
--    and each change goes in the history. Older reports say nothing (null).
-- 2. Physio acknowledgement. A physio who looks after the athlete and can
--    already see their injuries (physio_writes_for: their squad's or team's
--    physio, or the Head Physio, with a parent's health consent for an under
--    18) acknowledges a new report, with notes if they like. It's recorded
--    once, with who and when, shown on the report, and the notes go in the
--    history, read by the same people who read the rest of the injury. While
--    nobody has, each of those physios has a to-do (and its push). An injury
--    a physio logs is acknowledged by them as they log it.
--
-- Nobody gets new access: the new fields are on the injury row and its
-- history, which the existing rules already guard, and they are removed with
-- the injury on the club's keep periods (INJ-11).
--
-- Additive: new nullable columns, a trigger, new functions, and three
-- functions made again (report_injury with four more arguments that have
-- defaults, so older app builds call it the same way; visible_injuries with
-- more columns; member_todos with one more to-do). No rows are changed or
-- removed.

begin;

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------

-- Whether the athlete has seen a physio about it (null: not said).
alter table public.injuries
  add column if not exists seen_physio boolean;
-- It was the club's or team's physio (true), or someone else (false).
alter table public.injuries
  add column if not exists seen_club_physio boolean;
-- Who they saw, when it wasn't the club's or team's physio.
alter table public.injuries
  add column if not exists seen_physio_name text
    check (char_length(seen_physio_name) <= 200);
alter table public.injuries
  add column if not exists seen_physio_practice text
    check (char_length(seen_physio_practice) <= 200);

-- The physio who acknowledged the report, and when.
alter table public.injuries
  add column if not exists physio_acknowledged_by uuid
    references public.profiles (id) on delete set null;
alter table public.injuries
  add column if not exists physio_acknowledged_by_name text;
alter table public.injuries
  add column if not exists physio_acknowledged_at timestamptz;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- What's wrong with the "seen a physio" answer, in the words the app shows,
-- or null when it's fine.
create or replace function public.injury_physio_seen_problem(
  p_seen_physio boolean,
  p_seen_club_physio boolean,
  p_name text,
  p_practice text
)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_seen_physio is not true then null
    when p_seen_club_physio is null then 'Say whether it was the club’s or team’s physio'
    when p_seen_club_physio then null
    when coalesce(trim(p_name), '') = '' or coalesce(trim(p_practice), '') = ''
      then 'Add the name and practice of the physio or doctor they saw'
    when char_length(trim(p_name)) > 200 or char_length(trim(p_practice)) > 200
      then 'Keep the name and practice under 200 characters each'
  end;
$$;
revoke execute on function public.injury_physio_seen_problem(boolean, boolean, text, text)
  from public, anon;
grant execute on function public.injury_physio_seen_problem(boolean, boolean, text, text)
  to authenticated;

-- The answer in words, for the history.
create or replace function public.injury_physio_seen_text(
  p_seen_physio boolean,
  p_seen_club_physio boolean,
  p_name text,
  p_practice text
)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_seen_physio is null then 'Not said whether they’ve seen a physio'
    when not p_seen_physio then 'Hasn’t seen a physio yet'
    when p_seen_club_physio then 'Seen the club’s or team’s physio'
    else 'Seen ' || trim(p_name) || ', ' || trim(p_practice)
  end;
$$;
revoke execute on function public.injury_physio_seen_text(boolean, boolean, text, text)
  from public, anon, authenticated;

-- Whether anyone at the club is a physio for this athlete: a Head Physio, or
-- a physio of one of their current squads or teams (as physio_looks_after).
-- Says only that someone is, so the report can say it's waiting for them.
create or replace function public.athlete_has_physio(p_athlete_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.head_physio and p.status = 'approved' and p.stood_down_at is null
      and (p.role = 'physio' or 'physio' = any (p.extra_roles))
      and p.id <> p_athlete_id
  ) or exists (
    select 1
    from public.team_members me
    join public.teams t on t.id = me.team_id
    join public.team_members a on a.team_id = me.team_id
    join public.profiles p on p.id = me.profile_id
    where me.team_role = 'physio' and not t.archived
      and a.profile_id = p_athlete_id and a.team_role = 'athlete'
      and p.status = 'approved' and p.stood_down_at is null
      and (p.role = 'physio' or 'physio' = any (p.extra_roles))
      and p.id <> p_athlete_id
  );
$$;
revoke execute on function public.athlete_has_physio(uuid) from public, anon, authenticated;

-- The member can acknowledge this athlete's injury reports: a physio who
-- adds to their record (physio_writes_for), and not as the athlete or their
-- parent.
create or replace function public.can_acknowledge_injury(p_athlete_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.physio_writes_for(p_athlete_id) and not public.can_report_for(p_athlete_id);
$$;
revoke execute on function public.can_acknowledge_injury(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- A physio who logs an injury has acknowledged it
-- ---------------------------------------------------------------------------

create or replace function public.acknowledge_injury_logged_by_physio()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.logged_by_role = 'physio' and new.physio_acknowledged_at is null then
    new.physio_acknowledged_by := new.reported_by;
    new.physio_acknowledged_by_name := public.member_display_name(new.reported_by);
    new.physio_acknowledged_at := now();
  end if;
  return new;
end;
$$;
revoke execute on function public.acknowledge_injury_logged_by_physio() from public, anon, authenticated;

drop trigger if exists injuries_physio_logged_acknowledged on public.injuries;
create trigger injuries_physio_logged_acknowledged
  before insert on public.injuries
  for each row execute function public.acknowledge_injury_logged_by_physio();

-- ---------------------------------------------------------------------------
-- Reporting says whether they've seen a physio
-- ---------------------------------------------------------------------------

drop function if exists public.report_injury(uuid, text, text, date, text, date, boolean);
create or replace function public.report_injury(
  p_athlete_id uuid,
  p_body_area text,
  p_description text,
  p_injured_on date,
  p_restrictions text default null,
  p_expected_return date default null,
  p_concussion boolean default false,
  p_seen_physio boolean default null,
  p_seen_club_physio boolean default null,
  p_seen_physio_name text default null,
  p_seen_physio_practice text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_problem text;
  v_club boolean := case when p_seen_physio then p_seen_club_physio end;
  v_outside boolean := p_seen_physio and p_seen_club_physio is false;
begin
  if not public.can_report_for(p_athlete_id) then
    raise exception 'Only athletes and their guardians can report injuries';
  end if;
  if coalesce(trim(p_body_area), '') = '' or coalesce(trim(p_description), '') = '' then
    raise exception 'Say where the injury is and what happened';
  end if;
  if p_injured_on is null or p_injured_on > public.club_today() then
    raise exception 'Choose the day it happened';
  end if;
  v_problem := public.injury_physio_seen_problem(
    p_seen_physio, p_seen_club_physio, p_seen_physio_name, p_seen_physio_practice);
  if v_problem is not null then
    raise exception '%', v_problem;
  end if;

  insert into public.injuries (
    athlete_id, reported_by, body_area, description, injured_on, restrictions, expected_return,
    concussion, seen_physio, seen_club_physio, seen_physio_name, seen_physio_practice
  )
  values (
    p_athlete_id, auth.uid(), trim(p_body_area), trim(p_description), p_injured_on,
    nullif(trim(p_restrictions), ''), p_expected_return, coalesce(p_concussion, false),
    p_seen_physio, v_club,
    case when v_outside then trim(p_seen_physio_name) end,
    case when v_outside then trim(p_seen_physio_practice) end
  )
  returning id into v_id;

  insert into public.injury_updates (
    injury_id, author_id, author_name, kind, notes, restrictions, expected_return, concussion
  )
  values (
    v_id, auth.uid(), public.my_display_name(), 'reported', trim(p_description),
    nullif(trim(p_restrictions), ''), p_expected_return,
    case when coalesce(p_concussion, false) then true end
  );
  return v_id;
end;
$$;
revoke execute on function public.report_injury(
  uuid, text, text, date, text, date, boolean, boolean, boolean, text, text
) from public, anon;
grant execute on function public.report_injury(
  uuid, text, text, date, text, date, boolean, boolean, boolean, text, text
) to authenticated;

-- The athlete or a parent changes the answer later, such as once they've
-- seen someone. Each change goes in the history.
create or replace function public.update_injury_physio_seen(
  p_injury_id uuid,
  p_seen_physio boolean,
  p_seen_club_physio boolean default null,
  p_seen_physio_name text default null,
  p_seen_physio_practice text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_injury public.injuries;
  v_problem text;
  v_club boolean := case when p_seen_physio then p_seen_club_physio end;
  v_outside boolean := p_seen_physio and p_seen_club_physio is false;
  v_name text := case when v_outside then trim(p_seen_physio_name) end;
  v_practice text := case when v_outside then trim(p_seen_physio_practice) end;
begin
  select * into v_injury from public.injuries where id = p_injury_id for update;
  if v_injury.id is null or v_injury.athlete_left_at is not null
     or not public.can_report_for(v_injury.athlete_id) then
    raise exception 'Only the athlete and their parents or guardians can change who they’ve seen';
  end if;
  if p_seen_physio is null then
    raise exception 'Say whether they’ve seen a physio';
  end if;
  v_problem := public.injury_physio_seen_problem(
    p_seen_physio, p_seen_club_physio, p_seen_physio_name, p_seen_physio_practice);
  if v_problem is not null then
    raise exception '%', v_problem;
  end if;
  if v_injury.seen_physio is not distinct from p_seen_physio
     and v_injury.seen_club_physio is not distinct from v_club
     and v_injury.seen_physio_name is not distinct from v_name
     and v_injury.seen_physio_practice is not distinct from v_practice then
    return;
  end if;

  update public.injuries
  set seen_physio = p_seen_physio,
      seen_club_physio = v_club,
      seen_physio_name = v_name,
      seen_physio_practice = v_practice
  where id = p_injury_id;

  insert into public.injury_updates (injury_id, author_id, author_name, kind, notes)
  values (
    p_injury_id, auth.uid(), public.my_display_name(), 'physio_seen',
    public.injury_physio_seen_text(p_seen_physio, v_club, v_name, v_practice)
  );
end;
$$;
revoke execute on function public.update_injury_physio_seen(uuid, boolean, boolean, text, text)
  from public, anon;
grant execute on function public.update_injury_physio_seen(uuid, boolean, boolean, text, text)
  to authenticated;

-- ---------------------------------------------------------------------------
-- A physio acknowledges the report
-- ---------------------------------------------------------------------------

create or replace function public.acknowledge_injury(p_injury_id uuid, p_notes text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_injury public.injuries;
begin
  select * into v_injury from public.injuries where id = p_injury_id for update;
  if v_injury.id is null or v_injury.athlete_left_at is not null
     or not public.can_acknowledge_injury(v_injury.athlete_id) then
    raise exception 'Only the athlete’s physios can acknowledge an injury report';
  end if;
  if v_injury.physio_acknowledged_at is not null then
    raise exception '% already acknowledged this report',
      coalesce(v_injury.physio_acknowledged_by_name, 'A physio');
  end if;
  if v_injury.status = 'cleared' then
    raise exception 'This injury is already cleared';
  end if;

  update public.injuries
  set physio_acknowledged_by = auth.uid(),
      physio_acknowledged_by_name = public.my_display_name(),
      physio_acknowledged_at = now()
  where id = p_injury_id;

  insert into public.injury_updates (injury_id, author_id, author_name, author_role, kind, notes)
  values (
    p_injury_id, auth.uid(), public.my_display_name(), 'physio', 'physio_acknowledged',
    nullif(trim(p_notes), '')
  );
end;
$$;
revoke execute on function public.acknowledge_injury(uuid, text) from public, anon;
grant execute on function public.acknowledge_injury(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- The injuries a member sees, with the new fields
-- ---------------------------------------------------------------------------

drop function if exists public.visible_injuries(boolean, uuid);
create or replace function public.visible_injuries(
  p_include_cleared boolean default false,
  p_injury_id uuid default null
)
returns table (
  id uuid, athlete_id uuid, athlete_name text, body_area text, description text,
  injured_on date, restrictions text, expected_return date, status public.injury_status,
  coach_endorsed_by uuid, cleared_at timestamptz, created_at timestamptz,
  last_update_at timestamptz, can_report boolean, waiting_for_me boolean, concussion boolean,
  earliest_clearance date, needs_physio boolean, can_update boolean, logged_by_role text,
  seen_physio boolean, seen_club_physio boolean, seen_physio_name text,
  seen_physio_practice text, physio_acknowledged_by_name text,
  physio_acknowledged_at timestamptz, can_acknowledge boolean, has_physio boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    i.id, i.athlete_id,
    coalesce(nullif(p.full_name, ''), p.email, i.athlete_name),
    i.body_area, i.description, i.injured_on, i.restrictions, i.expected_return, i.status,
    i.coach_endorsed_by, i.cleared_at, i.created_at,
    (select max(u.created_at) from public.injury_updates u where u.injury_id = i.id),
    public.can_report_for(i.athlete_id),
    i.athlete_left_at is null and i.athlete_id <> auth.uid()
      and not public.is_guardian_of(i.athlete_id) and (
      (i.status = 'clearance_requested'
        and (public.physio_looks_after(i.athlete_id)
          or (public.coaches_athlete(i.athlete_id) and not public.endorsement_needs_physio(i))))
      or (i.status = 'coach_endorsed' and public.committee_sees_injuries_of(i.athlete_id)
        and i.coach_endorsed_by is distinct from auth.uid())
    ),
    i.concussion,
    public.earliest_concussion_clearance(i),
    public.endorsement_needs_physio(i),
    i.athlete_left_at is null and public.can_add_injury_update(i.athlete_id),
    i.logged_by_role,
    i.seen_physio, i.seen_club_physio, i.seen_physio_name, i.seen_physio_practice,
    i.physio_acknowledged_by_name, i.physio_acknowledged_at,
    i.athlete_left_at is null and i.status <> 'cleared' and i.physio_acknowledged_at is null
      and public.can_acknowledge_injury(i.athlete_id),
    i.physio_acknowledged_at is not null or public.athlete_has_physio(i.athlete_id)
  from public.injuries i
  left join public.profiles p on p.id = i.athlete_id
  where public.can_view_injury_details(i.athlete_id)
    and (p_include_cleared or i.status <> 'cleared' or i.id = p_injury_id)
    and (p_include_cleared or i.athlete_left_at is null or i.id = p_injury_id)
    and (p_injury_id is null or i.id = p_injury_id)
  order by i.status = 'cleared', i.created_at desc;
$$;
revoke execute on function public.visible_injuries(boolean, uuid) from public, anon;
grant execute on function public.visible_injuries(boolean, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Push to-dos: injury reports waiting for the member to acknowledge
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'member_todos_before_physio_ack'
  ) then
    alter function public.member_todos(uuid, timestamptz) rename to member_todos_before_physio_ack;
  end if;
end;
$$;

revoke execute on function public.member_todos_before_physio_ack(uuid, timestamptz)
  from public, anon, authenticated;

create or replace function public.member_todos(p_profile_id uuid, p_now timestamptz default now())
returns table (todo_key text, title text, detail text, href text)
language plpgsql
set search_path = ''
as $$
declare
  v_old_claims text;
  v_old_sub text;
  r record;
begin
  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);

  for r in select * from public.member_todos_before_physio_ack(p_profile_id, p_now) loop
    todo_key := r.todo_key; title := r.title; detail := r.detail; href := r.href;
    return next;
  end loop;

  perform set_config('request.jwt.claims', json_build_object('sub', p_profile_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_profile_id::text, true);

  -- A new injury report for one of the physio's athletes, once each. No
  -- injury details: a notification can show on a locked phone.
  if public.is_approved()
     and coalesce((public.member_features() ->> 'injuries')::boolean, true) then
    for r in
      select * from public.visible_injuries()
      where can_acknowledge and status = 'injured'
    loop
      todo_key := 'injury-acknowledge:' || r.id;
      title := 'Acknowledge ' || coalesce(r.athlete_name, 'an athlete') || '’s injury report';
      detail := 'A new injury report for you to see';
      href := '/injuries/' || r.id;
      return next;
    end loop;
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
end;
$$;

revoke execute on function public.member_todos(uuid, timestamptz) from public, anon, authenticated;

commit;
