-- Tests for 20261212500000_club_records.sql: open club records. One record
-- per test (two for a lift: heaviest and for body weight), adults only (18
-- or over on the day), only what a coach saw, never a body weight, initial
-- and surname, kept like an honour board; seen by approved members 18 or over
-- with a role; never by a member under 18. New records and adults' reached
-- goals are suggested to admins as milestones. Run on a fresh database with
-- the migrations and seed-members.sql loaded. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.m(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.eq(label text, actual text, expected text) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.test(k text) returns uuid language sql as
$$ select id from public.fitness_tests where key = k $$;
-- The records member n sees, as "Test way: holder result" lines.
create or replace function pg_temp.records(n text) returns text language plpgsql as
$$ declare r text; v text := current_setting('request.jwt.claim.sub', true);
   begin
     perform pg_temp.as_member(n);
     select string_agg(c.test_name || ' ' || c.way || ': ' || c.holder_name || ' ' || coalesce(c.value::text, '-')
       || coalesce(' x' || c.reps, '') || coalesce(' r' || c.ratio, '') || ' ' || c.year, ' | '
       order by c.test_name, c.way) into r
     from public.club_records() c;
     perform set_config('request.jwt.claim.sub', coalesce(v, ''), false);
     return coalesce(r, '');
   end $$;
-- Saves one result as member n (a coach or admin) for the squad.
create or replace function pg_temp.save(n text, k text, athlete text, val numeric, reps int, ratio numeric, d date) returns void language plpgsql as
$$ declare v text := current_setting('request.jwt.claim.sub', true);
   begin
     perform pg_temp.as_member(n);
     perform public.save_fitness_results(pg_temp.test(k), '00000000-0000-0000-0000-0000000000a1', d,
       jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('athlete_id', pg_temp.m(athlete), 'value', val, 'reps', reps, 'ratio', ratio))));
     perform set_config('request.jwt.claim.sub', coalesce(v, ''), false);
   end $$;
create or replace function pg_temp.suggested(k text, label text) returns boolean language plpgsql as
$$ declare r boolean; v text := current_setting('request.jwt.claim.sub', true);
   begin
     perform pg_temp.as_member('01');
     select exists (select 1 from public.admin_milestone_suggestions() s where s.kind = k and s.title = label) into r;
     perform set_config('request.jwt.claim.sub', coalesce(v, ''), false);
     return r;
   end $$;

insert into public.club_settings (id) values (true) on conflict (id) do nothing;
insert into public.safeguarding_settings (id) values (true) on conflict (id) do nothing;

-- Sam (63) is an adult athlete in Sample Squad who turned 18 ten days ago.
-- Nico (51) runs Studio; Gale (52) is a guest.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000051', 'studio@example.test', now()),
  ('00000000-0000-0000-0000-000000000052', 'guest@example.test', now()),
  ('00000000-0000-0000-0000-000000000063', 'sam@example.test', now());
update public.profiles set status = 'approved', full_name = 'Nico Studio', role = 'studio' where id = pg_temp.m('51');
update public.profiles set status = 'approved', full_name = 'Gale Guest', role = 'guest' where id = pg_temp.m('52');
update public.profiles set status = 'approved', full_name = 'Sam van Ortiz', role = 'athlete',
  date_of_birth = public.club_today() - interval '18 years' + interval '-10 days' where id = pg_temp.m('63');
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000a1', pg_temp.m('63'), 'athlete');

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members can''t read the records table', has_table_privilege('authenticated', 'public.fitness_club_records', 'select'), false);
select pg_temp.ok('members can''t write it', has_table_privilege('authenticated', 'public.fitness_club_records', 'insert'), false);
select pg_temp.ok('anon can''t read records', has_function_privilege('anon', 'public.club_records()', 'execute'), false);
select pg_temp.ok('members read records', has_function_privilege('authenticated', 'public.club_records()', 'execute'), true);
select pg_temp.ok('members can''t call fitness_consider_record', has_function_privilege('authenticated', 'public.fitness_consider_record(uuid)', 'execute'), false);
select pg_temp.ok('members can''t call fitness_recount_records', has_function_privilege('authenticated', 'public.fitness_recount_records(uuid, text)', 'execute'), false);
select pg_temp.ok('members can''t call may_see_club_records', has_function_privilege('authenticated', 'public.may_see_club_records()', 'execute'), false);
select pg_temp.ok('the records refuse an AI assistant', exists (select 1 from pg_policies where tablename = 'fitness_club_records' and policyname = 'no AI assistant sign-ins' and permissive = 'RESTRICTIVE'), true);

