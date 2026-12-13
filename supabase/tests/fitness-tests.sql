-- Tests for 20261211720000_fitness_tests.sql,
-- 20261212110000_fitness_no_lifts_under_18.sql and
-- 20261214100000_fitness_lift_ratio.sql: tests, personal bests and
-- coach-set goals. Coaches of the athlete and admins record results and set
-- goals, never their own; an athlete adds their own 1 km or 2 km time, not
-- checked until a coach confirms it; only the athlete, a junior's verified
-- parents, their coaches and admins see anyone's results; under 18s have no
-- lifts at all; a lift's ratio for body weight is entered, never a body
-- weight, and no body weight is shown to anyone. Run on a fresh database with the migrations and
-- seed-members.sql loaded. Prints one line per check.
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
-- Whether member n gets a page for athlete a.
create or replace function pg_temp.sees(n text, a text) returns boolean language plpgsql as
$$ declare r boolean; v text := current_setting('request.jwt.claim.sub', true);
   begin
     perform pg_temp.as_member(n);
     select public.fitness_athlete_page(pg_temp.m(a)) is not null into r;
     perform set_config('request.jwt.claim.sub', coalesce(v, ''), false);
     return r;
   end $$;
-- The page member n gets for athlete a.
create or replace function pg_temp.page(n text, a text) returns jsonb language plpgsql as
$$ declare r jsonb; v text := current_setting('request.jwt.claim.sub', true);
   begin
     perform pg_temp.as_member(n);
     select public.fitness_athlete_page(pg_temp.m(a)) into r;
     perform set_config('request.jwt.claim.sub', coalesce(v, ''), false);
     return r;
   end $$;

insert into public.club_settings (id) values (true) on conflict (id) do nothing;
insert into public.safeguarding_settings (id) values (true) on conflict (id) do nothing;

-- Quinn (61, adult) plays in Other Squad, coached by nobody here. Gale (52)
-- is a guest.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000052', 'guest@example.test', now()),
  ('00000000-0000-0000-0000-000000000061', 'quinn@example.test', now());
update public.profiles set status = 'approved', full_name = 'Gale Guest', role = 'guest' where id = pg_temp.m('52');
update public.profiles set status = 'approved', full_name = 'Quinn Other', role = 'athlete',
  date_of_birth = public.club_today() - interval '30 years' where id = pg_temp.m('61');
insert into public.teams (id, name, kind, sort_order) values
  ('00000000-0000-0000-0000-0000000000b1', 'Other Squad', 'squad', 3);
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000b1', pg_temp.m('61'), 'athlete');

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members can''t read results', has_table_privilege('authenticated', 'public.fitness_results', 'select'), false);
select pg_temp.ok('members can''t write results', has_table_privilege('authenticated', 'public.fitness_results', 'insert'), false);
select pg_temp.ok('members can''t write goals', has_table_privilege('authenticated', 'public.fitness_goals', 'insert'), false);
select pg_temp.ok('members can''t change the test list', has_table_privilege('authenticated', 'public.fitness_tests', 'update'), false);
select pg_temp.ok('anon can''t open a page', has_function_privilege('anon', 'public.fitness_athlete_page(uuid)', 'execute'), false);
select pg_temp.ok('members open pages', has_function_privilege('authenticated', 'public.fitness_athlete_page(uuid)', 'execute'), true);
select pg_temp.ok('members can''t call may_see_fitness_of', has_function_privilege('authenticated', 'public.may_see_fitness_of(uuid)', 'execute'), false);
select pg_temp.ok('members can''t call fitness_may_coach', has_function_privilege('authenticated', 'public.fitness_may_coach(uuid)', 'execute'), false);
select pg_temp.ok('the results refuse an AI assistant', exists (select 1 from pg_policies where tablename = 'fitness_results' and policyname = 'no AI assistant sign-ins' and permissive = 'RESTRICTIVE'), true);
select pg_temp.ok('the goals refuse an AI assistant', exists (select 1 from pg_policies where tablename = 'fitness_goals' and policyname = 'no AI assistant sign-ins' and permissive = 'RESTRICTIVE'), true);
select pg_temp.eq('the set list', (select string_agg(name, ', ' order by sort_order) from public.fitness_tests),
  'Yo-yo IR1, Bronco, 1 km, 2 km, Back squat, Bench press, Trap bar deadlift, Chin-ups');
