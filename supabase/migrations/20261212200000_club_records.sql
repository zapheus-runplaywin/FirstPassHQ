-- Open club records (part 2b of club milestones and records).
--
-- Matt (11 December 2026, thread "Add club milestones and records", design
-- https://claude.ai/artifact/W6YXamkBZLvUaC2iojUDEC, "Go with all sixteen";
-- "Just club records at open level"; "Part 2b, go", 12 December 2026):
--
--   - One club record per test, at open level, never by age, team or
--     gender. Strength shows two ways: the heaviest lift, and the lift for
--     body weight (the weight over the athlete's body weight that day). No
--     leaderboards, places or rankings: only the record itself.
--   - Adults only: a result counts only if the athlete was 18 or over on the
--     day (by date of birth; without one, only if they are an adult now).
--     Members under 18 are never on a record and never see the records.
--   - Only what a coach saw counts: a result a coach or admin recorded. An
--     athlete's own 1 km or 2 km time never counts, even once confirmed.
--   - Body weight is never shown on a record, only the ratio.
--   - A record shows the holder's initial and surname, the result and the
--     year, and stays like an honour board: if their account or the result
--     goes (Keeping records, or the account is deleted), the record stays
--     until someone beats it. If a coach removes the result as a mistake,
--     the record goes back to the best result left.
--   - Records are seen by every approved member 18 or over with a role (not
--     guests, temporary helpers or Studio on its own), the same adults who
--     see the milestones wall.
--   - Records feed the milestones wall: a new club record, or an adult
--     reaching a coach-set goal, is suggested to admins as a milestone to
--     approve (never a member under 18's).
--
-- Behind a new Club features switch "Club records" (clubRecords), off by
-- default, that works only while "Tests and records" is on too.
--
-- Additive: one new table (filled from the results already saved), new
-- functions, remove_fitness_result and the two milestone functions made
-- again with the same signatures, and the milestones kind check and
-- decided-once index widened for the two new kinds. No existing row changes.

begin;

-- ---------------------------------------------------------------------------
-- The switch
-- ---------------------------------------------------------------------------

-- Whether club records are on for the signed-in member: off by default, and
-- only while tests are on too.
create or replace function public.club_records_on()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.fitness_tests_on()
    and coalesce((public.member_features() ->> 'clubRecords')::boolean, false);
$$;
revoke execute on function public.club_records_on() from public, anon;
grant execute on function public.club_records_on() to authenticated;

-- ---------------------------------------------------------------------------
-- The table
-- ---------------------------------------------------------------------------

-- The current club record for each test, one way each: 'best' for every test,
-- and 'body_weight' for a lift. Kept as an honour board: the holder's name,
-- the result and the day stay when their account or the result goes.
create table if not exists public.fitness_club_records (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.fitness_tests (id) on delete cascade,
  way text not null check (way in ('best', 'body_weight')),
  result_id uuid references public.fitness_results (id) on delete set null,
  athlete_id uuid references public.profiles (id) on delete set null,
  -- Initial and surname, such as "S. Ortiz".
  holder_name text not null check (length(trim(holder_name)) between 1 and 80),
  value numeric(8, 1) not null,
  reps smallint,
  -- The lift over body weight, for 'body_weight' only. Body weight itself
  -- is never kept here.
  ratio numeric(4, 2),
  achieved_on date not null,
  set_at timestamptz not null default now(),
  unique (test_id, way),
  constraint fitness_club_records_ratio check ((way = 'body_weight') = (ratio is not null))
);

alter table public.fitness_club_records enable row level security;
drop policy if exists "no AI assistant sign-ins" on public.fitness_club_records;
create policy "no AI assistant sign-ins" on public.fitness_club_records as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
revoke all on public.fitness_club_records from public, anon, authenticated;
grant all on public.fitness_club_records to service_role;

-- ---------------------------------------------------------------------------
-- Helpers (used only inside the functions below)
-- ---------------------------------------------------------------------------

-- A record holder's name: the first letter of their name and their surname,
-- "S. Ortiz"; a one-word name alone.
create or replace function public.record_holder_name(p_profile_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when trim(coalesce(p.full_name, '')) ~ '\s'
      then upper(left(trim(p.full_name), 1)) || '. ' || regexp_replace(trim(p.full_name), '^.*\s', '')
    else coalesce(nullif(trim(p.full_name), ''), 'A member')
  end
  from public.profiles p where p.id = p_profile_id;
$$;
revoke execute on function public.record_holder_name(uuid) from public, anon, authenticated;

-- Whether a result can be a club record: what a coach saw (recorded by
-- someone other than the athlete, and checked), by an athlete who was 18 or
-- over that day.
create or replace function public.fitness_record_counts(p_result_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select r.checked
      and r.recorded_by is distinct from r.athlete_id
      and case
        when p.date_of_birth is not null then r.done_on >= (p.date_of_birth + interval '18 years')::date
        else not public.athlete_is_minor(p.id)
      end
    from public.fitness_results r
    join public.profiles p on p.id = r.athlete_id
    where r.id = p_result_id
  ), false);
$$;
revoke execute on function public.fitness_record_counts(uuid) from public, anon, authenticated;

-- Whether result a beats result b in a test: a lower time, otherwise a
-- higher value; for a lift's heaviest, the heavier weight, then more reps;
-- for a lift for body weight, the higher ratio. A tie never beats.
create or replace function public.fitness_beats(
  p_kind text, p_way text,
  a_value numeric, a_reps integer, a_ratio numeric,
  b_value numeric, b_reps integer, b_ratio numeric
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when p_way = 'body_weight' then a_ratio > b_ratio
    when p_kind = 'time' then a_value < b_value
    when p_kind = 'lift' then a_value > b_value
      or (a_value = b_value and coalesce(a_reps, 0) > coalesce(b_reps, 0))
    else a_value > b_value
  end;
$$;
revoke execute on function public.fitness_beats(text, text, numeric, integer, numeric, numeric, integer, numeric)
  from public, anon, authenticated;

-- Looks at one saved result and makes it the club record where it beats the
-- one standing (or there is none), each way it can.
create or replace function public.fitness_consider_record(p_result_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.fitness_results;
  v_kind text;
  v_way text;
  v_ratio numeric;
  cur public.fitness_club_records;
begin
  if not public.fitness_record_counts(p_result_id) then
    return;
  end if;
  select * into r from public.fitness_results where id = p_result_id;
  select kind into v_kind from public.fitness_tests where id = r.test_id;
  foreach v_way in array array['best', 'body_weight'] loop
    continue when v_way = 'body_weight' and (v_kind <> 'lift' or r.body_weight_kg is null);
    v_ratio := case when v_way = 'body_weight' then round(r.value / r.body_weight_kg, 2) end;
    select * into cur from public.fitness_club_records c where c.test_id = r.test_id and c.way = v_way;
    if not found then
      insert into public.fitness_club_records (test_id, way, result_id, athlete_id, holder_name, value, reps, ratio, achieved_on)
      values (r.test_id, v_way, r.id, r.athlete_id, public.record_holder_name(r.athlete_id), r.value, r.reps, v_ratio, r.done_on);
    elsif public.fitness_beats(v_kind, v_way, r.value, r.reps, v_ratio, cur.value, cur.reps, cur.ratio) then
      update public.fitness_club_records
      set result_id = r.id, athlete_id = r.athlete_id, holder_name = public.record_holder_name(r.athlete_id),
        value = r.value, reps = r.reps, ratio = v_ratio, achieved_on = r.done_on, set_at = now()
      where id = cur.id;
    end if;
  end loop;
end;
$$;
revoke execute on function public.fitness_consider_record(uuid) from public, anon, authenticated;

-- Every saved or confirmed result is looked at (only a coach's counts).
create or replace function public.fitness_results_record_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.fitness_consider_record(new.id);
  return new;
end;
$$;
revoke execute on function public.fitness_results_record_trigger() from public, anon, authenticated;
drop trigger if exists fitness_results_record on public.fitness_results;
create trigger fitness_results_record
  after insert or update of checked, value, reps, body_weight_kg on public.fitness_results
  for each row execute function public.fitness_results_record_trigger();

-- Works a test's records out again from the results left: used when a coach
-- removes the result that held one, as a mistake. With none left that
-- counts, the record goes.
create or replace function public.fitness_recount_records(p_test_id uuid, p_way text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
begin
  delete from public.fitness_club_records where test_id = p_test_id and way = p_way;
  for r in
    select x.id from public.fitness_results x
    where x.test_id = p_test_id
      and (p_way = 'best' or x.body_weight_kg is not null)
    order by x.done_on, x.created_at
  loop
    perform public.fitness_consider_record(r.id);
  end loop;
end;
$$;
revoke execute on function public.fitness_recount_records(uuid, text) from public, anon, authenticated;

-- A result as words, for a milestone: 4:58, 19.2, 1850 m, 12, 160 kg × 3.
create or replace function public.fitness_result_text(p_kind text, p_value numeric, p_reps integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_kind
    when 'time' then (floor(p_value / 60))::int || ':' || lpad((round(p_value) % 60)::int::text, 2, '0')
    when 'distance' then trim(to_char(p_value, 'FM999999')) || ' m'
    when 'lift' then rtrim(rtrim(to_char(p_value, 'FM9999.9'), '0'), '.') || ' kg × ' || coalesce(p_reps, 1)
    when 'yoyo' then trim(to_char(p_value, 'FM99.0'))
    else trim(to_char(p_value, 'FM99999'))
  end;
$$;
revoke execute on function public.fitness_result_text(text, numeric, integer) from public, anon, authenticated;

-- Whether the signed-in member sees club records: approved, 18 or over,
-- with a role other than guest, temporary helper or Studio on its own.
create or replace function public.may_see_club_records()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_approved()
    and public.club_records_on()
    and not public.athlete_is_minor(auth.uid())
    and exists (
      select 1 from public.profiles me
      cross join lateral unnest(public.roles_of(me.role, me.extra_roles)) as r(role)
      where me.id = auth.uid()
        and r.role::text not in ('guest', 'volunteer', 'studio')
    );
$$;
revoke execute on function public.may_see_club_records() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- What members see
-- ---------------------------------------------------------------------------

-- The club records, for the tests in use, in the club's order: each with
-- the holder's initial and surname, the result and the year. A lift has two
-- (heaviest, and for body weight). Never a body weight. Empty for anyone
-- who doesn't see records.
create or replace function public.club_records()
returns table (
  test_id uuid,
  test_name text,
  test_key text,
  kind text,
  way text,
  holder_name text,
  value numeric,
  reps integer,
  ratio numeric,
  year integer
)
language sql
stable
security definer
set search_path = ''
as $$
  -- A lift for body weight shows its ratio and reps, never the weight lifted,
  -- so nobody can work out the holder's body weight from the two.
  select t.id, t.name, t.key, t.kind, c.way, c.holder_name,
    case when c.way = 'body_weight' then null else c.value end, c.reps::integer, c.ratio,
    extract(year from c.achieved_on)::integer
  from public.fitness_club_records c
  join public.fitness_tests t on t.id = c.test_id
  where t.in_use and public.may_see_club_records()
  order by t.sort_order, t.name, c.way;
$$;
revoke execute on function public.club_records() from public, anon;
grant execute on function public.club_records() to authenticated;

-- ---------------------------------------------------------------------------
-- Removing a result
-- ---------------------------------------------------------------------------

-- As before (20261211720000_fitness_tests.sql); now, when the result held a
-- club record, the record is worked out again from the results left.
create or replace function public.remove_fitness_result(p_result_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.fitness_results;
  v_ways text[];
  v_way text;
begin
  select * into r from public.fitness_results where id = p_result_id;
  if not found or not (
    public.fitness_may_coach(r.athlete_id)
    or (r.athlete_id = auth.uid() and not r.checked and public.fitness_tests_on() and public.is_approved())
  ) then
    raise exception 'Only the athlete''s coaches and admins remove a result' using errcode = '42501';
  end if;
  -- The records it held, found before it goes.
  select coalesce(array_agg(x.way), '{}') into v_ways
  from public.fitness_club_records x where x.result_id = p_result_id;
  delete from public.fitness_results where id = p_result_id;
  foreach v_way in array v_ways loop
    perform public.fitness_recount_records(r.test_id, v_way);
  end loop;
end;
$$;
revoke execute on function public.remove_fitness_result(uuid) from public, anon;
grant execute on function public.remove_fitness_result(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- The records from results already saved
-- ---------------------------------------------------------------------------

select public.fitness_consider_record(x.id)
from (select id from public.fitness_results order by done_on, created_at) x;

-- ---------------------------------------------------------------------------
-- Records and goals on the milestones wall
-- ---------------------------------------------------------------------------

-- Two more kinds of milestone: record (a new open club record) and goal (an
-- adult reaching a coach-set goal). Each names its test in team_name, and is
-- decided once for that test and day.
alter table public.milestones drop constraint if exists milestones_kind_check;
alter table public.milestones add constraint milestones_kind_check
  check (kind in ('games', 'years', 'debut', 'custom', 'record', 'goal'));
alter table public.milestones drop constraint if exists milestones_kind_value;
alter table public.milestones add constraint milestones_kind_value check (
  (kind in ('games', 'years') and value is not null)
  or (kind in ('debut', 'custom', 'record', 'goal') and value is null)
);
alter table public.milestones drop constraint if exists milestones_fitness_test;
alter table public.milestones add constraint milestones_fitness_test
  check (kind not in ('record', 'goal') or team_name is not null);
drop index if exists public.milestones_decided_once;
create unique index if not exists milestones_decided_once
  on public.milestones (profile_id, kind, coalesce(value, 0), lower(coalesce(team_name, '')))
  where kind in ('games', 'years', 'debut');
create unique index if not exists milestones_fitness_decided_once
  on public.milestones (profile_id, kind, lower(team_name), achieved_on)
  where kind in ('record', 'goal');

-- The milestones the signed-in member may see (as in
-- 20261212100000_milestones_whole_club.sql). A member under 18 never sees
-- club records, so not a record milestone either.
create or replace function public.milestone_wall()
returns table (
  id uuid,
  member_name text,
  is_child boolean,
  is_me boolean,
  kind text,
  value integer,
  team_name text,
  title text,
  achieved_on date
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.id, public.milestone_name(m.profile_id), public.athlete_is_minor(m.profile_id),
    m.profile_id = auth.uid(), m.kind, m.value, m.team_name, m.title, m.achieved_on
  from public.milestones m
  where m.shown and m.removed_at is null and m.kind <> 'debut'
    and not (m.kind = 'record' and public.athlete_is_minor(auth.uid()))
    and public.may_see_milestones_of(m.profile_id)
  order by m.achieved_on desc, m.decided_at desc
  limit 300;
$$;
revoke execute on function public.milestone_wall() from public, anon;
grant execute on function public.milestone_wall() to authenticated;

-- The milestones HQ suggests (as in 20261212100000_milestones_whole_club.sql),
-- now also new open club records and adults' reached goals, each in the last
-- 60 days. Never a member under 18's.
create or replace function public.admin_milestone_suggestions()
returns table (
  profile_id uuid,
  member_name text,
  is_child boolean,
  kind text,
  value integer,
  team_id uuid,
  team_name text,
  title text,
  achieved_on date,
  how text,
  consent boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := public.club_today();
  r record;
  v_counted integer;
  v_away integer;
  v_last date;
  v_total integer;
  v_mark integer;
  v_team record;
  v_years integer;
  v_rec record;
  v_label text;
begin
  if not public.is_admin() then
    raise exception 'Only admins can see milestone suggestions' using errcode = '42501';
  end if;
  if not public.milestones_on() then
    return;
  end if;

  for r in
    select p.id, p.full_name, p.preferred_name, p.club_since_year, p.games_before_hq,
      public.athlete_is_minor(p.id) as minor
    from public.profiles p
    where p.status = 'approved'
      and p.role <> 'volunteer'
      and (public.athlete_is_minor(p.id) or not p.milestones_off)
  loop
    profile_id := r.id;
    member_name := coalesce(nullif(trim(r.preferred_name), ''), nullif(trim(r.full_name), ''), 'A member');
    is_child := r.minor;
    consent := not r.minor or public.has_celebrate_consent(r.id);

    -- Games for the club.
    if public.is_club_athlete(r.id) or r.games_before_hq > 0 then
      select count(*) filter (where not g.away), count(*) filter (where g.away),
        max(g.played_on) filter (where not g.away)
      into v_counted, v_away, v_last
      from public.milestone_games(r.id) g;
      v_total := r.games_before_hq + v_counted;
      v_mark := (v_total / 50) * 50;
      if v_mark >= 50 and not exists (
        select 1 from public.milestones m
        where m.profile_id = r.id and m.kind = 'games' and m.value = v_mark
      ) then
        select t.id, t.name into v_team
        from public.team_members tm join public.teams t on t.id = tm.team_id
        where tm.profile_id = r.id and tm.team_role = 'athlete' and not t.archived
        order by (t.squad_id is not null) desc, t.sort_order, t.name
        limit 1;
        kind := 'games';
        value := v_mark;
        team_id := v_team.id;
        team_name := v_team.name;
        title := v_mark || ' games for the club';
        achieved_on := coalesce(v_last, v_today);
        how := r.games_before_hq || ' games before HQ (entered by an admin) + '
          || v_counted || ' PlayHQ games of their squads and teams since they were placed in them = '
          || v_total
          || case when v_away > 0 then '. ' || v_away || ' more were days they were away and aren''t counted' else '' end
          || '. HQ doesn''t know who took the court: check before you approve.';
        return next;
      end if;
    end if;

    -- Years with the club.
    if r.club_since_year is not null then
      v_years := extract(year from v_today)::integer - r.club_since_year;
      v_mark := (v_years / 5) * 5;
      if v_mark >= 5 and not exists (
        select 1 from public.milestones m
        where m.profile_id = r.id and m.kind = 'years' and m.value = v_mark
      ) then
        kind := 'years';
        value := v_mark;
        team_id := null;
        team_name := null;
        title := v_mark || ' years with the club';
        achieved_on := v_today;
        how := 'With the club since ' || r.club_since_year || ' (entered by an admin).';
        return next;
      end if;
    end if;
  end loop;

  -- Open club records set in the last 60 days, by adults still on the wall.
  if public.club_records_on() then
    for v_rec in
      select c.way, c.value, c.reps, c.ratio, c.achieved_on, t.name as test_name, t.kind as test_kind, p.id as pid,
        coalesce(nullif(trim(p.preferred_name), ''), nullif(trim(p.full_name), ''), 'A member') as pname
      from public.fitness_club_records c
      join public.fitness_tests t on t.id = c.test_id
      join public.profiles p on p.id = c.athlete_id
      where t.in_use and c.achieved_on >= v_today - 60
        and p.status = 'approved' and not p.milestones_off and not public.athlete_is_minor(p.id)
    loop
      v_label := v_rec.test_name || case when v_rec.way = 'body_weight' then ' for body weight' else '' end;
      continue when exists (
        select 1 from public.milestones m
        where m.profile_id = v_rec.pid and m.kind = 'record'
          and lower(m.team_name) = lower(v_label) and m.achieved_on = v_rec.achieved_on
      );
      profile_id := v_rec.pid;
      member_name := v_rec.pname;
      is_child := false;
      kind := 'record';
      value := null;
      team_id := null;
      team_name := v_label;
      title := 'Club record: ' || v_label || ', ' || case
        when v_rec.way = 'body_weight' then to_char(v_rec.ratio, 'FM0.00') || ' × body weight'
        else public.fitness_result_text(v_rec.test_kind, v_rec.value, v_rec.reps)
      end;
      achieved_on := v_rec.achieved_on;
      how := 'The open club record for ' || v_label || ', from a result a coach recorded.';
      consent := true;
      return next;
    end loop;
  end if;

  -- An adult reaching this season's coach-set goal in the last 60 days: the
  -- first result a coach saw that met it.
  if public.fitness_tests_on() then
    for v_rec in
      select g.target, g.target_reps, t.name as test_name, t.kind as test_kind, p.id as pid,
        coalesce(nullif(trim(p.preferred_name), ''), nullif(trim(p.full_name), ''), 'A member') as pname,
        (
          select min(fr.done_on) from public.fitness_results fr
          where fr.athlete_id = g.athlete_id and fr.test_id = g.test_id and fr.checked
            and fr.done_on >= public.club_day(g.set_at)
            and case
              when t.kind = 'time' then fr.value <= g.target
              when t.kind = 'lift' then fr.value >= g.target and coalesce(fr.reps, 0) >= coalesce(g.target_reps, 1)
              else fr.value >= g.target
            end
        ) as reached_on
      from public.fitness_goals g
      join public.fitness_tests t on t.id = g.test_id
      join public.profiles p on p.id = g.athlete_id
      where g.season = public.fitness_season() and t.in_use
        and p.status = 'approved' and not p.milestones_off and not public.athlete_is_minor(p.id)
    loop
      continue when v_rec.reached_on is null or v_rec.reached_on < v_today - 60;
      continue when exists (
        select 1 from public.milestones m
        where m.profile_id = v_rec.pid and m.kind = 'goal'
          and lower(m.team_name) = lower(v_rec.test_name) and m.achieved_on = v_rec.reached_on
      );
      profile_id := v_rec.pid;
      member_name := v_rec.pname;
      is_child := false;
      kind := 'goal';
      value := null;
      team_id := null;
      team_name := v_rec.test_name;
      title := 'Reached their ' || v_rec.test_name || ' goal: '
        || public.fitness_result_text(v_rec.test_kind, v_rec.target, v_rec.target_reps);
      achieved_on := v_rec.reached_on;
      how := 'A goal their coach set this season, met by a result a coach saw.';
      consent := true;
      return next;
    end loop;
  end if;
end;
$$;
revoke execute on function public.admin_milestone_suggestions() from public, anon;
grant execute on function public.admin_milestone_suggestions() to authenticated;

-- An admin decides a milestone (as in 20261212100000_milestones_whole_club.sql),
-- now also a record or a goal, decided once for its test and day.
create or replace function public.admin_save_milestone(
  p_profile_id uuid,
  p_kind text,
  p_value integer,
  p_team_id uuid,
  p_team_name text,
  p_title text,
  p_achieved_on date,
  p_show boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_title text := trim(coalesce(p_title, ''));
begin
  if not public.is_admin() then
    raise exception 'Only admins can approve milestones' using errcode = '42501';
  end if;
  if not public.milestones_on() then
    raise exception 'Milestones are turned off' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = p_profile_id and p.status = 'approved' and p.role <> 'volunteer'
  ) then
    raise exception 'Choose an approved member';
  end if;
  if p_kind = 'debut' then
    raise exception 'Debuts aren''t milestones any more';
  end if;
  if p_kind is null or p_kind not in ('games', 'years', 'custom', 'record', 'goal') then
    raise exception 'That isn''t a kind of milestone';
  end if;
  if p_kind = 'games' and (p_value is null or p_value < 50 or p_value % 50 <> 0) then
    raise exception 'A games milestone is every 50 games';
  end if;
  if p_kind = 'years' and (p_value is null or p_value < 5 or p_value % 5 <> 0) then
    raise exception 'A years milestone is every 5 years';
  end if;
  if p_kind in ('custom', 'record', 'goal') and p_value is not null then
    raise exception 'Only games and years milestones have a number';
  end if;
  if p_kind in ('record', 'goal') and nullif(trim(coalesce(p_team_name, '')), '') is null then
    raise exception 'A record or goal needs its test';
  end if;
  if p_kind = 'custom' and not coalesce(p_show, false) then
    raise exception 'A milestone you add is shown';
  end if;
  if length(v_title) < 1 or length(v_title) > 120 then
    raise exception 'Say what the milestone is in 1 to 120 characters';
  end if;
  if p_achieved_on is null or p_achieved_on > public.club_today() or p_achieved_on < date '1900-01-01' then
    raise exception 'Choose a day that isn''t in the future';
  end if;
  if p_show is null then
    raise exception 'Choose to show it or not now';
  end if;
  if p_kind <> 'custom' and exists (
    select 1 from public.milestones m
    where m.profile_id = p_profile_id and m.kind = p_kind
      and coalesce(m.value, 0) = coalesce(p_value, 0)
      and lower(coalesce(m.team_name, '')) = lower(coalesce(trim(p_team_name), ''))
      and (m.kind not in ('record', 'goal') or m.achieved_on = p_achieved_on)
  ) then
    raise exception 'That milestone has already been decided';
  end if;

  insert into public.milestones (
    profile_id, kind, value, team_id, team_name, title, achieved_on, shown,
    decided_by, decided_by_name
  )
  values (
    p_profile_id, p_kind, p_value,
    case when p_team_id is not null and exists (select 1 from public.teams where id = p_team_id) then p_team_id end,
    nullif(trim(coalesce(p_team_name, '')), ''),
    v_title, p_achieved_on, p_show, auth.uid(), public.my_display_name()
  )
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.admin_save_milestone(uuid, text, integer, uuid, text, text, date, boolean)
  from public, anon;
grant execute on function public.admin_save_milestone(uuid, text, integer, uuid, text, text, date, boolean)
  to authenticated;

commit;