-- ---------------------------------------------------------------------------
-- Off until an admin turns both on
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.ok('records are off by default', public.club_records_on(), false);
update public.club_settings set features = coalesce(features, '{}'::jsonb) || '{"clubRecords": true}' where id;
select pg_temp.ok('off while tests are off', public.club_records_on(), false);
update public.club_settings set features = features || '{"fitnessTests": true, "milestones": true}' where id;
select pg_temp.ok('on with tests', public.club_records_on(), true);

-- ---------------------------------------------------------------------------
-- What makes a record
-- ---------------------------------------------------------------------------
select pg_temp.save('11', 'bronco', '32', 290, null, null, public.club_today() - 20);
select pg_temp.eq('Kai''s Bronco is the record, initial and surname', pg_temp.records('11'), 'Bronco best: K. Senior 290.0 ' || extract(year from public.club_today() - 20));
select pg_temp.save('11', 'bronco', '32', 295, null, null, public.club_today() - 15);
select pg_temp.ok('a slower time doesn''t beat it', pg_temp.records('11') like '%Bronco best: K. Senior 290.0%', true);
select pg_temp.save('11', 'bronco', '63', 290, null, null, public.club_today() - 5);
select pg_temp.ok('a tie doesn''t beat it', pg_temp.records('11') like '%Bronco best: K. Senior 290.0%', true);
select pg_temp.save('11', 'bronco', '63', 280, null, null, public.club_today() - 4);
select pg_temp.ok('a faster time does: Sam''s, by initial and surname', pg_temp.records('11') like '%Bronco best: S. Ortiz 280.0%', true);

-- Under 18s never: not Jordan, and not Sam before his 18th birthday.
select pg_temp.save('11', 'bronco', '31', 250, null, null, public.club_today() - 3);
select pg_temp.ok('Jordan (14) is faster, but never a record', pg_temp.records('11') like '%Bronco best: S. Ortiz 280.0%', true);
select pg_temp.save('11', 'yoyo_ir1', '63', 21.2, null, null, public.club_today() - 12);
select pg_temp.ok('Sam''s yo-yo from when he was 17 isn''t a record', pg_temp.records('11') like '%Yo-yo%', false);
select pg_temp.save('11', 'yoyo_ir1', '63', 20.1, null, null, public.club_today() - 2);
select pg_temp.ok('his yo-yo since he turned 18 is', pg_temp.records('11') like '%Yo-yo IR1 best: S. Ortiz 20.1%', true);

-- An athlete's own time never counts, even once a coach confirms it.
select pg_temp.as_member('32');
select public.add_my_fitness_result(pg_temp.test('run_1km'), public.club_today() - 1, 170) \g /dev/null
select pg_temp.as_member('11');
select public.confirm_fitness_result((select id from public.fitness_results where test_id = pg_temp.test('run_1km') and athlete_id = pg_temp.m('32'))) \g /dev/null
select pg_temp.ok('Kai''s own 1 km, confirmed, is no record', pg_temp.records('11') like '%1 km%', false);
select pg_temp.save('11', 'run_1km', '32', 190, null, null, public.club_today() - 1);
select pg_temp.ok('a 1 km a coach recorded is', pg_temp.records('11') like '%1 km best: K. Senior 190.0%', true);

-- Lifts: heaviest, and for body weight. Body weight never shown.
select pg_temp.save('11', 'back_squat', '32', 150, 3, 1.67, public.club_today() - 10);
select pg_temp.save('11', 'back_squat', '63', 140, 5, 2.0, public.club_today() - 9);
select pg_temp.ok('heaviest: Kai''s 150 kg', pg_temp.records('11') like '%Back squat best: K. Senior 150.0 x3 %', true);
select pg_temp.ok('for body weight: Sam''s 2.00, with no weight shown', pg_temp.records('11') like '%Back squat body_weight: S. Ortiz - x5 r2.00 %', true);
select pg_temp.save('11', 'back_squat', '63', 150, 5, null, public.club_today() - 8);
select pg_temp.ok('the same weight for more reps takes heaviest', pg_temp.records('11') like '%Back squat best: S. Ortiz 150.0 x5 %', true);
select pg_temp.ok('without a ratio, no body-weight record changes', pg_temp.records('11') like '%Back squat body_weight: S. Ortiz - x5 r2.00 %', true);
-- A squat saved before 14 December 2026 with a body weight counts by its ratio.
insert into public.fitness_results (test_id, athlete_id, team_id, done_on, value, reps, body_weight_kg, checked, recorded_by, recorded_by_name)
  values (pg_temp.test('back_squat'), pg_temp.m('63'), '00000000-0000-0000-0000-0000000000a1', public.club_today() - 7, 130, 1, 60, true, pg_temp.m('11'), 'Casey Coach');
