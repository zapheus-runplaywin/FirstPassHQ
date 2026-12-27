-- Tests for 20261227500000_squad_cut.sql: a round keeps an athlete who leaves
-- the squad (SEL-28), an admin cuts a squad from who the head coach proposes
-- stays or by hand (SEL-29), and a round's selectors see an athlete's checked
-- test results from the days of the round (SEL-30, FIT-6). Run on a fresh
-- database with the migrations and seed-members.sql loaded.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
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
create or replace function pg_temp.round(n text) returns uuid language sql as
$$ select id from public.selection_rounds where name = n $$;
create or replace function pg_temp.squad() returns uuid language sql as
$$ select '00000000-0000-0000-0000-0000000000a1'::uuid $$;
create or replace function pg_temp.team() returns uuid language sql as
$$ select '00000000-0000-0000-0000-0000000000a2'::uuid $$;
create or replace function pg_temp.latest() returns uuid language sql as
$$ select id from public.team_proposals order by sent_at desc limit 1 $$;
create or replace function pg_temp.athletes(p_team uuid) returns text language sql as
$$ select coalesce(string_agg(right(m.profile_id::text, 2), ',' order by m.profile_id), 'nobody')
   from public.team_members m where m.team_id = p_team and m.team_role = 'athlete' $$;
create or replace function pg_temp.sheet(n text) returns text language sql as
$$ select coalesce(string_agg(right(a ->> 'id', 2) || case when (a ->> 'left')::boolean then ' left' else '' end, ',' order by a ->> 'id'), 'nobody')
   from jsonb_array_elements(public.selection_round_sheet(pg_temp.round(n)) -> 'athletes') a $$;
create or replace function pg_temp.todos(n text, prefix text) returns text language sql as
$$ select coalesce(string_agg(t.title || ' > ' || t.href, ','), 'none') from public.member_todos(pg_temp.id(n)) t where t.todo_key like prefix || '%' $$;
create or replace function pg_temp.stay(variadic p text[]) returns jsonb language sql as
$$ select jsonb_agg(jsonb_build_object('athlete_id', pg_temp.id(x), 'selection', 'touring')) from unnest(p) x $$;
create or replace function pg_temp.set_feature(k text, p_on boolean) returns void language sql as
$$ update public.club_settings set features = features || jsonb_build_object(k, p_on) where id $$;

-- 62 is the head coach's own child; 63 and 64 are adults in the squad.
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id(n), 'cut' || n || '@example.test', now() from unnest(array['62', '63', '64']) n;
update public.profiles set status = 'approved', role = 'athlete', verified_at = now(),
  full_name = case right(id::text, 2) when '62' then 'Remy Coach' when '63' then 'Ashley Adult' else 'Blake Adult' end,
  date_of_birth = public.club_today() - 365 * case right(id::text, 2) when '62' then 15 else 22 end
where id in (pg_temp.id('62'), pg_temp.id('63'), pg_temp.id('64'));
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('11'), pg_temp.id('62'));
insert into public.team_members (team_id, profile_id, team_role) select pg_temp.squad(), pg_temp.id(n), 'athlete' from unnest(array['62', '63', '64']) n;
-- Everyone has been in the squad for a month, except Blake, who joined today.
update public.team_members set created_at = now() - interval '30 days' where team_id = pg_temp.squad() and profile_id <> pg_temp.id('64');
select pg_temp.set_feature('selectionAssessments', true), pg_temp.set_feature('fitnessTests', true);

select pg_temp.as_member('01');
select pg_temp.works('an admin adds a set', $q$select public.admin_save_criteria_set(null, 'Cut set', '{"groups": [{"key": "technical", "name": "Technical ability",
  "scale": ["Below standard", "Meets standard", "Exceeds standard"], "items": [{"key": "passing", "name": "Passing"}]}], "recommendations": ["Final team", "Not selected this time"]}'::jsonb, true, null)$q$);
select pg_temp.works('and opens ' || n, format($q$select public.admin_open_selection_round('00000000-0000-0000-0000-0000000000a1', %L,
  public.club_today() + %s, public.club_today() + %s, (select id from public.assessment_criteria_sets where name = 'Cut set'), 1, %s)$q$, n, a, b, k))