select pg_temp.eq('only 1 km and 2 km take an athlete''s own time', (select string_agg(name, ', ' order by sort_order) from public.fitness_tests where self_entry), '1 km, 2 km');

-- ---------------------------------------------------------------------------
-- Off until an admin turns it on
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.ok('tests are off by default', public.fitness_tests_on(), false);
select pg_temp.ok('off: no tests listed', (select count(*) = 0 from public.fitness_tests_in_use()), true);
select pg_temp.ok('off: no teams to record', (select count(*) = 0 from public.fitness_teams()), true);
select pg_temp.as_member('11');
select pg_temp.fails('off: a coach can''t record', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'bronco'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 290}]')$$);
select pg_temp.ok('off: no page', pg_temp.sees('32', '32'), false);
update public.club_settings set features = coalesce(features, '{}'::jsonb) || '{"fitnessTests": true}' where id;
select pg_temp.as_member('01');
select pg_temp.ok('on once an admin turns it on', public.fitness_tests_on(), true);
select pg_temp.ok('on: eight tests in use', (select count(*) = 8 from public.fitness_tests_in_use()), true);

-- ---------------------------------------------------------------------------
-- Admins choose the club's tests
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.fails('a coach can''t list every test', $$select * from public.admin_fitness_tests()$$);
select pg_temp.fails('a coach can''t add a test', $$select public.admin_add_fitness_test('Beep test', 'reps')$$);
select pg_temp.fails('a coach can''t take a test out', $$select public.admin_set_fitness_test_in_use((select id from public.fitness_tests where key = 'chin_ups'), false)$$);
select pg_temp.as_member('22');
select pg_temp.fails('the committee can''t add a test', $$select public.admin_add_fitness_test('Beep test', 'reps')$$);
select pg_temp.as_member('01');
select pg_temp.works('an admin adds a timed test', $$select public.admin_add_fitness_test('400 m', 'time')$$);
select pg_temp.fails('not twice', $$select public.admin_add_fitness_test(' 400 M ', 'time')$$);
select pg_temp.fails('a club''s own test is never a lift', $$select public.admin_add_fitness_test('Power clean', 'lift')$$);
select pg_temp.fails('or a yo-yo', $$select public.admin_add_fitness_test('Yo-yo IR2', 'yoyo')$$);
select pg_temp.fails('a name is needed', $$select public.admin_add_fitness_test('  ', 'reps')$$);
select pg_temp.ok('the club''s own takes no athlete''s time', (select not self_entry from public.fitness_tests where name = '400 m'), true);
select pg_temp.works('an admin takes chin-ups out', $$select public.admin_set_fitness_test_in_use((select id from public.fitness_tests where key = 'chin_ups'), false)$$);
select pg_temp.ok('out of the list', exists (select 1 from public.fitness_tests_in_use() where key = 'chin_ups'), false);
select pg_temp.ok('still in the admin''s list', exists (select 1 from public.admin_fitness_tests() where key = 'chin_ups' and not in_use), true);
select pg_temp.works('and puts it back', $$select public.admin_set_fitness_test_in_use((select id from public.fitness_tests where key = 'chin_ups'), true)$$);