select pg_temp.ok('an old body weight counts only as its ratio', pg_temp.records('11') like '%Back squat body_weight: S. Ortiz - x1 r2.17 %', true);
select pg_temp.ok('no body weight in what members get', exists (
  select 1 from information_schema.routines r
  join information_schema.parameters p on p.specific_name = r.specific_name
  where r.routine_name = 'club_records' and p.parameter_name ilike '%weight%'), false);
select pg_temp.ok('a reps test has no body-weight record', exists (select 1 from public.fitness_club_records c where c.way = 'body_weight' and c.test_id = pg_temp.test('bronco')), false);

-- ---------------------------------------------------------------------------
-- Who sees the records
-- ---------------------------------------------------------------------------
select pg_temp.ok('Kai (adult athlete) sees them', pg_temp.records('32') <> '', true);
select pg_temp.ok('Harper (committee) sees them', pg_temp.records('22') <> '', true);
select pg_temp.ok('Logan (parent) sees them', pg_temp.records('41') <> '', true);
select pg_temp.ok('Emery (manager) sees them', pg_temp.records('13') <> '', true);
select pg_temp.ok('an admin sees them', pg_temp.records('01') <> '', true);
select pg_temp.ok('Jordan (14) never sees them', pg_temp.records('31') = '', true);
select pg_temp.ok('Gale (a guest) doesn''t', pg_temp.records('52') = '', true);
select pg_temp.ok('Nico (Studio) doesn''t', pg_temp.records('51') = '', true);
update public.profiles set status = 'pending' where id = pg_temp.m('32');
select pg_temp.ok('an unapproved member doesn''t', pg_temp.records('32') = '', true);
update public.profiles set status = 'approved' where id = pg_temp.m('32');
select pg_temp.as_member('01');
select public.admin_set_fitness_test_in_use(pg_temp.test('bronco'), false) \g /dev/null
select pg_temp.ok('a test taken out hides its record', pg_temp.records('11') like '%Bronco%', false);
select public.admin_set_fitness_test_in_use(pg_temp.test('bronco'), true) \g /dev/null
select pg_temp.ok('back in, back again', pg_temp.records('11') like '%Bronco best: S. Ortiz%', true);