from (values ('Round one', -20, -2, 1), ('Round two', -1, 20, 2), ('Round three', 21, 30, 3)) v(n, a, b, k);

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members can call ' || f, has_function_privilege('authenticated', 'public.' || f, 'execute'), true)
  || E'\n' || pg_temp.ok('signed-out visitors can''t call ' || f, has_function_privilege('anon', 'public.' || f, 'execute'), false)
from unnest(array['admin_cut_squad(uuid, uuid[], uuid)', 'athlete_round_tests(uuid, uuid)']) f;
select pg_temp.ok('members can''t call ' || f, has_function_privilege('authenticated', 'public.' || f, 'execute'), false)
from unnest(array['selection_round_people(uuid)', 'keep_in_selection_rounds()']) f;
select pg_temp.ok('members have no direct access to selection_round_leavers',
  has_table_privilege('authenticated', 'public.selection_round_leavers', 'select,insert,update,delete'), false);
select pg_temp.as_member(n) || pg_temp.fails(who || ' can''t cut the squad', $q$select public.admin_cut_squad(pg_temp.squad(), array[pg_temp.id('32')])$q$)
from (values ('11', 'the head coach'), ('13', 'the manager'), ('23', 'the committee'), ('31', 'an athlete'), ('41', 'a parent')) v(n, who);

-- ---------------------------------------------------------------------------
-- Video, beside the other places something is seen
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.works('the head coach writes about ' || n || ' from video', format($q$select public.save_assessment_observation(null, pg_temp.round('Round two'), pg_temp.id(%L),
  'video', public.club_today(), 'SECRET-seen', '[{"item_key": "passing", "rating": 2}]')$q$, n)) from unnest(array['31', '32']) n;
select pg_temp.fails('nowhere else is allowed', $q$select public.save_assessment_observation(null, pg_temp.round('Round two'), pg_temp.id('32'),
  'livestream', public.club_today(), 'Seen', '[]')$q$);
select pg_temp.eq('their summary counts it', public.my_assessment_summary(pg_temp.round('Round two'), pg_temp.id('32')) -> 'my_observations' ->> 'video', '1');
select pg_temp.as_member('01');
select pg_temp.ok('the admin''s audit report counts it', public.admin_selection_audit(pg_temp.round('Round two'))::text ~ '"video": 2', true);

-- ---------------------------------------------------------------------------
-- Test results in a round
-- ---------------------------------------------------------------------------
insert into public.fitness_results (test_id, athlete_id, done_on, value, reps, bw_ratio, checked, recorded_by_name)
select (select f.id from public.fitness_tests f where f.key = t), pg_temp.id(a), public.club_today() - d, v, r, b, c, 'SECRET-coach'
from (values ('run_1km', '31', 0, 3.1, null, null, true), ('run_1km', '31', 5, 3.3, null, null, true), ('run_1km', '31', 1, 3.2, null, null, false),
  ('back_squat', '31', 0, 40, 5, null, true), ('run_1km', '32', 0, 3.0, null, null, true), ('back_squat', '32', 0, 90, 5, 1.4, true), ('run_1km', '62', 0, 3.5, null, null, true)) x(t, a, d, v, r, b, c);
create or replace function pg_temp.tests(r text, n text) returns text language sql as
$$ select coalesce(string_agg((x ->> 'test_name') || ' ' || (x ->> 'value'), ', '), 'none') from jsonb_array_elements(public.athlete_round_tests(pg_temp.round(r), pg_temp.id(n))) x $$;
delete from public.record_access_log where subject_id = pg_temp.id('31');
select pg_temp.as_member('11');
select pg_temp.eq('a selector sees an under 18''s checked results from the round, and no lift', pg_temp.tests('Round two', '31'), '1 km 3.1');
select pg_temp.eq('the round before has its own', pg_temp.tests('Round one', '31'), '1 km 3.3');
select pg_temp.eq('an adult''s lift is there', pg_temp.tests('Round two', '32'), '1 km 3.0, Back squat 90.0');
select pg_temp.ok('never for body weight, or who recorded it', public.athlete_round_tests(pg_temp.round('Round two'), pg_temp.id('32'))::text ~ 'ratio|weight|SECRET', false);
select pg_temp.ok('looking is kept in an under 18''s record views',
  exists (select 1 from public.record_access_log where subject_id = pg_temp.id('31') and viewer_id = pg_temp.id('11') and kind = 'assessment'), true);