-- ---------------------------------------------------------------------------
-- Coaches record results
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.eq('Casey records for the squad and team they coach', (select string_agg(name, ', ' order by name) from public.fitness_teams()), 'Sample Squad, Sample Team');
select pg_temp.ok('the squad has an under 18', (select has_minors from public.fitness_teams() where name = 'Sample Squad'), true);
select pg_temp.as_member('12');
select pg_temp.ok('Drew (lapsed check) records for none', (select count(*) = 0 from public.fitness_teams()), true);
select pg_temp.fails('Drew can''t open the sheet', $$select * from public.fitness_team_sheet('00000000-0000-0000-0000-0000000000a1', (select id from public.fitness_tests where key = 'bronco'))$$);
select pg_temp.as_member('13');
select pg_temp.ok('a manager records for none', (select count(*) = 0 from public.fitness_teams()), true);
select pg_temp.fails('a manager can''t record', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'bronco'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 290}]')$$);
select pg_temp.as_member('14');
select pg_temp.fails('a physio can''t record', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'bronco'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 290}]')$$);
select pg_temp.as_member('32');
select pg_temp.fails('an athlete can''t record for the squad', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'bronco'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000031", "value": 290}]')$$);
select pg_temp.as_member('01');
select pg_temp.eq('an admin records for every running squad and team', (select string_agg(name, ', ' order by name) from public.fitness_teams()), 'Other Squad, Sample Squad, Sample Team');

select pg_temp.as_member('11');
select pg_temp.eq('Casey''s sheet: the squad''s athletes', (select string_agg(athlete_name, ', ' order by athlete_name) from public.fitness_team_sheet('00000000-0000-0000-0000-0000000000a1', pg_temp.test('bronco'))), 'Jordan Junior, Kai Senior');
select pg_temp.ok('no parent''s consent for injuries: Jordan''s injury isn''t shown to Casey', (select injured from public.fitness_team_sheet('00000000-0000-0000-0000-0000000000a1', pg_temp.test('bronco')) where athlete_id = pg_temp.m('31')), false);
select pg_temp.as_member('01');
select pg_temp.ok('an admin sees Jordan injured, left out', (select injured from public.fitness_team_sheet('00000000-0000-0000-0000-0000000000a1', pg_temp.test('bronco')) where athlete_id = pg_temp.m('31')), true);
select pg_temp.ok('Kai isn''t injured', (select injured from public.fitness_team_sheet('00000000-0000-0000-0000-0000000000a1', pg_temp.test('bronco')) where athlete_id = pg_temp.m('32')), false);

select pg_temp.as_member('11');
select pg_temp.works('Casey records the squad''s Bronco', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'bronco'), '00000000-0000-0000-0000-0000000000a1', public.club_today() - 7, '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 298}, {"athlete_id": "00000000-0000-0000-0000-000000000031", "value": 312}]')$$);
select pg_temp.ok('two results, checked, by Casey', (select count(*) = 2 and bool_and(checked) and bool_and(recorded_by_name = 'Casey Coach') from public.fitness_results), true);
select pg_temp.eq('the sheet shows Kai''s last', (select last_value::text from public.fitness_team_sheet('00000000-0000-0000-0000-0000000000a1', pg_temp.test('bronco')) where athlete_id = pg_temp.m('32')), '298.0');
select pg_temp.fails('not for an athlete outside the squad', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'bronco'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000061", "value": 290}]')$$);
select pg_temp.fails('not for a coach in it', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'bronco'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000042", "value": 290}]')$$);
select pg_temp.fails('not for Other Squad, which Casey doesn''t coach', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'bronco'), '00000000-0000-0000-0000-0000000000b1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000061", "value": 290}]')$$);
select pg_temp.fails('not tomorrow', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'bronco'), '00000000-0000-0000-0000-0000000000a1', public.club_today() + 1, '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 290}]')$$);
select pg_temp.fails('all or nothing: one bad result saves none', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'bronco'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 290}, {"athlete_id": "00000000-0000-0000-0000-000000000061", "value": 290}]')$$);
select pg_temp.ok('still two results', (select count(*) = 2 from public.fitness_results), true);
select pg_temp.fails('a yo-yo shuttle is 1 to 8', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'yoyo_ir1'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 19.9}]')$$);
select pg_temp.fails('a yo-yo level is 5 to 23', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'yoyo_ir1'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 24.1}]')$$);
select pg_temp.works('a yo-yo of 19.2', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'yoyo_ir1'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 19.2}]')$$);
select pg_temp.fails('reps are whole', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'chin_ups'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 8.5}]')$$);
select pg_temp.fails('a lift needs reps', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'back_squat'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 120}]')$$);
select pg_temp.fails('only a lift has a lift for body weight', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'bronco'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 290, "ratio": 1.4}]')$$);
select pg_temp.fails('a body weight is refused', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'back_squat'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 130, "reps": 1, "body_weight_kg": 81.5}]')$$);
select pg_temp.fails('a lift for body weight is 0.1 to 5', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'back_squat'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 130, "reps": 1, "ratio": 7}]')$$);
select pg_temp.fails('a lift for body weight has two decimals at most', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'back_squat'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 130, "reps": 1, "ratio": 1.605}]')$$);
select pg_temp.works('an adult''s single-rep squat with a lift for body weight', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'back_squat'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000032", "value": 130, "reps": 1, "ratio": 1.6}]')$$);
select pg_temp.ok('no body weight is stored with it', (select body_weight_kg is null and bw_ratio = 1.6 from public.fitness_results where athlete_id = pg_temp.m('32') and value = 130), true);

-- Under 18s: no lifts at all (Matt, "Close lifts for under 18s").
select pg_temp.fails('no 1-rep max for an under 18', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'back_squat'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000031", "value": 60, "reps": 1}]')$$);
select pg_temp.fails('no lift of any reps for an under 18', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'back_squat'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000031", "value": 40, "reps": 5}]')$$);
select pg_temp.fails('no lift for body weight for an under 18', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'back_squat'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000031", "value": 40, "reps": 5, "ratio": 0.7}]')$$);
select pg_temp.ok('no lift is stored for Jordan', exists (select 1 from public.fitness_results r join public.fitness_tests t on t.id = r.test_id where r.athlete_id = pg_temp.m('31') and t.kind = 'lift'), false);
select pg_temp.eq('the squat sheet leaves Jordan out', (select string_agg(athlete_name, ', ' order by athlete_name) from public.fitness_team_sheet('00000000-0000-0000-0000-0000000000a1', pg_temp.test('back_squat'))), 'Kai Senior');
select pg_temp.ok('the bronco sheet still has Jordan', exists (select 1 from public.fitness_team_sheet('00000000-0000-0000-0000-0000000000a1', pg_temp.test('bronco')) where athlete_id = pg_temp.m('31')), true);
-- Chin-ups are body weight reps, not a lift: open to under 18s.
select pg_temp.works('an under 18''s chin-ups', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'chin_ups'), '00000000-0000-0000-0000-0000000000a1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000031", "value": 6}]')$$);

-- Nobody records their own.
update public.club_settings set admins_can_be_athletes = true where id;
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000b1', pg_temp.m('02'), 'athlete');
select pg_temp.as_member('02');
select pg_temp.fails('an admin who plays can''t record their own', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'bronco'), '00000000-0000-0000-0000-0000000000b1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000002", "value": 250}]')$$);
select pg_temp.ok('and isn''t on their own sheet', exists (select 1 from public.fitness_team_sheet('00000000-0000-0000-0000-0000000000b1', pg_temp.test('bronco')) where athlete_id = pg_temp.m('02')), false);
select pg_temp.fails('or set their own goal', $$select public.save_fitness_goal('00000000-0000-0000-0000-000000000002', (select id from public.fitness_tests where key = 'bronco'), 240, null)$$);
delete from public.team_members where profile_id = pg_temp.m('02');
select pg_temp.as_member('01');
select pg_temp.works('an admin records Quinn''s Bronco', $$select public.save_fitness_results((select id from public.fitness_tests where key = 'bronco'), '00000000-0000-0000-0000-0000000000b1', public.club_today(), '[{"athlete_id": "00000000-0000-0000-0000-000000000061", "value": 276}]')$$);

