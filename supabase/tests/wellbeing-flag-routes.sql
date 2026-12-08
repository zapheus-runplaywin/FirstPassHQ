-- Tests for 20261201500000_wellbeing_flag_routes.sql: admins choose where
-- wellbeing flags go: adults to the athlete's physios, the Child Safety
-- Officer, or both; under 18s always to the Child Safety Officer, and with
-- "Include under 18s" ticked to the adults' physios as well. Flags meant for
-- physios go to the Child Safety Officer when no physio who can act looks
-- after the athlete.
-- Run on a fresh database with the migrations and seed-members.sql loaded.
-- Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.is(label text, actual bigint, expected bigint) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails_with(label text, statement text, words text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then
     return case when position(words in sqlerrm) > 0 then 'PASS ' else 'FAIL ' end || label || ' (' || sqlerrm || ')'; end $$;
-- Whether member m sees athlete a's flags.
create or replace function pg_temp.sees(m text, a text) returns boolean language plpgsql as
$$ declare v boolean; begin
     perform pg_temp.as_member(m);
     select exists (select 1 from public.wellbeing_flags() where athlete_id = pg_temp.id(a)) into v;
     return v;
   exception when others then return false; end $$;
create or replace function pg_temp.alerts(m text) returns int language sql as
$$ select pg_temp.as_member(m); select public.wellbeing_flag_alerts() $$;
create or replace function pg_temp.check_in(n text, back int, low int) returns void language sql as
$$ insert into public.check_ins (athlete_id, day, sleep, soreness, stress, mood, note)
   values (pg_temp.id(n), public.club_today() - back, 4, low, 4, 5, 'Private note')
   on conflict (athlete_id, day) do update set soreness = excluded.soreness $$;
create or replace function pg_temp.routes(a text, u boolean) returns void language sql as
$$ update public.club_settings set wellbeing_flags_adults = a,
     wellbeing_flags_adult_roles = case a when 'cso' then array['cso'] when 'cso_and_physios' then array['physios', 'cso'] else array['physios'] end,
     wellbeing_flags_include_under_18 = u where id $$;
-- The old three choices and the tick, as wellbeing_flag_routes() still gives them.
create or replace function pg_temp.old_routes() returns jsonb language sql as
$$ select jsonb_build_object('adults', r -> 'adults', 'include_under_18', r -> 'include_under_18') from (select public.wellbeing_flag_routes() r) x $$;

insert into public.club_settings (id) values (true) on conflict (id) do nothing;
insert into public.safeguarding_settings (id) values (true) on conflict (id) do nothing;
-- Casey Coach (11) is the Child Safety Officer. Finley Physio (14) is in the
-- Sample Squad with Jordan (31, under 18) and Kai (32, adult).
delete from public.safeguarding_post_holders where post = 'child_safety_officer';
insert into public.safeguarding_post_holders (post, profile_id) values ('child_safety_officer', pg_temp.id('11'));

-- More people: 61 an adult athlete in no squad or team, 65 an adult athlete
-- only in the Sample Team (no physio there), 64 a physio in no squad or team.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000061', 'athlete.unselected@example.test', now()),
  ('00000000-0000-0000-0000-000000000064', 'physio.two@example.test', now()),
  ('00000000-0000-0000-0000-000000000065', 'athlete.team@example.test', now());
update public.profiles p set status = 'approved', full_name = v.name, role = v.role::public.app_role,
  date_of_birth = public.club_today() - interval '22 years', verified_at = now(),
  wwcc_number = 'WWC' || right(v.id, 4), wwcc_expires_on = public.club_today() + 400
from (values
  ('00000000-0000-0000-0000-000000000061', 'Nico Unselected', 'athlete'),
  ('00000000-0000-0000-0000-000000000064', 'Quinn Physio', 'physio'),
  ('00000000-0000-0000-0000-000000000065', 'Remy Teamonly', 'athlete')
) as v(id, name, role)
where p.id = v.id::uuid;
insert into public.team_members (team_id, profile_id, team_role, selection) values
  ('00000000-0000-0000-0000-0000000000a2', pg_temp.id('65'), 'athlete', 'touring');

-- Jordan's parent consents to check-ins. Jordan (31) is flagged today in the
-- seed; everyone below is flagged on 3 of the last 7 days.
select pg_temp.as_member('41');
select public.set_child_consent(pg_temp.id('31'), true, false);
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.check_in('31', 1, 2);
select pg_temp.check_in('31', 2, 1);
select pg_temp.check_in('32', 1, 2);
select pg_temp.check_in('32', 2, 2);
select pg_temp.check_in('32', 3, 1);
select pg_temp.check_in('61', 1, 2);
select pg_temp.check_in('61', 2, 2);
select pg_temp.check_in('61', 3, 2);
select pg_temp.check_in('65', 1, 1);
select pg_temp.check_in('65', 2, 1);
select pg_temp.check_in('65', 3, 1);
select set_config('request.jwt.claim.sub', '', false);

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members can read where flags go', has_function_privilege('authenticated', 'public.wellbeing_flag_routes()', 'execute'), true);
select pg_temp.ok('anon cannot read where flags go', has_function_privilege('anon', 'public.wellbeing_flag_routes()', 'execute'), false);
select pg_temp.ok('members can call the setter (it checks for an admin)', has_function_privilege('authenticated', 'public.admin_set_wellbeing_flag_routes(text, boolean)', 'execute'), true);
select pg_temp.ok('anon cannot call the setter', has_function_privilege('anon', 'public.admin_set_wellbeing_flag_routes(text, boolean)', 'execute'), false);
select pg_temp.ok('helper is closed: athlete_has_physio', has_function_privilege('authenticated', 'public.athlete_has_physio(uuid)', 'execute'), false);
select pg_temp.ok('helper is closed: gets_wellbeing_flags_of', has_function_privilege('authenticated', 'public.gets_wellbeing_flags_of(uuid)', 'execute'), false);
select pg_temp.ok('helper is closed: wellbeing_flag_recipient', has_function_privilege('authenticated', 'public.wellbeing_flag_recipient()', 'execute'), false);
select pg_temp.ok('the flags still never return answers or notes',
  pg_get_function_result('public.wellbeing_flags(int)'::regprocedure)
    = 'TABLE(athlete_id uuid, athlete_name text, day date, lowest_score smallint, flags_in_7_days integer)', true);

-- ---------------------------------------------------------------------------
-- The defaults: under 18s to the Child Safety Officer, adults to their physios
-- ---------------------------------------------------------------------------
select pg_temp.ok('by default under 18s go to the Child Safety Officer and adults to their physios',
  pg_temp.old_routes() = '{"adults": "physios", "include_under_18": false}'::jsonb, true);
select pg_temp.ok('the club''s row has the defaults',
  (select wellbeing_flags_adults = 'physios' and not wellbeing_flags_include_under_18 from public.club_settings where id), true);

select pg_temp.ok('the officer sees a child''s flags', pg_temp.sees('11', '31'), true);
select pg_temp.ok('the physio does not see a child''s flags', pg_temp.sees('14', '31'), false);
select pg_temp.ok('the physio sees an adult in their squad', pg_temp.sees('14', '32'), true);
select pg_temp.ok('the officer does not see an adult their physio looks after', pg_temp.sees('11', '32'), false);
select pg_temp.ok('an adult no physio looks after goes to the officer', pg_temp.sees('11', '61'), true);
select pg_temp.ok('and not to a physio who does not look after them', pg_temp.sees('14', '61'), false);
select pg_temp.ok('an adult in a team with no physio goes to the officer', pg_temp.sees('11', '65'), true);
select pg_temp.ok('a physio in no squad or team sees nobody''s flags', pg_temp.sees('64', '32'), false);
select pg_temp.is('the physio''s to-do counts their adult', pg_temp.alerts('14'), 1);
select pg_temp.is('the officer''s to-do counts the child and the two adults with no physio', pg_temp.alerts('11'), 3);
select pg_temp.is('a physio who looks after nobody gets a to-do count of 0', pg_temp.alerts('64'), 0);

-- Everyone else is refused, admins included.
select pg_temp.as_member('01');
select pg_temp.fails_with('an admin is refused', 'select * from public.wellbeing_flags()', 'Only the Child Safety Officer sees wellbeing flags');
select pg_temp.ok('an admin gets no to-do count', public.wellbeing_flag_alerts() is null, true);
select pg_temp.as_member('13');
select pg_temp.fails_with('a manager is refused', 'select * from public.wellbeing_flags()', 'Only the Child Safety Officer sees wellbeing flags');
select pg_temp.as_member('42');
select pg_temp.fails_with('a coach is refused', 'select * from public.wellbeing_flags()', 'Only the Child Safety Officer sees wellbeing flags');
select pg_temp.ok('a coach gets no to-do count', public.wellbeing_flag_alerts() is null, true);
select pg_temp.as_member('32');
select pg_temp.fails_with('an athlete is refused', 'select * from public.wellbeing_flags()', 'Only the Child Safety Officer sees wellbeing flags');
select pg_temp.as_member('41');
select pg_temp.fails_with('a parent is refused', 'select * from public.wellbeing_flags()', 'Only the Child Safety Officer sees wellbeing flags');
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.fails_with('nobody signed in is refused', 'select * from public.wellbeing_flags()', 'Only the Child Safety Officer sees wellbeing flags');

-- The to-do reaches the physio in notifications too (member_todos).
select pg_temp.ok('the physio''s to-do notifications include the flags',
  exists (select 1 from public.member_todos(pg_temp.id('14')) t where t.todo_key like 'wellbeing-flags:%:1'), true);
select pg_temp.ok('the officer''s to-do notifications count three',
  exists (select 1 from public.member_todos(pg_temp.id('11')) t where t.todo_key like 'wellbeing-flags:%:3'), true);
select pg_temp.ok('a coach gets no flags to-do notification',
  exists (select 1 from public.member_todos(pg_temp.id('42')) t where t.todo_key like 'wellbeing-flags:%'), false);

-- ---------------------------------------------------------------------------
-- When the athlete's physio can't act, the officer gets their flags
-- ---------------------------------------------------------------------------
update public.profiles set stood_down_at = now() where id = pg_temp.id('14');
select pg_temp.ok('a stood down physio sees nothing', pg_temp.sees('14', '32'), false);
select pg_temp.ok('and the officer gets the adult''s flags', pg_temp.sees('11', '32'), true);
update public.profiles set stood_down_at = null where id = pg_temp.id('14');
update public.profiles set wwcc_expires_on = public.club_today() - 1 where id = pg_temp.id('14');
select pg_temp.ok('a physio whose check lapsed sees nothing', pg_temp.sees('14', '32'), false);
select pg_temp.ok('and the officer gets the adult''s flags', pg_temp.sees('11', '32'), true);
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.id('14');
select pg_temp.ok('back in place, the physio has them again', pg_temp.sees('14', '32'), true);
select pg_temp.ok('and the officer no longer does', pg_temp.sees('11', '32'), false);

-- A physio whose place in the squad ends no longer looks after the athlete.
delete from public.team_members where profile_id = pg_temp.id('14');
select pg_temp.ok('a physio out of the squad sees nothing', pg_temp.sees('14', '32'), false);
select pg_temp.ok('and the officer gets the adult''s flags', pg_temp.sees('11', '32'), true);
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000a1', pg_temp.id('14'), 'physio');

-- ---------------------------------------------------------------------------
-- A Head Physio looks after every athlete
-- ---------------------------------------------------------------------------
update public.profiles set head_physio = true where id = pg_temp.id('64');
select pg_temp.ok('the Head Physio sees an adult in no squad or team', pg_temp.sees('64', '61'), true);
select pg_temp.ok('and an adult in a team with no physio', pg_temp.sees('64', '65'), true);
select pg_temp.ok('and an adult another physio looks after', pg_temp.sees('64', '32'), true);
select pg_temp.ok('but not a child', pg_temp.sees('64', '31'), false);
select pg_temp.ok('the officer no longer gets adults the Head Physio looks after', pg_temp.sees('11', '61'), false);
select pg_temp.is('the officer''s to-do is the child alone', pg_temp.alerts('11'), 1);
select pg_temp.is('the Head Physio''s to-do counts the three adults', pg_temp.alerts('64'), 3);
update public.profiles set head_physio = false where id = pg_temp.id('64');

-- ---------------------------------------------------------------------------
-- Include under 18s: a child's flags go to the officer and their physios
-- ---------------------------------------------------------------------------
select pg_temp.routes('physios', true);
select pg_temp.ok('the physio sees a child in their squad', pg_temp.sees('14', '31'), true);
select pg_temp.ok('the officer still sees the child', pg_temp.sees('11', '31'), true);
select pg_temp.is('the physio''s to-do counts the child and the adult', pg_temp.alerts('14'), 2);
delete from public.record_access_log;
select pg_temp.as_member('14');
select count(*) >= 0 from public.wellbeing_flags();
select pg_temp.is('the physio''s look at the child''s flags is logged',
  (select count(*) from public.record_access_log where subject_id = pg_temp.id('31') and viewer_id = pg_temp.id('14') and kind = 'check_ins'), 1);
select pg_temp.is('adults'' flags are not logged', (select count(*) from public.record_access_log where subject_id <> pg_temp.id('31')), 0);
-- Without data consent, nobody sees the child's flags.
select pg_temp.as_member('41');
select public.set_child_consent(pg_temp.id('31'), false, false);
select pg_temp.ok('without consent the physio does not see the child', pg_temp.sees('14', '31'), false);
select pg_temp.ok('nor does the officer', pg_temp.sees('11', '31'), false);
select pg_temp.as_member('41');
select public.set_child_consent(pg_temp.id('31'), true, false);
-- A child with no physio still goes to the officer, whatever the choice.
update public.profiles set stood_down_at = now() where id = pg_temp.id('14');
select pg_temp.ok('a child whose physio can''t act still goes to the officer', pg_temp.sees('11', '31'), true);
update public.profiles set stood_down_at = null where id = pg_temp.id('14');

-- ---------------------------------------------------------------------------
-- Adults to the officer, or to both
-- ---------------------------------------------------------------------------
select pg_temp.routes('cso', false);
select pg_temp.ok('with everything to the officer, the officer sees the adult', pg_temp.sees('11', '32'), true);
select pg_temp.as_member('14');
select pg_temp.fails_with('and a physio is refused', 'select * from public.wellbeing_flags()', 'Only the Child Safety Officer sees wellbeing flags');
select pg_temp.ok('and gets no to-do count', public.wellbeing_flag_alerts() is null, true);
select pg_temp.ok('nor a to-do notification',
  exists (select 1 from public.member_todos(pg_temp.id('14')) t where t.todo_key like 'wellbeing-flags:%'), false);
select pg_temp.is('the officer''s to-do counts all four', pg_temp.alerts('11'), 4);

select pg_temp.routes('cso', true);
-- Since 8 December 2026 the tick ("Under 18s: also include physios") adds
-- the child's physios whatever adults' flags do (Matt: "it should just say
-- also include physio"); before, it added nobody here.
select pg_temp.ok('with adults to the officer, ticking under 18s still adds their physio', pg_temp.sees('14', '31'), true);
select pg_temp.ok('and the officer still sees the child', pg_temp.sees('11', '31'), true);

select pg_temp.routes('cso_and_physios', false);
select pg_temp.ok('with adults to both, the physio sees the adult', pg_temp.sees('14', '32'), true);
select pg_temp.ok('and so does the officer', pg_temp.sees('11', '32'), true);
select pg_temp.ok('the physio still does not see the child', pg_temp.sees('14', '31'), false);
select pg_temp.routes('cso_and_physios', true);
select pg_temp.ok('with under 18s ticked too, the physio sees the child', pg_temp.sees('14', '31'), true);
select pg_temp.ok('and the officer still does', pg_temp.sees('11', '31'), true);

-- An acting admin in an empty officer post gets the officer's share.
select pg_temp.routes('physios', false);
delete from public.safeguarding_post_holders where post = 'child_safety_officer';
select pg_temp.ok('an admin acting as officer sees the child', pg_temp.sees('01', '31'), true);
select pg_temp.ok('and an adult with no physio', pg_temp.sees('01', '61'), true);
select pg_temp.ok('but not an adult their physio looks after', pg_temp.sees('01', '32'), false);
insert into public.safeguarding_post_holders (post, profile_id) values ('child_safety_officer', pg_temp.id('11'));

-- Daily check-ins switched off still hides everything from physios too.
update public.club_settings set features = coalesce(features, '{}'::jsonb) || '{"checkIns": false}'::jsonb where id;
select pg_temp.ok('with Daily check-ins off, the physio sees nothing', pg_temp.sees('14', '32'), false);
select pg_temp.is('and the physio''s to-do count is 0', pg_temp.alerts('14'), 0);
update public.club_settings set features = features - 'checkIns' where id;

-- ---------------------------------------------------------------------------
-- Admins choose
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select public.admin_set_wellbeing_flag_routes('cso_and_physios', true);
select pg_temp.ok('an admin saves the choice',
  pg_temp.old_routes() = '{"adults": "cso_and_physios", "include_under_18": true}'::jsonb, true);
select public.admin_set_wellbeing_flag_routes('physios', null);
select pg_temp.ok('no tick given means not ticked',
  pg_temp.old_routes() = '{"adults": "physios", "include_under_18": false}'::jsonb, true);
select pg_temp.fails_with('adults need a choice the app knows',
  $s$ select public.admin_set_wellbeing_flag_routes('nobody', true) $s$, 'their physios, the Child Safety Officer, or both');
select pg_temp.fails_with('adults need a choice',
  $s$ select public.admin_set_wellbeing_flag_routes(null, true) $s$, 'their physios, the Child Safety Officer, or both');
select pg_temp.ok('a refused choice changes nothing',
  pg_temp.old_routes() = '{"adults": "physios", "include_under_18": false}'::jsonb, true);
select pg_temp.as_member('11');
select pg_temp.fails_with('the officer can''t change it', $s$ select public.admin_set_wellbeing_flag_routes('cso', false) $s$, 'Only admins');
select pg_temp.as_member('14');
select pg_temp.fails_with('a physio can''t change it', $s$ select public.admin_set_wellbeing_flag_routes('physios', false) $s$, 'Only admins');
select pg_temp.as_member('21');
select pg_temp.fails_with('a committee member can''t change it', $s$ select public.admin_set_wellbeing_flag_routes('physios', false) $s$, 'Only admins');
select pg_temp.as_member('32');
select pg_temp.fails_with('an athlete can''t change it', $s$ select public.admin_set_wellbeing_flag_routes('physios', false) $s$, 'Only admins');
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.fails_with('nobody signed in can''t change it', $s$ select public.admin_set_wellbeing_flag_routes('physios', false) $s$, 'Only admins');
select pg_temp.fails_with('the database itself refuses an unknown choice for adults',
  $s$ update public.club_settings set wellbeing_flags_adults = 'coaches' where id $s$, 'club_settings_wellbeing_flags_adults_check');

-- Nothing else changed.
select pg_temp.is('still one club settings row', (select count(*) from public.club_settings), 1);
select pg_temp.is('check-ins are untouched', (select count(*) from public.check_ins), 12);