-- ---------------------------------------------------------------------------
-- Records on the milestones wall
-- ---------------------------------------------------------------------------
select pg_temp.ok('Sam''s Bronco record is suggested', pg_temp.suggested('record', 'Club record: Bronco, 4:40'), true);
select pg_temp.ok('and his squat for body weight', pg_temp.suggested('record', 'Club record: Back squat for body weight, 2.17 × body weight'), true);
select pg_temp.ok('his heaviest squat', pg_temp.suggested('record', 'Club record: Back squat, 150 kg × 5'), true);
select pg_temp.as_member('01');
select pg_temp.works('an admin approves Sam''s Bronco record', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000063', 'record', null, null, 'Bronco', 'Club record: Bronco, 4:40', public.club_today() - 4, true)$$);
select pg_temp.ok('no longer suggested', pg_temp.suggested('record', 'Club record: Bronco, 4:40'), false);
select pg_temp.fails('decided once for its test and day', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000063', 'record', null, null, 'bronco', 'Again', public.club_today() - 4, true)$$);
select pg_temp.fails('a record needs its test', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000063', 'record', null, null, null, 'Club record', public.club_today() - 4, true)$$);
select pg_temp.fails('a record has no number', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000063', 'record', 5, null, 'Bronco', 'Club record', public.club_today() - 4, true)$$);
select pg_temp.as_member('32');
select pg_temp.ok('the record is on the wall', exists (select 1 from public.milestone_wall() w where w.kind = 'record' and w.title = 'Club record: Bronco, 4:40'), true);
select pg_temp.as_member('01');
select public.admin_save_milestone('00000000-0000-0000-0000-000000000032', 'custom', null, null, null, 'Named in the state squad', public.club_today() - 1, true) \g /dev/null
select pg_temp.as_member('31');
select pg_temp.ok('Jordan (14) sees the wall, but never a record on it', exists (select 1 from public.milestone_wall() w where w.kind = 'record'), false);
select pg_temp.ok('and still sees the rest of the wall', exists (select 1 from public.milestone_wall()), true);
-- Beating his own record on another day is a new milestone.
select pg_temp.save('11', 'bronco', '63', 275, null, null, public.club_today() - 1);
select pg_temp.ok('his faster Bronco is suggested again', pg_temp.suggested('record', 'Club record: Bronco, 4:35'), true);
update public.profiles set milestones_off = true where id = pg_temp.m('63');
select pg_temp.ok('not while he''s left the wall', pg_temp.suggested('record', 'Club record: Bronco, 4:35'), false);
update public.profiles set milestones_off = false where id = pg_temp.m('63');

-- Adults' goals reached.
select pg_temp.as_member('11');
select public.save_fitness_goal(pg_temp.m('32'), pg_temp.test('back_squat'), 150, 3) \g /dev/null
select public.save_fitness_goal(pg_temp.m('31'), pg_temp.test('bronco'), 260, null) \g /dev/null
select pg_temp.ok('Kai''s squat goal, not met since it was set, isn''t suggested', pg_temp.suggested('goal', 'Reached their Back squat goal: 150 kg × 3'), false);
select pg_temp.save('11', 'back_squat', '32', 152.5, 3, null, public.club_today());
select pg_temp.ok('met today: suggested', pg_temp.suggested('goal', 'Reached their Back squat goal: 150 kg × 3'), true);
select pg_temp.save('11', 'bronco', '31', 255, null, null, public.club_today());
select pg_temp.ok('Jordan''s goal, met, is never on the wall', exists (
  select 1 from (select pg_temp.as_member('01')) s, public.admin_milestone_suggestions() x where x.profile_id = pg_temp.m('31')), false);
select pg_temp.ok('no record suggests Jordan either', exists (
  select 1 from (select pg_temp.as_member('01')) s, public.admin_milestone_suggestions() x where x.is_child), false);

-- Records off: no record suggestions, goals still.
update public.club_settings set features = features || '{"clubRecords": false}' where id;
select pg_temp.ok('records off: none suggested', exists (
  select 1 from (select pg_temp.as_member('01')) s, public.admin_milestone_suggestions() x where x.kind = 'record'), false);
select pg_temp.ok('records off: nobody sees them', pg_temp.records('11') = '', true);
select pg_temp.ok('records off: goals still suggested', pg_temp.suggested('goal', 'Reached their Back squat goal: 150 kg × 3'), true);
update public.club_settings set features = features || '{"clubRecords": true}' where id;

-- ---------------------------------------------------------------------------
-- Kept like an honour board
-- ---------------------------------------------------------------------------
-- A coach removes a mistake: the record goes back to the best left.
select pg_temp.as_member('11');
select pg_temp.works('Casey removes Sam''s 275 Bronco as a mistake', $$select public.remove_fitness_result((select id from public.fitness_results where athlete_id = '00000000-0000-0000-0000-000000000063' and test_id = pg_temp.test('bronco') and value = 275))$$);
select pg_temp.ok('the record is his 280 again', pg_temp.records('11') like '%Bronco best: S. Ortiz 280.0%', true);
select pg_temp.works('Casey removes Kai''s 1 km a coach recorded', $$select public.remove_fitness_result((select id from public.fitness_results where athlete_id = '00000000-0000-0000-0000-000000000032' and test_id = pg_temp.test('run_1km') and recorded_by <> athlete_id))$$);
select pg_temp.ok('no 1 km result a coach saw is left: no 1 km record', pg_temp.records('11') like '%1 km%', false);
-- Keeping records removes a result: the record stays.
reset request.jwt.claim.sub;
delete from public.fitness_results where athlete_id = pg_temp.m('63') and test_id = pg_temp.test('yoyo_ir1') and value = 20.1;
select pg_temp.ok('the result gone, the yo-yo record stays', pg_temp.records('11') like '%Yo-yo IR1 best: S. Ortiz 20.1%', true);
-- The account goes: the record stays with the name.
delete from public.profiles where id = pg_temp.m('63');
select pg_temp.ok('Sam''s account gone, his records stay', pg_temp.records('11') like '%Bronco best: S. Ortiz 280.0%', true);
select pg_temp.ok('with no link to anyone', (select count(*) = 0 from public.fitness_club_records where athlete_id = pg_temp.m('63')), true);
-- A later result beats a kept record.
select pg_temp.save('11', 'bronco', '32', 270, null, null, public.club_today());
select pg_temp.ok('Kai''s 270 beats the kept record', pg_temp.records('11') like '%Bronco best: K. Senior 270.0%', true);