-- ---------------------------------------------------------------------------
-- An athlete's own 1 km and 2 km times
-- ---------------------------------------------------------------------------
select pg_temp.as_member('32');
select pg_temp.works('Kai adds a 2 km time', $$select public.add_my_fitness_result((select id from public.fitness_tests where key = 'run_2km'), public.club_today(), 455)$$);
select pg_temp.ok('not checked', (select not checked from public.fitness_results where athlete_id = pg_temp.m('32') and test_id = pg_temp.test('run_2km')), true);
select pg_temp.fails('not a Bronco', $$select public.add_my_fitness_result((select id from public.fitness_tests where key = 'bronco'), public.club_today(), 250)$$);
select pg_temp.fails('not a squat', $$select public.add_my_fitness_result((select id from public.fitness_tests where key = 'back_squat'), public.club_today(), 200)$$);
select pg_temp.as_member('11');
select pg_temp.fails('a coach (not an athlete) can''t add their own', $$select public.add_my_fitness_result((select id from public.fitness_tests where key = 'run_2km'), public.club_today(), 455)$$);
select pg_temp.as_member('31');
select pg_temp.works('Jordan (14) adds a 1 km time', $$select public.add_my_fitness_result((select id from public.fitness_tests where key = 'run_1km'), public.club_today(), 230)$$);
select pg_temp.works('and takes it back while it isn''t checked', $$select public.remove_fitness_result((select id from public.fitness_results where athlete_id = '00000000-0000-0000-0000-000000000031' and test_id = (select id from public.fitness_tests where key = 'run_1km')))$$);
select pg_temp.fails('but not a coach''s result', $$select public.remove_fitness_result((select id from public.fitness_results where athlete_id = '00000000-0000-0000-0000-000000000031' and test_id = (select id from public.fitness_tests where key = 'bronco')))$$);
select pg_temp.as_member('61');
select pg_temp.fails('Quinn can''t confirm Kai''s time', $$select public.confirm_fitness_result((select id from public.fitness_results where athlete_id = '00000000-0000-0000-0000-000000000032' and not checked))$$);
select pg_temp.as_member('32');
select pg_temp.fails('Kai can''t confirm their own', $$select public.confirm_fitness_result((select id from public.fitness_results where athlete_id = '00000000-0000-0000-0000-000000000032' and not checked))$$);
select pg_temp.as_member('13');
select pg_temp.fails('a manager can''t confirm it', $$select public.confirm_fitness_result((select id from public.fitness_results where athlete_id = '00000000-0000-0000-0000-000000000032' and not checked))$$);
select pg_temp.as_member('11');
select pg_temp.works('Casey confirms it', $$select public.confirm_fitness_result((select id from public.fitness_results where athlete_id = '00000000-0000-0000-0000-000000000032' and not checked))$$);
select pg_temp.ok('checked by Casey', (select checked and checked_by = pg_temp.m('11') from public.fitness_results where athlete_id = pg_temp.m('32') and test_id = pg_temp.test('run_2km')), true);
select pg_temp.as_member('32');
select pg_temp.fails('once checked, Kai can''t take it back', $$select public.remove_fitness_result((select id from public.fitness_results where athlete_id = '00000000-0000-0000-0000-000000000032' and test_id = (select id from public.fitness_tests where key = 'run_2km')))$$);

