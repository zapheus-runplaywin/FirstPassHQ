-- Tests and records: a lift's ratio is entered, never a body weight.
--
-- Matt (14 December 2026, thread "Add club milestones and records"):
-- "Change it so that the ratio is entered not the lift amount or body
-- weight." A coach now enters an adult's lift for body weight as a ratio
-- (such as 1.4, the weight lifted over their body weight for those reps)
-- beside the weight and reps. No body weight is taken or shown any more,
-- to anyone. The heaviest-lift record still comes from the weight entered.
-- Supersedes FIT-6's and FIT-7's body weight (docs/specs/fitness-tests.md).
--
-- Adds one nullable column, fitness_results.bw_ratio. Body weights already
-- saved stay stored, are never shown again, and stand in for a ratio (the
-- weight over the body weight) where no ratio was entered: nothing is
-- deleted or changed. Functions are recreated with the same signatures.

begin;

alter table public.fitness_results add column if not exists bw_ratio numeric(4, 2)
  check (bw_ratio is null or bw_ratio between 0.1 and 5);
comment on column public.fitness_results.bw_ratio is
  'An adult''s lift for body weight as the coach entered it (the weight lifted over their body weight, such as 1.40). Lifts only, never for under 18s.';
comment on column public.fitness_results.body_weight_kg is
  'No longer taken or shown (14 December 2026). Kept for results saved before; used only to work out a ratio for them.';

-- A coach or admin saves one test's results for a squad or team, all or
-- nothing (see 20261211720000_fitness_tests.sql). p_results: [{athlete_id,
-- value, reps, ratio}]; a body weight is refused.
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
  v_ratio numeric;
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
    v_ratio := (v_item ->> 'ratio')::numeric;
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
    if v_item ? 'body_weight_kg' and v_item ->> 'body_weight_kg' is not null then
      raise exception 'Body weight isn''t recorded: enter the lift for body weight instead';
    end if;
    if v_ratio is not null and v_test.kind <> 'lift' then
      raise exception 'Only a lift has a lift for body weight';
    end if;
    if v_ratio is not null and (v_ratio not between 0.1 and 5 or v_ratio <> round(v_ratio, 2)) then
      raise exception 'A lift for body weight is 0.1 to 5, such as 1.4';
    end if;
    insert into public.fitness_results (
      test_id, athlete_id, team_id, done_on, value, reps, bw_ratio, checked,
      recorded_by, recorded_by_name, checked_by, checked_at
    ) values (
      p_test_id, v_athlete, p_team_id, p_done_on, v_value, v_reps, v_ratio, true,
      auth.uid(), v_name, auth.uid(), now()
    );
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke execute on function public.save_fitness_results(uuid, uuid, date, jsonb) from public, anon;
grant execute on function public.save_fitness_results(uuid, uuid, date, jsonb) to authenticated;

-- An athlete's tests page (see 20261212110000_fitness_no_lifts_under_18.sql).
-- A lift carries its ratio, seen by whoever sees the result; never a body
-- weight.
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
  v_minor boolean := public.athlete_is_minor(p_athlete_id);
begin
  if not public.may_see_fitness_of(p_athlete_id) then
    return null;
  end if;
  v_coach := public.fitness_may_coach(p_athlete_id);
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
        'ratio', coalesce(r.bw_ratio, round(r.value / r.body_weight_kg, 2)),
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

-- Makes a result the club record where it beats the one standing (see
-- 20261212500000_club_records.sql); the body-weight record uses the ratio
-- entered, or one worked out from a body weight saved before.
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
    v_ratio := case when v_way = 'body_weight'
      then coalesce(r.bw_ratio, round(r.value / r.body_weight_kg, 2)) end;
    continue when v_way = 'body_weight' and (v_kind <> 'lift' or v_ratio is null);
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

drop trigger if exists fitness_results_record on public.fitness_results;
create trigger fitness_results_record
  after insert or update of checked, value, reps, body_weight_kg, bw_ratio on public.fitness_results
  for each row execute function public.fitness_results_record_trigger();

-- Works a test's records out again from the results left (see
-- 20261212500000_club_records.sql).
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
      and (p_way = 'best' or x.bw_ratio is not null or x.body_weight_kg is not null)
    order by x.done_on, x.created_at
  loop
    perform public.fitness_consider_record(r.id);
  end loop;
end;
$$;
revoke execute on function public.fitness_recount_records(uuid, text) from public, anon, authenticated;

commit;
