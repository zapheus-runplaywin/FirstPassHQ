-- Tests, personal bests and coach-set goals (milestones and records, part 2a).
--
-- Matt (11 December 2026, thread "Add club milestones and records", design
-- https://claude.ai/artifact/W6YXamkBZLvUaC2iojUDEC, "Go with all sixteen"):
--
--   - The club chooses its tests from a set list: Yo-yo IR1 (level and
--     shuttle), Bronco, 1 km and 2 km time trials, back squat, bench press,
--     trap bar deadlift (each lift as weight and reps) and chin-ups. Admins
--     can add a timed, distance or reps test of their own.
--   - Coaches of the athlete's squad or team and admins record results, so a
--     result holds only what a coach saw. An athlete can add their own 1 km
--     or 2 km time: it is "not checked" until a coach confirms it, and until
--     then it counts for no goal or personal best.
--   - Coaches set each athlete a goal for each test each season, adults and
--     juniors alike. The athlete sees their own goals, results and personal
--     bests, and a junior's verified parents see the same page.
--   - No leaderboards, places or rankings for anyone (Matt: "Just club
--     records at open level"; club records are part 2b). Nobody but the
--     athlete, a junior's parents, their coaches and admins sees anyone's
--     results, and nothing returned here lists two athletes' results side by
--     side except a coach's own team sheet for entering them.
--   - Under 18s: no body weight is recorded and no maximal lifts: a lift
--     needs 3 or more reps, and no 1-rep max is worked out. Body weight is
--     seen only by the athlete and their coaches.
--   - Results and goals are kept like goals, under Keeping records
--     (retention_goals_months), and go with the account.
--
-- A coach's or admin's view of an under 18's results goes in their record
-- views, like season KPIs (GOAL-6).
--
-- Everything here is behind the Club features switch "Tests and records"
-- (fitnessTests), off by default (it can be on for pilot teams only).
--
-- Additive only: three new tables (reached only through functions), new
-- functions, one more kind of record view, and purge_expired_records made
-- again with two more deletes. No existing rows change.

begin;

-- ---------------------------------------------------------------------------
-- The switch
-- ---------------------------------------------------------------------------

-- Whether tests are on for the signed-in member: off by default, and off
-- outside the pilot teams while it is pilot-only.
create or replace function public.fitness_tests_on()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((public.member_features() ->> 'fitnessTests')::boolean, false);
$$;
revoke execute on function public.fitness_tests_on() from public, anon;
grant execute on function public.fitness_tests_on() to authenticated;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- The tests the club can use: the set list (with a key) and the club's own.
create table if not exists public.fitness_tests (
  id uuid primary key default gen_random_uuid(),
  -- The set list's tests have a key; the club's own have none.
  key text unique check (key is null or key ~ '^[a-z0-9_]{2,30}$'),
  name text not null check (length(trim(name)) between 1 and 40),
  -- yoyo: level and shuttle; time: seconds, lower is better; distance:
  -- metres; reps: a count; lift: weight in kg and reps.
  kind text not null check (kind in ('yoyo', 'time', 'distance', 'reps', 'lift')),
  in_use boolean not null default true,
  -- Only the 1 km and 2 km time trials: an athlete may add their own time.
  self_entry boolean not null default false,
  sort_order integer not null default 100,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint fitness_tests_own_kinds check (key is not null or kind in ('time', 'distance', 'reps'))
);
create unique index if not exists fitness_tests_name_once on public.fitness_tests (lower(trim(name)));

insert into public.fitness_tests (key, name, kind, self_entry, sort_order) values
  ('yoyo_ir1', 'Yo-yo IR1', 'yoyo', false, 10),
  ('bronco', 'Bronco', 'time', false, 20),
  ('run_1km', '1 km', 'time', true, 30),
  ('run_2km', '2 km', 'time', true, 40),
  ('back_squat', 'Back squat', 'lift', false, 50),
  ('bench_press', 'Bench press', 'lift', false, 60),
  ('trap_bar_deadlift', 'Trap bar deadlift', 'lift', false, 70),
  ('chin_ups', 'Chin-ups', 'reps', false, 80)
on conflict (key) do nothing;

-- One athlete's result in one test.
create table if not exists public.fitness_results (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.fitness_tests (id) on delete cascade,
  athlete_id uuid not null references public.profiles (id) on delete cascade,
  -- The squad or team it was recorded with (none for an athlete's own time).
  team_id uuid references public.teams (id) on delete set null,
  done_on date not null,
  -- Seconds (time), metres (distance), a count (reps), level.shuttle (yoyo,
  -- such as 19.2) or the weight lifted in kg (lift).
  value numeric(8, 1) not null check (value > 0 and value <= 100000),
  reps smallint check (reps is null or reps between 1 and 50),
  -- Adults only, and only if the coach enters it: seen by the athlete and
  -- their coaches, never on anything else.
  body_weight_kg numeric(4, 1) check (body_weight_kg is null or body_weight_kg between 25 and 250),
  -- False for an athlete's own time until a coach confirms it.
  checked boolean not null default true,
  recorded_by uuid references public.profiles (id) on delete set null,
  recorded_by_name text,
  checked_by uuid references public.profiles (id) on delete set null,
  checked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists fitness_results_athlete_idx on public.fitness_results (athlete_id, test_id, done_on desc);
create index if not exists fitness_results_done_idx on public.fitness_results (done_on);

-- A coach-set goal: one per athlete, test and season.
create table if not exists public.fitness_goals (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.fitness_tests (id) on delete cascade,
  athlete_id uuid not null references public.profiles (id) on delete cascade,
  season integer not null,
  -- Same unit as a result's value. For a lift: the weight, with target_reps.
  target numeric(8, 1) not null check (target > 0 and target <= 100000),
  target_reps smallint check (target_reps is null or target_reps between 1 and 50),
  set_by uuid references public.profiles (id) on delete set null,
  set_by_name text,
  set_at timestamptz not null default now(),
  unique (athlete_id, test_id, season)
);

alter table public.fitness_tests enable row level security;
alter table public.fitness_results enable row level security;
alter table public.fitness_goals enable row level security;
drop policy if exists "no AI assistant sign-ins" on public.fitness_tests;
create policy "no AI assistant sign-ins" on public.fitness_tests as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.fitness_results;
create policy "no AI assistant sign-ins" on public.fitness_results as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.fitness_goals;
create policy "no AI assistant sign-ins" on public.fitness_goals as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
-- Read and written only through the functions below.
revoke all on public.fitness_tests from public, anon, authenticated;
revoke all on public.fitness_results from public, anon, authenticated;
revoke all on public.fitness_goals from public, anon, authenticated;
grant all on public.fitness_tests to service_role;
grant all on public.fitness_results to service_role;
grant all on public.fitness_goals to service_role;

-- A child's record views gain their test results opened by a coach or admin.
alter table public.record_access_log drop constraint if exists record_access_log_kind_check;
alter table public.record_access_log add constraint record_access_log_kind_check check (
  kind in (
    'injury', 'injury_document', 'injury_document_shared', 'check_ins', 'goals', 'member_record',
    'kpis', 'survey_answers', 'medical', 'assessment', 'assessment_audit', 'tests'
  )
);

-- ---------------------------------------------------------------------------
-- Helpers (used only inside the functions below)
-- ---------------------------------------------------------------------------

-- The season goals belong to: the newest season with squads or teams still
-- running, or this year if there are none.
create or replace function public.fitness_season()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select max(t.season) from public.teams t where not t.archived),
    extract(year from public.club_today())::integer
  );
$$;
revoke execute on function public.fitness_season() from public, anon, authenticated;

-- Whether the signed-in member coaches this squad or team now: a coach in it,
-- approved, cleared to work with children and not stood down, while the
-- squad or team runs (like coaches_athlete).
create or replace function public.fitness_coaches_team(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_approved() and public.can_work_with_children() and exists (
    select 1
    from public.team_members tm
    join public.teams t on t.id = tm.team_id
    where tm.team_id = p_team_id
      and tm.profile_id = auth.uid()
      and tm.team_role = 'coach'
      and not t.archived
      and t.selections_completed_at is null
  );
$$;
revoke execute on function public.fitness_coaches_team(uuid) from public, anon, authenticated;

-- Whether the signed-in member may record results and set goals for an
-- athlete: one of their coaches, or an admin; never for themselves.
create or replace function public.fitness_may_coach(p_athlete_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_athlete_id is distinct from auth.uid()
    and public.fitness_tests_on()
    and (public.coaches_athlete(p_athlete_id) or public.is_admin());
$$;
revoke execute on function public.fitness_may_coach(uuid) from public, anon, authenticated;

-- Whether the signed-in member may see an athlete's results and goals: the
-- athlete, a verified parent or guardian of an athlete under 18, one of
-- their coaches, or an admin. Never teammates, the committee, managers or
-- physios.
create or replace function public.may_see_fitness_of(p_athlete_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_approved()
    and public.fitness_tests_on()
    and exists (select 1 from public.profiles p where p.id = p_athlete_id and p.status = 'approved')
    and (
      p_athlete_id = auth.uid()
      or (public.athlete_is_minor(p_athlete_id) and public.is_verified_guardian_of(p_athlete_id))
      or public.coaches_athlete(p_athlete_id)
      or public.is_admin()
    );
$$;
revoke execute on function public.may_see_fitness_of(uuid) from public, anon, authenticated;

-- Checks one value for a test, and returns why it can't be saved, or null.
-- A lift's reps come separately; an under 18 lifts for 3 or more reps.
create or replace function public.fitness_value_problem(
  p_kind text, p_value numeric, p_reps integer, p_minor boolean
)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_value is null or p_value <= 0 then 'Enter a result'
    when p_kind = 'time' and p_value > 36000 then 'A time is at most 10 hours'
    when p_kind = 'distance' and p_value > 100000 then 'A distance is at most 100 km'
    when p_kind = 'reps' and (p_value <> trunc(p_value) or p_value > 1000) then 'Reps are a whole number up to 1000'
    when p_kind = 'yoyo' and (trunc(p_value) not between 5 and 23
      or (p_value * 10) % 10 not between 1 and 8) then 'A yo-yo result is a level (5 to 23) and a shuttle (1 to 8)'
    when p_kind = 'lift' and p_value > 500 then 'A lift is at most 500 kg'
    when p_kind = 'lift' and p_reps is null then 'Enter the reps lifted'
    when p_kind = 'lift' and p_minor and p_reps < 3 then
      'Under 18s lift for 3 or more reps, never a 1-rep max'
    when p_kind <> 'lift' and p_reps is not null then 'Only a lift has reps'
    else null
  end;
$$;
revoke execute on function public.fitness_value_problem(text, numeric, integer, boolean) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- The tests
-- ---------------------------------------------------------------------------

-- The tests in use, for any member with tests on.
create or replace function public.fitness_tests_in_use()
returns table (id uuid, key text, name text, kind text, self_entry boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.key, t.name, t.kind, t.self_entry
  from public.fitness_tests t
  where t.in_use and public.is_approved() and public.fitness_tests_on()
  order by t.sort_order, t.name;
$$;
revoke execute on function public.fitness_tests_in_use() from public, anon;
grant execute on function public.fitness_tests_in_use() to authenticated;

-- Every test, in use or not, for an admin choosing the club's.
create or replace function public.admin_fitness_tests()
returns table (id uuid, key text, name text, kind text, self_entry boolean, in_use boolean, results integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can choose the club''s tests' using errcode = '42501';
  end if;
  return query
  select t.id, t.key, t.name, t.kind, t.self_entry, t.in_use,
    (select count(*)::integer from public.fitness_results r where r.test_id = t.id)
  from public.fitness_tests t
  order by t.sort_order, t.name;
end;
$$;
revoke execute on function public.admin_fitness_tests() from public, anon;
grant execute on function public.admin_fitness_tests() to authenticated;

-- An admin puts a test in use or takes it out. Results and goals are kept.
create or replace function public.admin_set_fitness_test_in_use(p_test_id uuid, p_in_use boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can choose the club''s tests' using errcode = '42501';
  end if;
  update public.fitness_tests set in_use = coalesce(p_in_use, false) where id = p_test_id;
  if not found then
    raise exception 'That test isn''t in the list';
  end if;
end;
$$;
revoke execute on function public.admin_set_fitness_test_in_use(uuid, boolean) from public, anon;
grant execute on function public.admin_set_fitness_test_in_use(uuid, boolean) to authenticated;

-- An admin adds a test of the club's own: timed, a distance, or reps.
create or replace function public.admin_add_fitness_test(p_name text, p_kind text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := trim(coalesce(p_name, ''));
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can add a test' using errcode = '42501';
  end if;
  if length(v_name) not between 1 and 40 then
    raise exception 'Give the test a name of up to 40 characters';
  end if;
  if p_kind is null or p_kind not in ('time', 'distance', 'reps') then
    raise exception 'A club''s own test is timed, a distance or reps';
  end if;
  if exists (select 1 from public.fitness_tests t where lower(trim(t.name)) = lower(v_name)) then
    raise exception 'There is already a test called %', v_name;
  end if;
  insert into public.fitness_tests (name, kind, created_by, sort_order)
  values (v_name, p_kind, auth.uid(), 200)
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.admin_add_fitness_test(text, text) from public, anon;
grant execute on function public.admin_add_fitness_test(text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Coaches record results
-- ---------------------------------------------------------------------------

-- The squads and teams the signed-in member records results for: the ones
-- they coach now, or every running one for an admin.
create or replace function public.fitness_teams()
returns table (id uuid, name text, kind text, athletes integer, has_minors boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.name, t.kind::text,
    (select count(*)::integer from public.team_members a
     where a.team_id = t.id and a.team_role = 'athlete'),
    exists (select 1 from public.team_members a
      where a.team_id = t.id and a.team_role = 'athlete' and public.athlete_is_minor(a.profile_id))
  from public.teams t
  where not t.archived
    and public.fitness_tests_on()
    and (public.fitness_coaches_team(t.id) or public.is_admin())
  order by t.kind = 'squad' desc, t.sort_order, t.name;
$$;
revoke execute on function public.fitness_teams() from public, anon;
grant execute on function public.fitness_teams() to authenticated;

-- A coach's sheet for entering one test for a whole squad or team: each
-- athlete with whether they are injured (left out, from the same markers the
-- registers show), their last checked result and this season's goal. Only
-- for its coaches and admins; the signed-in member is left out of their own.
create or replace function public.fitness_team_sheet(p_team_id uuid, p_test_id uuid)
returns table (
  athlete_id uuid,
  athlete_name text,
  minor boolean,
  injured boolean,
  last_value numeric,
  last_reps integer,
  last_on date,
  goal_target numeric,
  goal_reps integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_season integer := public.fitness_season();
begin
  if not public.fitness_tests_on() or not (public.fitness_coaches_team(p_team_id) or public.is_admin()) then
    raise exception 'Only the squad''s or team''s coaches and admins record its tests' using errcode = '42501';
  end if;
  return query
  with injured as (
    select m.athlete_id from public.team_injury_markers(p_team_id) m where m.marker = 'injured'
  )
  select p.id,
    coalesce(nullif(trim(p.preferred_name), ''), nullif(trim(p.full_name), ''), 'Unnamed member'),
    public.athlete_is_minor(p.id),
    exists (select 1 from injured i where i.athlete_id = p.id),
    last.value, last.reps::integer, last.done_on,
    g.target, g.target_reps::integer
  from public.team_members tm
  join public.profiles p on p.id = tm.profile_id
  left join lateral (
    select r.value, r.reps, r.done_on from public.fitness_results r
    where r.athlete_id = p.id and r.test_id = p_test_id and r.checked
    order by r.done_on desc, r.created_at desc limit 1
  ) last on true
  left join public.fitness_goals g
    on g.athlete_id = p.id and g.test_id = p_test_id and g.season = v_season
  where tm.team_id = p_team_id
    and tm.team_role = 'athlete'
    and p.status = 'approved'
    and p.id <> auth.uid()
  order by 2;
end;
$$;
revoke execute on function public.fitness_team_sheet(uuid, uuid) from public, anon;
grant execute on function public.fitness_team_sheet(uuid, uuid) to authenticated;

-- A coach or admin saves one test's results for a squad or team, all or
-- nothing. p_results: [{athlete_id, value, reps, body_weight_kg}]. Each
-- athlete must be one of its athletes, and never the signed-in member.
create or replace function public.save_fitness_results(
  p_test_id uuid, p_team_id uuid, p_done_on date, p_results jsonb
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_test public.fitness_tests;
  v_item jsonb;
  v_athlete uuid;
  v_value numeric;
  v_reps integer;
  v_weight numeric;
  v_minor boolean;
  v_problem text;
  v_name text := coalesce(public.member_display_name(auth.uid()), 'A coach');
  v_count integer := 0;
begin
  if not public.fitness_tests_on() or not (public.fitness_coaches_team(p_team_id) or public.is_admin()) then
    raise exception 'Only the squad''s or team''s coaches and admins record its tests' using errcode = '42501';
  end if;
  select * into v_test from public.fitness_tests where id = p_test_id and in_use;
  if not found then
    raise exception 'That test isn''t in use';
  end if;
  if p_done_on is null or p_done_on > public.club_today() or p_done_on < public.club_today() - 366 then
    raise exception 'Choose a day in the last year, not after today';
  end if;
  if p_results is null or jsonb_typeof(p_results) <> 'array' or jsonb_array_length(p_results) = 0 then
    raise exception 'Enter at least one result';
  end if;
  if jsonb_array_length(p_results) > 200 then
    raise exception 'At most 200 results at once';
  end if;

  for v_item in select * from jsonb_array_elements(p_results) loop
    v_athlete := (v_item ->> 'athlete_id')::uuid;
    v_value := (v_item ->> 'value')::numeric;
    v_reps := (v_item ->> 'reps')::integer;
    v_weight := (v_item ->> 'body_weight_kg')::numeric;
    if v_athlete is null or v_athlete = auth.uid() then
      raise exception 'You can''t record your own results' using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.team_members tm join public.profiles p on p.id = tm.profile_id
      where tm.team_id = p_team_id and tm.profile_id = v_athlete and tm.team_role = 'athlete'
        and p.status = 'approved'
    ) then
      raise exception 'Results are only for this squad''s or team''s athletes' using errcode = '42501';
    end if;
    v_minor := public.athlete_is_minor(v_athlete);
    v_problem := public.fitness_value_problem(v_test.kind, v_value, v_reps, v_minor);
    if v_problem is not null then
      raise exception '%: %', coalesce(public.member_display_name(v_athlete), 'An athlete'), v_problem;
    end if;
    if v_weight is not null and v_minor then
      raise exception 'No body weight is recorded for under 18s';
    end if;
    if v_weight is not null and v_test.kind <> 'lift' then
      raise exception 'Body weight goes only with a lift';
    end if;
    if v_weight is not null and v_weight not between 25 and 250 then
      raise exception 'A body weight is 25 to 250 kg';
    end if;
    insert into public.fitness_results (
      test_id, athlete_id, team_id, done_on, value, reps, body_weight_kg, checked,
      recorded_by, recorded_by_name, checked_by, checked_at
    ) values (
      p_test_id, v_athlete, p_team_id, p_done_on, v_value, v_reps, v_weight, true,
      auth.uid(), v_name, auth.uid(), now()
    );
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke execute on function public.save_fitness_results(uuid, uuid, date, jsonb) from public, anon;
grant execute on function public.save_fitness_results(uuid, uuid, date, jsonb) to authenticated;

-- An athlete adds their own time in a test that allows it (1 km and 2 km).
-- It is not checked until a coach confirms it.
create or replace function public.add_my_fitness_result(p_test_id uuid, p_done_on date, p_value numeric)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_test public.fitness_tests;
  v_problem text;
  v_id uuid;
begin
  if not public.is_approved() or not public.fitness_tests_on()
     or not exists (
       select 1 from public.profiles p
       cross join lateral unnest(public.roles_of(p.role, p.extra_roles)) as r(role)
       where p.id = auth.uid() and r.role::text = 'athlete'
     ) then
    raise exception 'Only athletes add their own times' using errcode = '42501';
  end if;
  select * into v_test from public.fitness_tests where id = p_test_id and in_use;
  if not found then
    raise exception 'That test isn''t in use';
  end if;
  if not v_test.self_entry then
    raise exception 'A coach records % results', v_test.name;
  end if;
  if p_done_on is null or p_done_on > public.club_today() or p_done_on < public.club_today() - 366 then
    raise exception 'Choose a day in the last year, not after today';
  end if;
  v_problem := public.fitness_value_problem(v_test.kind, p_value, null, public.athlete_is_minor(auth.uid()));
  if v_problem is not null then
    raise exception '%', v_problem;
  end if;
  insert into public.fitness_results (test_id, athlete_id, done_on, value, checked, recorded_by, recorded_by_name)
  values (p_test_id, auth.uid(), p_done_on, p_value, false, auth.uid(),
    coalesce(public.member_display_name(auth.uid()), 'Athlete'))
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.add_my_fitness_result(uuid, date, numeric) from public, anon;
grant execute on function public.add_my_fitness_result(uuid, date, numeric) to authenticated;

-- One of the athlete's coaches, or an admin, confirms an athlete's own time.
create or replace function public.confirm_fitness_result(p_result_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_athlete uuid;
begin
  select athlete_id into v_athlete from public.fitness_results where id = p_result_id and not checked;
  if v_athlete is null or not public.fitness_may_coach(v_athlete) then
    raise exception 'Only the athlete''s coaches and admins confirm a time' using errcode = '42501';
  end if;
  update public.fitness_results
  set checked = true, checked_by = auth.uid(), checked_at = now()
  where id = p_result_id;
end;
$$;
revoke execute on function public.confirm_fitness_result(uuid) from public, anon;
grant execute on function public.confirm_fitness_result(uuid) to authenticated;

-- Takes a result away: the athlete's coaches and admins any, and an athlete
-- their own time that isn't checked yet.
create or replace function public.remove_fitness_result(p_result_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.fitness_results;
begin
  select * into r from public.fitness_results where id = p_result_id;
  if not found or not (
    public.fitness_may_coach(r.athlete_id)
    or (r.athlete_id = auth.uid() and not r.checked and public.fitness_tests_on() and public.is_approved())
  ) then
    raise exception 'Only the athlete''s coaches and admins remove a result' using errcode = '42501';
  end if;
  delete from public.fitness_results where id = p_result_id;
end;
$$;
revoke execute on function public.remove_fitness_result(uuid) from public, anon;
grant execute on function public.remove_fitness_result(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Coaches set goals
-- ---------------------------------------------------------------------------

-- One of the athlete's coaches, or an admin, sets this season's goal for a
-- test (or changes it). A lift's goal is a weight for a number of reps; an
-- under 18's is for 3 or more reps.
create or replace function public.save_fitness_goal(
  p_athlete_id uuid, p_test_id uuid, p_target numeric, p_target_reps integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_test public.fitness_tests;
  v_problem text;
begin
  if not public.fitness_may_coach(p_athlete_id)
     or not exists (select 1 from public.profiles p where p.id = p_athlete_id and p.status = 'approved') then
    raise exception 'Only the athlete''s coaches and admins set their goals' using errcode = '42501';
  end if;
  select * into v_test from public.fitness_tests where id = p_test_id and in_use;
  if not found then
    raise exception 'That test isn''t in use';
  end if;
  v_problem := public.fitness_value_problem(v_test.kind, p_target, p_target_reps, public.athlete_is_minor(p_athlete_id));
  if v_problem is not null then
    raise exception '%', v_problem;
  end if;
  insert into public.fitness_goals (test_id, athlete_id, season, target, target_reps, set_by, set_by_name)
  values (p_test_id, p_athlete_id, public.fitness_season(), p_target, p_target_reps, auth.uid(),
    coalesce(public.member_display_name(auth.uid()), 'A coach'))
  on conflict (athlete_id, test_id, season) do update
  set target = excluded.target, target_reps = excluded.target_reps,
      set_by = excluded.set_by, set_by_name = excluded.set_by_name, set_at = now();
end;
$$;
revoke execute on function public.save_fitness_goal(uuid, uuid, numeric, integer) from public, anon;
grant execute on function public.save_fitness_goal(uuid, uuid, numeric, integer) to authenticated;

create or replace function public.remove_fitness_goal(p_goal_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_athlete uuid;
begin
  select athlete_id into v_athlete from public.fitness_goals where id = p_goal_id;
  if v_athlete is null or not public.fitness_may_coach(v_athlete) then
    raise exception 'Only the athlete''s coaches and admins remove their goals' using errcode = '42501';
  end if;
  delete from public.fitness_goals where id = p_goal_id;
end;
$$;
revoke execute on function public.remove_fitness_goal(uuid) from public, anon;
grant execute on function public.remove_fitness_goal(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- One athlete's page
-- ---------------------------------------------------------------------------

-- Everything on one athlete's tests page: this season's goals, every result
-- (checked or not) and what the signed-in member may do. Null for anyone who
-- may not see it. Body weight only for the athlete and their coaches. A
-- coach's or admin's look at an under 18's page goes in their record views.
create or replace function public.fitness_athlete_page(p_athlete_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_season integer := public.fitness_season();
  v_self boolean := p_athlete_id = auth.uid();
  v_coach boolean;
  v_sees_weight boolean;
begin
  if not public.may_see_fitness_of(p_athlete_id) then
    return null;
  end if;
  v_coach := public.fitness_may_coach(p_athlete_id);
  v_sees_weight := v_self or public.coaches_athlete(p_athlete_id);
  if v_coach then
    perform public.write_record_access(p_athlete_id, 'tests', null);
  end if;
  return jsonb_build_object(
    'athlete_id', p_athlete_id,
    'athlete_name', coalesce(public.member_display_name(p_athlete_id), 'Unnamed member'),
    'minor', public.athlete_is_minor(p_athlete_id),
    'self', v_self,
    'can_coach', v_coach,
    'season', v_season,
    'goals', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', g.id, 'test_id', g.test_id, 'target', g.target, 'target_reps', g.target_reps,
        'set_by_name', g.set_by_name, 'set_on', public.club_day(g.set_at)
      ) order by g.set_at)
      from public.fitness_goals g
      where g.athlete_id = p_athlete_id and g.season = v_season
    ), '[]'::jsonb),
    'results', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id, 'test_id', r.test_id, 'done_on', r.done_on, 'value', r.value, 'reps', r.reps,
        'body_weight_kg', case when v_sees_weight then r.body_weight_kg end,
        'checked', r.checked, 'recorded_by_name', r.recorded_by_name
      ) order by r.done_on desc, r.created_at desc)
      from public.fitness_results r
      where r.athlete_id = p_athlete_id
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.fitness_athlete_page(uuid) from public, anon;
grant execute on function public.fitness_athlete_page(uuid) to authenticated;

-- What the Tests screen starts from: whose pages the signed-in member opens
-- as theirs (their own, if they are an athlete, and each child under 18 they
-- are a verified parent or guardian of), the squads and teams they record
-- for, and whether they choose the club's tests. Null while tests are off.
create or replace function public.fitness_home()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.is_approved() and public.fitness_tests_on() then jsonb_build_object(
    'people', coalesce((
      select jsonb_agg(jsonb_build_object('athlete_id', x.id, 'athlete_name', x.name, 'relation', x.relation)
        order by x.relation desc, x.name)
      from (
        select p.id, coalesce(public.member_display_name(p.id), 'You') as name, 'self' as relation
        from public.profiles p
        where p.id = auth.uid()
          and 'athlete' = any (public.roles_of(p.role, p.extra_roles))
        union all
        select p.id, coalesce(public.member_display_name(p.id), 'Your child'), 'child'
        from public.guardianships g
        join public.profiles p on p.id = g.athlete_id
        where g.guardian_id = auth.uid()
          and p.status = 'approved'
          and public.athlete_is_minor(p.id)
          and public.is_verified_guardian_of(p.id)
      ) x
    ), '[]'::jsonb),
    'teams', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'name', t.name, 'kind', t.kind, 'athletes', t.athletes, 'has_minors', t.has_minors))
      from public.fitness_teams() t
    ), '[]'::jsonb),
    'can_set_up', public.is_admin()
  ) end;
$$;
revoke execute on function public.fitness_home() from public, anon;
grant execute on function public.fitness_home() to authenticated;

-- ---------------------------------------------------------------------------
-- Keeping records: results and goals go like goals
-- ---------------------------------------------------------------------------

-- The nightly clean-up, as it was made last (20261122300000_club_time_zone),
-- with test results and goals added at the end.
CREATE OR REPLACE FUNCTION public.purge_expired_records()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  s public.club_settings;
  v_check_ins int := 0;
  v_session_logs int := 0;
  v_load_reviews int := 0;
  v_goals int := 0;
  v_team_goals int := 0;
  v_messages int := 0;
  v_attendance int := 0;
  v_absences int := 0;
  v_certificates int := 0;
  v_access int := 0;
  v_kpis int := 0;
  v_kpi_reviews int := 0;
  v_plans int := 0;
  v_people int := 0;
  v_injuries int := 0;
  v_safeguarding int := 0;
  v_rows int := 0;
  v_votes int := 0;
  v_awards int := 0;
  v_medical int := 0;
  v_fitness_results int := 0;
  v_fitness_goals int := 0;
  v_ids uuid[];
begin
  select * into s from public.club_settings where id;
  if not found or not s.retention_enabled then
    return jsonb_build_object('enabled', false);
  end if;

  delete from public.check_ins
  where day < (public.club_today() - make_interval(months => s.retention_check_ins_months))::date
    and not public.on_legal_hold(athlete_id);
  get diagnostics v_check_ins = row_count;

  -- Session logs go with check-ins, after the same period.
  delete from public.session_logs
  where day < (public.club_today() - make_interval(months => s.retention_check_ins_months))::date
    and not public.on_legal_hold(athlete_id);
  get diagnostics v_session_logs = row_count;

  -- Coaches' "Talked with them" notes on training load go with them too.
  delete from public.load_flag_reviews
  where reviewed_on < (public.club_today() - make_interval(months => s.retention_check_ins_months))::date
    and not public.on_legal_hold(athlete_id);
  get diagnostics v_load_reviews = row_count;

  -- Goals, reflections and their comments go together, counted from the game.
  delete from public.game_goals g
  using public.fixtures f
  where f.id = g.fixture_id
    and f.starts_at < now() - make_interval(months => s.retention_goals_months)
    and not public.on_legal_hold(g.athlete_id);
  get diagnostics v_goals = row_count;
  delete from public.team_game_goals g
  using public.fixtures f
  where f.id = g.fixture_id
    and f.starts_at < now() - make_interval(months => s.retention_goals_months);
  get diagnostics v_team_goals = row_count;

  delete from public.season_kpis k
  using public.teams t
  where t.id = k.team_id and t.archived and k.team_role = 'athlete'
    and k.updated_at < now() - make_interval(months => s.retention_goals_months)
    and not public.on_legal_hold(k.profile_id);
  get diagnostics v_kpis = row_count;
  delete from public.season_kpi_reviews r
  using public.teams t
  where t.id = r.team_id and t.archived and r.team_role = 'athlete'
    and r.updated_at < now() - make_interval(months => s.retention_goals_months)
    and not public.on_legal_hold(r.profile_id);
  get diagnostics v_kpi_reviews = row_count;

  -- The message stays with who sent it, who it went to and who read it; only
  -- the text is replaced. Not while its sender or anyone it went to is on hold.
  update public.messages m
  set body = 'This message was removed after the club''s keep period.', body_removed_at = now()
  where m.body_removed_at is null
    and m.created_at < now() - make_interval(months => s.retention_messages_months)
    and (
      m.created_at < now() - make_interval(months => greatest(s.retention_child_messages_months, s.retention_messages_months))
      or not public.message_involves_child(m)
    )
    and not public.on_legal_hold(m.sender_id)
    and not exists (
      select 1 from public.message_recipients r
      where r.message_id = m.id and public.on_legal_hold(r.profile_id)
    );
  get diagnostics v_messages = row_count;

  -- A session stays whole while anyone marked at it is on hold.
  delete from public.attendance_sessions a
  where a.held_at < now() - make_interval(months => s.retention_attendance_months)
    and not exists (
      select 1 from public.attendance_marks k
      where k.session_id = a.id and public.on_legal_hold(k.profile_id)
    );
  get diagnostics v_attendance = row_count;

  delete from public.attendance_absences
  where to_day < (public.club_today() - make_interval(months => s.retention_attendance_months))::date
    and not public.on_legal_hold(athlete_id);
  get diagnostics v_absences = row_count;

  delete from public.training_certificates c
  where c.created_at < now() - make_interval(months => s.retention_certificates_months)
    and not public.on_legal_hold(c.profile_id)
    and not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'training-certificates' and o.name = c.document_path
    );
  get diagnostics v_certificates = row_count;

  -- Views of a held member's records, and the records they viewed.
  delete from public.record_access_log
  where created_at < now() - make_interval(months => s.retention_access_log_months)
    and not public.on_legal_hold(subject_id)
    and not public.on_legal_hold(viewer_id);
  get diagnostics v_access = row_count;

  -- Session plans follow the attendance keep period, counted from the session.
  delete from public.session_plans p
  where p.session_on < (public.club_today() - make_interval(months => s.retention_attendance_months))::date
    and not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'session-plans' and public.session_plan_of(o.name) = p.id
    );
  get diagnostics v_plans = row_count;

  -- People who never became members: turned down 90 days ago, or waiting 90
  -- days with no answer. Temporary helpers go a year after their end date.
  -- Their safeguarding records stay (keep_safeguarding_records_of_deleted_member).
  -- Nobody on hold goes.
  select coalesce(array_agg(p.id), '{}') into v_ids
  from public.profiles p
  where ((p.status = 'rejected'
          and coalesce(p.rejected_at, p.updated_at) < now() - interval '90 days')
      or (p.status = 'pending'
          and coalesce(p.join_requested_at, p.created_at) < now() - interval '90 days')
      or (p.role = 'volunteer' and coalesce(cardinality(p.extra_roles), 0) = 0
          and p.volunteer_until < public.club_today() - 365))
    and not public.on_legal_hold(p.id);
  delete from auth.users where id = any (v_ids);
  delete from public.profiles where id = any (v_ids);
  v_people := cardinality(v_ids);

  -- Cleared injuries of athletes who are still members, once their files are
  -- gone. Injuries of athletes who left follow purge_expired_injuries.
  delete from public.injuries i
  where i.status = 'cleared'
    and i.athlete_left_at is null
    and i.cleared_at < now() - make_interval(months => s.retention_injuries_months)
    and not public.on_legal_hold(i.athlete_id)
    and not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'injury-documents'
        and split_part(o.name, '/', 1) = i.athlete_id::text
        and split_part(o.name, '/', 2) = i.id::text
    );
  get diagnostics v_injuries = row_count;

  -- Safeguarding records, counted from when each one ended, unless the club
  -- keeps them for good. Anything still in force (a stand-down not lifted, an
  -- open exemption, a consent not withdrawn, a member's latest policy
  -- acknowledgement) stays, as does anything about a member on hold.
  -- Concerns are never removed.
  if s.retention_safeguarding_months > 0 then
    delete from public.stand_downs
    where lifted_at < now() - make_interval(months => s.retention_safeguarding_months)
      and not public.on_legal_hold(profile_id);
    get diagnostics v_rows = row_count;
    v_safeguarding := v_safeguarding + v_rows;
    delete from public.screening_notices
    where coalesce(received_on::timestamptz, recorded_at) < now() - make_interval(months => s.retention_safeguarding_months)
      and not public.on_legal_hold(profile_id);
    get diagnostics v_rows = row_count;
    v_safeguarding := v_safeguarding + v_rows;
    delete from public.volunteer_exemptions
    where ended_at < now() - make_interval(months => s.retention_safeguarding_months)
      and not public.on_legal_hold(profile_id)
      and not public.on_legal_hold(child_id);
    get diagnostics v_rows = row_count;
    v_safeguarding := v_safeguarding + v_rows;
    delete from public.child_consents
    where coalesce(withdrawn_at, athlete_left_at) < now() - make_interval(months => s.retention_safeguarding_months)
      and not public.on_legal_hold(athlete_id);
    get diagnostics v_rows = row_count;
    v_safeguarding := v_safeguarding + v_rows;
    delete from public.conduct_acceptances
    where accepted_at < now() - make_interval(months => s.retention_safeguarding_months)
      and not public.on_legal_hold(profile_id);
    get diagnostics v_rows = row_count;
    v_safeguarding := v_safeguarding + v_rows;
    delete from public.policy_acknowledgements a
    where a.acknowledged_at < now() - make_interval(months => s.retention_safeguarding_months)
      and not public.on_legal_hold(a.profile_id)
      and (a.member_left_at is not null or exists (
        select 1 from public.policy_acknowledgements later
        where later.profile_id = a.profile_id and later.acknowledged_at > a.acknowledged_at
      ));
    get diagnostics v_rows = row_count;
    v_safeguarding := v_safeguarding + v_rows;
    delete from public.guardianship_history
    where changed_at < now() - make_interval(months => s.retention_safeguarding_months)
      and not public.on_legal_hold(guardian_id)
      and not public.on_legal_hold(athlete_id);
    get diagnostics v_rows = row_count;
    v_safeguarding := v_safeguarding + v_rows;
  end if;

  -- Awards: who voted for whom goes first, leaving the points and results;
  -- later the award goes with its results, unless the club keeps them. A
  -- held member's votes keep their name, and an award they voted in or were
  -- voted for in stays.
  update public.award_ballots b
  set voter_id = null
  from public.awards a
  where a.id = b.award_id and b.voter_id is not null
    and a.closes_at < now() - make_interval(months => s.retention_award_votes_months)
    and not public.on_legal_hold(b.voter_id);
  get diagnostics v_votes = row_count;
  if s.retention_awards_months > 0 then
    delete from public.awards a
    where a.closes_at < now() - make_interval(months => s.retention_awards_months)
      and not exists (
        select 1 from public.award_ballots b
        left join public.award_votes v on v.ballot_id = b.id
        where b.award_id = a.id
          and (public.on_legal_hold(b.voter_id) or public.on_legal_hold(v.nominee_id))
      );
    get diagnostics v_awards = row_count;
  end if;

  -- Medical and emergency details nobody has checked for the club's chosen
  -- time. Not while the athlete is on hold.
  delete from public.medical_profiles
  where checked_at < now() - make_interval(months => s.retention_medical_months)
    and not public.on_legal_hold(athlete_id);
  get diagnostics v_medical = row_count;

  -- Test results and coach-set goals, like game goals: a result the club's
  -- goals keep period after the day it was done, a goal after it was set.
  -- Not while the athlete is on hold.
  delete from public.fitness_results
  where done_on < (public.club_today() - make_interval(months => s.retention_goals_months))::date
    and not public.on_legal_hold(athlete_id);
  get diagnostics v_fitness_results = row_count;
  delete from public.fitness_goals
  where set_at < now() - make_interval(months => s.retention_goals_months)
    and not public.on_legal_hold(athlete_id);
  get diagnostics v_fitness_goals = row_count;

  return jsonb_build_object(
    'enabled', true,
    'check_ins', v_check_ins,
    'session_logs', v_session_logs,
    'load_flag_reviews', v_load_reviews,
    'game_goals', v_goals,
    'team_goals', v_team_goals,
    'season_kpis', v_kpis,
    'season_kpi_reviews', v_kpi_reviews,
    'messages', v_messages,
    'attendance_sessions', v_attendance,
    'absences', v_absences,
    'certificates', v_certificates,
    'record_views', v_access,
    'session_plans', v_plans,
    'people', v_people,
    'cleared_injuries', v_injuries,
    'safeguarding_records', v_safeguarding,
    'award_voters', v_votes,
    'awards', v_awards,
    'medical_details', v_medical,
    'fitness_results', v_fitness_results,
    'fitness_goals', v_fitness_goals
  );
end;
$function$;

revoke execute on function public.purge_expired_records() from public, anon, authenticated;
grant execute on function public.purge_expired_records() to service_role;

commit;