-- ---------------------------------------------------------------------------
-- Coaches set goals
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.works('Casey sets Kai a Bronco goal', $$select public.save_fitness_goal('00000000-0000-0000-0000-000000000032', (select id from public.fitness_tests where key = 'bronco'), 290, null)$$);
select pg_temp.works('and changes it', $$select public.save_fitness_goal('00000000-0000-0000-0000-000000000032', (select id from public.fitness_tests where key = 'bronco'), 285, null)$$);
select pg_temp.ok('one goal, the new one', (select count(*) = 1 and min(target) = 285 from public.fitness_goals where athlete_id = pg_temp.m('32')), true);
select pg_temp.eq('for this season', (select season::text from public.fitness_goals where athlete_id = pg_temp.m('32')), (select max(season)::text from public.teams where not archived));
select pg_temp.fails('no lift goal for an under 18, of any reps', $$select public.save_fitness_goal('00000000-0000-0000-0000-000000000031', (select id from public.fitness_tests where key = 'back_squat'), 45, 5)$$);
select pg_temp.fails('never a 1-rep goal for an under 18', $$select public.save_fitness_goal('00000000-0000-0000-0000-000000000031', (select id from public.fitness_tests where key = 'back_squat'), 70, 1)$$);
select pg_temp.works('Casey sets Jordan a chin-ups goal of 8', $$select public.save_fitness_goal('00000000-0000-0000-0000-000000000031', (select id from public.fitness_tests where key = 'chin_ups'), 8, null)$$);
select pg_temp.fails('Casey can''t set Quinn''s (not their athlete)', $$select public.save_fitness_goal('00000000-0000-0000-0000-000000000061', (select id from public.fitness_tests where key = 'bronco'), 270, null)$$);
select pg_temp.as_member('12');
select pg_temp.fails('Drew (lapsed) can''t set a goal', $$select public.save_fitness_goal('00000000-0000-0000-0000-000000000032', (select id from public.fitness_tests where key = 'bronco'), 280, null)$$);
select pg_temp.as_member('41');
select pg_temp.fails('a parent can''t set a goal', $$select public.save_fitness_goal('00000000-0000-0000-0000-000000000031', (select id from public.fitness_tests where key = 'bronco'), 300, null)$$);
select pg_temp.as_member('32');
select pg_temp.fails('Kai can''t set their own', $$select public.save_fitness_goal('00000000-0000-0000-0000-000000000032', (select id from public.fitness_tests where key = 'bronco'), 200, null)$$);
select pg_temp.as_member('22');
select pg_temp.fails('the committee can''t set one', $$select public.save_fitness_goal('00000000-0000-0000-0000-000000000032', (select id from public.fitness_tests where key = 'bronco'), 280, null)$$);
select pg_temp.as_member('01');
select pg_temp.works('an admin sets Quinn''s', $$select public.save_fitness_goal('00000000-0000-0000-0000-000000000061', (select id from public.fitness_tests where key = 'bronco'), 270, null)$$);

