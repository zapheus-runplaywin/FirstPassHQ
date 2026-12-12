-- Tests and records: no lifts for under 18s.
--
-- Matt (12 December 2026, thread "Add club milestones and records"):
-- "Close lifts for under 18s". Part 2a let an under 18 lift for 3 or more
-- reps; now no lift result or lift goal is saved for a member under 18, a
-- coach's lift sheet leaves them out, and their page shows no lift. Any
-- lift already saved for an under 18 stays stored (nothing is deleted) but
-- isn't shown. Replaces FIT-6's "3 or more reps" (docs/specs/fitness-tests.md).
--
-- Functions only (create or replace, same signatures). No table, column or
-- row changes.

begin;

-- Checks one value for a test, and returns why it can't be saved, or null.
-- A lift's reps come separately; nothing is lifted by an under 18.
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
    when p_kind = 'lift' and p_minor then 'Lifts aren''t recorded for under 18s'
    when p_kind = 'lift' and p_value > 500 then 'A lift is at most 500 kg'
    when p_kind = 'lift' and p_reps is null then 'Enter the reps lifted'
    when p_kind <> 'lift' and p_reps is not null then 'Only a lift has reps'
    else null
  end;
$$;
revoke execute on function public.fitness_value_problem(text, numeric, integer, boolean) from public, anon, authenticated;

-- A coach's sheet for entering one test for a whole squad or team (see
-- 20261211720000_fitness_tests.sql). For a lift, under 18s are left out.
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
  v_lift boolean := exists (select 1 from public.fitness_tests t where t.id = p_test_id and t.kind = 'lift');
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
    and not (v_lift and public.athlete_is_minor(p.id))
  order by 2;
end;
$$;
revoke execute on function public.fitness_team_sheet(uuid, uuid) from public, anon;
grant execute on function public.fitness_team_sheet(uuid, uuid) to authenticated;

-- An athlete's tests page (see 20261211720000_fitness_tests.sql). An under
-- 18's has no lift goals or results.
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
  v_minor boolean := public.athlete_is_minor(p_athlete_id);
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
    'minor', v_minor,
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
        and not (v_minor and exists (
          select 1 from public.fitness_tests t where t.id = g.test_id and t.kind = 'lift'))
    ), '[]'::jsonb),
    'results', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id, 'test_id', r.test_id, 'done_on', r.done_on, 'value', r.value, 'reps', r.reps,
        'body_weight_kg', case when v_sees_weight then r.body_weight_kg end,
        'checked', r.checked, 'recorded_by_name', r.recorded_by_name
      ) order by r.done_on desc, r.created_at desc)
      from public.fitness_results r
      where r.athlete_id = p_athlete_id
        and not (v_minor and exists (
          select 1 from public.fitness_tests t where t.id = r.test_id and t.kind = 'lift'))
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.fitness_athlete_page(uuid) from public, anon;
grant execute on function public.fitness_athlete_page(uuid) to authenticated;

commit;