select pg_temp.fails('never their own child''s', $q$select public.athlete_round_tests(pg_temp.round('Round two'), pg_temp.id('62'))$q$);
select pg_temp.as_member(n) || pg_temp.fails(who || ' can''t see them here', $q$select public.athlete_round_tests(pg_temp.round('Round two'), pg_temp.id('31'))$q$)
from (values ('01', 'an admin who isn''t a selector'), ('13', 'the manager'), ('14', 'the physio'), ('23', 'the committee'), ('31', 'the athlete'), ('41', 'a parent')) v(n, who);
select pg_temp.as_member('11');
select pg_temp.set_feature('fitnessTests', false);
select pg_temp.eq('with tests off there are none', pg_temp.tests('Round two', '31'), 'none');
select pg_temp.set_feature('fitnessTests', true);

-- ---------------------------------------------------------------------------
-- The head coach proposes who stays
-- ---------------------------------------------------------------------------
select pg_temp.works('the head coach proposes who stays', $q$select public.propose_team(pg_temp.round('Round two'), pg_temp.squad(), pg_temp.stay('31', '63'))$q$);
select pg_temp.eq('nobody has left', pg_temp.athletes(pg_temp.squad()), '31,32,62,63,64');
select pg_temp.eq(who || ' is told nothing', pg_temp.todos(n, 'squad-proposal'), 'none')
from (values ('31', 'an athlete staying'), ('32', 'an athlete leaving'), ('41', 'a parent'), ('42', 'another selector')) v(n, who);
select pg_temp.eq('an admin has a to-do that opens it', pg_temp.todos('01', 'squad-proposal'), 'Check who stays in Sample Squad > /admin/cut/' || pg_temp.squad());
select pg_temp.eq('and not one to name a team', pg_temp.todos('01', 'team-proposal'), 'none');
select pg_temp.as_member('01');
select pg_temp.eq('the admin is told whose place is left to them', public.admin_team_proposal(pg_temp.squad()) -> 'left_to_you' -> 0 ->> 'name', 'Remy Coach');
select pg_temp.fails('it can''t be confirmed as a team', $q$select public.admin_confirm_team_proposal(pg_temp.latest(), '[]')$q$);

-- ---------------------------------------------------------------------------
-- The cut
-- ---------------------------------------------------------------------------
select pg_temp.fails('a team can''t be cut here', $q$select public.admin_cut_squad(pg_temp.team(), array[pg_temp.id('31')])$q$);
select pg_temp.fails('nobody chosen is refused', $q$select public.admin_cut_squad(pg_temp.squad(), '{}')$q$);
select pg_temp.fails('someone who isn''t its athlete stops it all', $q$select public.admin_cut_squad(pg_temp.squad(), array[pg_temp.id('32'), pg_temp.id('13')])$q$);
select pg_temp.eq('and nobody left', pg_temp.athletes(pg_temp.squad()), '31,32,62,63,64');
insert into public.team_members (team_id, profile_id, team_role, selection) values (pg_temp.team(), pg_temp.id('32'), 'athlete', 'touring');
insert into public.team_captains (team_id, profile_id, captain_role) values (pg_temp.team(), pg_temp.id('32'), 'captain');
select count(*) as people_before from public.profiles \gset
select count(*) as written_before from public.assessment_observations \gset
select pg_temp.works('the admin confirms the cut', $q$select public.admin_cut_squad(pg_temp.squad(), array[pg_temp.id('32'), pg_temp.id('64')], pg_temp.latest())$q$);
select pg_temp.eq('those not staying have left the squad', pg_temp.athletes(pg_temp.squad()), '31,62,63');
select pg_temp.eq('and its teams', pg_temp.athletes(pg_temp.team()), '31');
select pg_temp.eq('a captain who left isn''t one now', (select count(*)::text from public.team_captains where profile_id = pg_temp.id('32')), '0');
select pg_temp.ok('coaches and managers stay', exists (select 1 from public.team_members where team_id = pg_temp.squad() and profile_id = pg_temp.id('13')), true);
select pg_temp.eq('everyone is still a member of the club', (select count(*)::text from public.profiles), :'people_before');
select pg_temp.eq('and nothing written has gone', (select count(*)::text from public.assessment_observations), :'written_before');
select pg_temp.eq('who confirmed it is kept, unchanged', (select status || ', ' || answered_by_name || ', ' || changed from public.team_proposals where id = pg_temp.latest()), 'confirmed, Alex Admin, false');
select pg_temp.eq('the to-do goes', pg_temp.todos('01', 'squad-proposal'), 'none');
select pg_temp.fails('it can''t be confirmed twice', $q$select public.admin_cut_squad(pg_temp.squad(), array[pg_temp.id('63')], pg_temp.latest())$q$);
select pg_temp.fails('nor someone cut twice', $q$select public.admin_cut_squad(pg_temp.squad(), array[pg_temp.id('32')])$q$);