-- ---------------------------------------------------------------------------
-- Who sees an athlete's page
-- ---------------------------------------------------------------------------
select pg_temp.ok('Kai sees their own', pg_temp.sees('32', '32'), true);
select pg_temp.ok('Jordan sees their own', pg_temp.sees('31', '31'), true);
select pg_temp.ok('Casey (their coach) sees Kai''s', pg_temp.sees('11', '32'), true);
select pg_temp.ok('an admin sees Kai''s', pg_temp.sees('01', '32'), true);
select pg_temp.ok('Logan (verified parent) sees Jordan''s', pg_temp.sees('41', '31'), true);
select pg_temp.ok('Kai doesn''t see Jordan''s (teammate)', pg_temp.sees('32', '31'), false);
select pg_temp.ok('Jordan doesn''t see Kai''s (teammate)', pg_temp.sees('31', '32'), false);
select pg_temp.ok('Quinn doesn''t see Kai''s', pg_temp.sees('61', '32'), false);
select pg_temp.ok('Drew (lapsed coach) doesn''t', pg_temp.sees('12', '32'), false);
select pg_temp.ok('a manager doesn''t', pg_temp.sees('13', '32'), false);
select pg_temp.ok('a physio doesn''t', pg_temp.sees('14', '31'), false);
select pg_temp.ok('the committee doesn''t', pg_temp.sees('22', '32'), false);
select pg_temp.ok('a guest doesn''t', pg_temp.sees('52', '32'), false);
select pg_temp.ok('Casey doesn''t see Quinn''s (not their athlete)', pg_temp.sees('11', '61'), false);
select pg_temp.ok('Logan doesn''t see Kai''s', pg_temp.sees('41', '32'), false);
update public.profiles set verified_at = null where id = pg_temp.m('41');
select pg_temp.ok('Logan unverified: doesn''t see Jordan''s', pg_temp.sees('41', '31'), false);
update public.profiles set verified_at = now() where id = pg_temp.m('41');

-- What a page holds.
select pg_temp.eq('Kai''s page: four results', jsonb_array_length(pg_temp.page('32', '32') -> 'results')::text, '4');
select pg_temp.eq('Kai''s page: one goal', jsonb_array_length(pg_temp.page('32', '32') -> 'goals')::text, '1');
select pg_temp.ok('Kai''s page: not a coach of themselves', (pg_temp.page('32', '32') ->> 'can_coach')::boolean, false);
select pg_temp.ok('Casey''s look: can coach', (pg_temp.page('11', '32') ->> 'can_coach')::boolean, true);
select pg_temp.eq('Kai sees their lift for body weight', (select r ->> 'ratio' from jsonb_array_elements(pg_temp.page('32', '32') -> 'results') r where r ->> 'ratio' is not null), '1.60');
select pg_temp.eq('Casey sees it', (select r ->> 'ratio' from jsonb_array_elements(pg_temp.page('11', '32') -> 'results') r where r ->> 'ratio' is not null), '1.60');
select pg_temp.eq('an admin sees it too, like the result', (select r ->> 'ratio' from jsonb_array_elements(pg_temp.page('01', '32') -> 'results') r where r ->> 'ratio' is not null), '1.60');
-- A body weight saved before 14 December 2026 is never shown, only its ratio.
insert into public.fitness_results (test_id, athlete_id, done_on, value, reps, body_weight_kg, checked, recorded_by_name)
  values (pg_temp.test('bench_press'), pg_temp.m('32'), public.club_today() - 30, 90, 3, 75, true, 'Casey Coach');
select pg_temp.eq('an old body weight shows only as its ratio', (select r ->> 'ratio' from jsonb_array_elements(pg_temp.page('32', '32') -> 'results') r where r ->> 'test_id' = pg_temp.test('bench_press')::text), '1.20');
select pg_temp.ok('no page holds a body weight', exists (select 1 from jsonb_array_elements(pg_temp.page('32', '32') -> 'results') r where r ? 'body_weight_kg'), false);
delete from public.fitness_results where test_id = pg_temp.test('bench_press') and athlete_id = pg_temp.m('32');
select pg_temp.ok('Jordan''s page says under 18', (pg_temp.page('41', '31') ->> 'minor')::boolean, true);
select pg_temp.ok('Logan can''t coach', (pg_temp.page('41', '31') ->> 'can_coach')::boolean, false);
-- A lift saved for an under 18 before lifts closed stays stored but isn't shown.
insert into public.fitness_results (test_id, athlete_id, done_on, value, reps, checked, recorded_by_name)
values (pg_temp.test('bench_press'), pg_temp.m('31'), public.club_today() - 2, 30, 5, true, 'Casey Coach');
insert into public.fitness_goals (test_id, athlete_id, season, target, target_reps, set_by_name)
values (pg_temp.test('bench_press'), pg_temp.m('31'), (select max(season) from public.teams where not archived), 35, 5, 'Casey Coach');
select pg_temp.ok('an old lift isn''t on Jordan''s page', exists (select 1 from jsonb_array_elements(pg_temp.page('41', '31') -> 'results') r where r ->> 'test_id' = pg_temp.test('bench_press')::text), false);
select pg_temp.ok('nor an old lift goal', exists (select 1 from jsonb_array_elements(pg_temp.page('41', '31') -> 'goals') g where g ->> 'test_id' = pg_temp.test('bench_press')::text), false);
select pg_temp.ok('Jordan''s chin-ups still show', exists (select 1 from jsonb_array_elements(pg_temp.page('41', '31') -> 'results') r where r ->> 'test_id' = pg_temp.test('chin_ups')::text), true);

-- Record views: a coach's look at a child's page is logged; a parent's isn't.
delete from public.record_access_log;
select pg_temp.ok('Casey opens Jordan''s page', pg_temp.sees('11', '31'), true);
select pg_temp.ok('logged in Jordan''s record views', exists (select 1 from public.record_access_log where subject_id = pg_temp.m('31') and viewer_id = pg_temp.m('11') and kind = 'tests'), true);
select pg_temp.ok('Logan opens it', pg_temp.sees('41', '31'), true);
select pg_temp.ok('a parent''s look isn''t logged', exists (select 1 from public.record_access_log where viewer_id = pg_temp.m('41')), false);
select pg_temp.ok('Casey opens Kai''s (adult)', pg_temp.sees('11', '32'), true);
select pg_temp.ok('an adult''s isn''t logged', exists (select 1 from public.record_access_log where subject_id = pg_temp.m('32')), false);