-- ---------------------------------------------------------------------------
-- The rounds keep them
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.eq('the round under way keeps those who left, marked', pg_temp.sheet('Round two'), '31,32 left,63,64 left');
select pg_temp.eq('so does the round before, without someone who joined after it', pg_temp.sheet('Round one'), '31,32 left,63');
select pg_temp.eq('a round not started has only who stayed', pg_temp.sheet('Round three'), '31,63');
select pg_temp.works('the head coach signs a summary for someone who left',
  $q$select public.save_assessment_summary(pg_temp.round('Round two'), pg_temp.id('32'), '[{"item_key": "passing", "rating": 2}]', 'Not selected this time', 'Passing', '', '', true)$q$);
select pg_temp.works('and shares feedback with them',
  $q$select public.share_with_athlete(pg_temp.round('Round two'), pg_temp.id('32'), 'Thank you for the season')$q$);
select pg_temp.fails('but can''t propose a place for them', $q$select public.propose_team(pg_temp.round('Round two'), pg_temp.team(), pg_temp.stay('32'))$q$);
select pg_temp.as_member('32');
select pg_temp.ok('the athlete who left reads it', public.my_selection_feedback()::text ~ 'Thank you for the season', true);
select pg_temp.as_member('01');
select pg_temp.ok('the audit report still names them', public.admin_selection_audit(pg_temp.round('Round two'))::text ~ 'Kai Senior', true);
select pg_temp.as_member('64');
select pg_temp.fails('someone cut can''t see the squad''s assessments', $q$select public.selection_round_sheet(pg_temp.round('Round two'))$q$);

-- Someone who comes back is an ordinary athlete again, once.
insert into public.team_members (team_id, profile_id, team_role) values (pg_temp.squad(), pg_temp.id('32'), 'athlete');
select pg_temp.as_member('11');
select pg_temp.eq('back in the squad, listed once and not as left', pg_temp.sheet('Round two'), '31,32,63,64 left');

-- By hand, with no proposal; and the head coach's child, left to the admin.
select pg_temp.as_member('01');
select pg_temp.works('an admin cuts by hand', $q$select public.admin_cut_squad(pg_temp.squad(), array[pg_temp.id('62')])$q$);
select pg_temp.eq('with no proposal touched', (select count(*)::text from public.team_proposals), '1');
select pg_temp.as_member('11');
select pg_temp.works('the head coach proposes again', $q$select public.propose_team(pg_temp.round('Round two'), pg_temp.squad(), pg_temp.stay('31'))$q$);
select pg_temp.as_member('01');
select pg_temp.works('the admin keeps someone the head coach left out', $q$select public.admin_cut_squad(pg_temp.squad(), array[pg_temp.id('32')], pg_temp.latest())$q$);
select pg_temp.ok('which is kept as a change', (select changed from public.team_proposals where id = pg_temp.latest()), true);
select pg_temp.fails('an admin never cuts themselves', $q$select public.admin_cut_squad(pg_temp.squad(), array[pg_temp.id('01')])$q$);

-- A deleted account leaves nothing behind.
delete from auth.users where id = pg_temp.id('64');
delete from public.profiles where id = pg_temp.id('64');
select pg_temp.eq('a deleted account is in no round', (select count(*)::text from public.selection_round_leavers where athlete_id = pg_temp.id('64')), '0');