-- Removing.
select pg_temp.as_member('61');
select pg_temp.fails('Quinn can''t remove Kai''s result', $$select public.remove_fitness_result((select id from public.fitness_results where athlete_id = '00000000-0000-0000-0000-000000000032' limit 1))$$);
select pg_temp.fails('or Kai''s goal', $$select public.remove_fitness_goal((select id from public.fitness_goals where athlete_id = '00000000-0000-0000-0000-000000000032'))$$);
select pg_temp.as_member('11');
select pg_temp.works('Casey removes Kai''s yo-yo', $$select public.remove_fitness_result((select id from public.fitness_results where athlete_id = '00000000-0000-0000-0000-000000000032' and test_id = (select id from public.fitness_tests where key = 'yoyo_ir1')))$$);
select pg_temp.works('and Jordan''s chin-ups goal', $$select public.remove_fitness_goal((select id from public.fitness_goals where athlete_id = '00000000-0000-0000-0000-000000000031' and test_id = (select id from public.fitness_tests where key = 'chin_ups')))$$);

-- Off again: everything hidden, nothing lost.
update public.club_settings set features = features || '{"fitnessTests": false}' where id;
select pg_temp.ok('off: Kai''s page is gone', pg_temp.sees('32', '32'), false);
select pg_temp.ok('off: nothing lost', (select count(*) > 0 from public.fitness_results), true);
update public.club_settings set features = features || '{"fitnessTests": true}' where id;

-- ---------------------------------------------------------------------------
-- Keeping records
-- ---------------------------------------------------------------------------
reset request.jwt.claim.sub;
update public.fitness_results set done_on = public.club_today() - 400 where athlete_id = pg_temp.m('61');
update public.fitness_goals set set_at = now() - interval '400 days' where athlete_id = pg_temp.m('61');
select pg_temp.ok('off: the clean-up keeps everything', (public.purge_expired_records() ->> 'enabled')::boolean, false);
update public.club_settings set retention_enabled = true, retention_goals_months = 12 where id;
select pg_temp.eq('on: Quinn''s year-old result goes', public.purge_expired_records() ->> 'fitness_results', '1');
select pg_temp.ok('and their goal', exists (select 1 from public.fitness_goals where athlete_id = pg_temp.m('61')), false);
select pg_temp.ok('Kai''s recent results stay', exists (select 1 from public.fitness_results where athlete_id = pg_temp.m('32')), true);

-- An account that goes takes its results and goals with it.
delete from public.profiles where id = pg_temp.m('32');
select pg_temp.ok('Kai''s results went with the account', exists (select 1 from public.fitness_results where athlete_id = pg_temp.m('32')), false);

-- ---------------------------------------------------------------------------
-- Where the Tests screen starts
-- ---------------------------------------------------------------------------
create or replace function pg_temp.home(n text) returns jsonb language plpgsql as
$$ declare r jsonb; v text := current_setting('request.jwt.claim.sub', true);
   begin
     perform pg_temp.as_member(n);
     select public.fitness_home() into r;
     perform set_config('request.jwt.claim.sub', coalesce(v, ''), false);
     return r;
   end $$;
select pg_temp.eq('Jordan opens their own', (select string_agg(p ->> 'relation', ',') from jsonb_array_elements(pg_temp.home('31') -> 'people') p), 'self');
select pg_temp.ok('Jordan records for no team', jsonb_array_length(pg_temp.home('31') -> 'teams') = 0, true);
select pg_temp.eq('Logan opens Jordan''s', (select string_agg(p ->> 'athlete_name', ',') from jsonb_array_elements(pg_temp.home('41') -> 'people') p), 'Jordan Junior');
select pg_temp.eq('Morgan (coach and parent): Jordan''s, and the squad', (select string_agg(p ->> 'relation', ',') from jsonb_array_elements(pg_temp.home('42') -> 'people') p) || ' / ' || jsonb_array_length(pg_temp.home('42') -> 'teams'), 'child / 1');
select pg_temp.ok('a coach doesn''t set up tests', (pg_temp.home('11') ->> 'can_set_up')::boolean, false);
select pg_temp.ok('an admin does', (pg_temp.home('01') ->> 'can_set_up')::boolean, true);
update public.profiles set verified_at = null where id = pg_temp.m('41');
select pg_temp.ok('Logan unverified: nobody to open', jsonb_array_length(pg_temp.home('41') -> 'people') = 0, true);
update public.profiles set verified_at = now() where id = pg_temp.m('41');
update public.club_settings set features = features || '{"fitnessTests": false}' where id;
select pg_temp.ok('off: no home', pg_temp.home('31') is null, true);
