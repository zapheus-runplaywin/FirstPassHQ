-- Tests for 20261208600000_wellbeing_flag_roles.sql: adults' wellbeing flags
-- go to the roles the club picks (their physios, the Child Safety Officer,
-- the team head coach, the team manager, the Complaints Manager, a named
-- committee member, admins), any number of them. Nobody chosen who can act
-- means the Child Safety Officer. Under 18s always go to the officer, and
-- with Include under 18s to their physios too, never another role (Matt,
-- 8 December 2026: "Physios only, as now"). Never to the athlete's parents,
-- and nobody gets their own.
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
-- Sets the roles straight on the club's row (the setter is tested below).
create or replace function pg_temp.roles(r text[], u boolean, c text default null) returns void language sql as
$$ update public.club_settings set wellbeing_flags_adult_roles = r, wellbeing_flags_include_under_18 = u,
     wellbeing_flags_committee_member = case when c is null then null else pg_temp.id(c) end where id $$;

insert into public.club_settings (id) values (true) on conflict (id) do nothing;
insert into public.safeguarding_settings (id) values (true) on conflict (id) do nothing;

-- People. Casey Coach (11) is head coach of the Sample Team, where Jordan
-- (31, under 18, touring) is. Kai (32, adult) is in the Sample Squad only.
-- New: 70 Pat Teamcoach, head coach of the Flag Team; 71 Oli Adult, an adult
-- athlete in the Flag Team; 72 Sasha Manager, manager of the Flag Team and
-- the Sample Team; 73 Tal Assistant, assistant coach of the Flag Team; 74
-- Uma Committee, a committee member with a check; 75 Vic Complaints, the
-- Complaints Manager; 76 Wren Officer, the Child Safety Officer.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000070', 'flag.headcoach@example.test', now()),
  ('00000000-0000-0000-0000-000000000071', 'flag.athlete@example.test', now()),
  ('00000000-0000-0000-0000-000000000072', 'flag.manager@example.test', now()),
  ('00000000-0000-0000-0000-000000000073', 'flag.assistant@example.test', now()),
  ('00000000-0000-0000-0000-000000000074', 'flag.committee@example.test', now()),
  ('00000000-0000-0000-0000-000000000075', 'flag.complaints@example.test', now()),
  ('00000000-0000-0000-0000-000000000076', 'flag.officer@example.test', now());
update public.profiles p set status = 'approved', full_name = v.name, role = v.role::public.app_role,
  date_of_birth = public.club_today() - interval '30 years', verified_at = now(),
  wwcc_number = 'WWC' || right(v.id, 4), wwcc_expires_on = public.club_today() + 400
from (values
  ('00000000-0000-0000-0000-000000000070', 'Pat Teamcoach', 'coach'),
  ('00000000-0000-0000-0000-000000000071', 'Oli Adult', 'athlete'),
  ('00000000-0000-0000-0000-000000000072', 'Sasha Manager', 'manager'),
  ('00000000-0000-0000-0000-000000000073', 'Tal Assistant', 'coach'),
  ('00000000-0000-0000-0000-000000000074', 'Uma Committee', 'committee'),
  ('00000000-0000-0000-0000-000000000075', 'Vic Complaints', 'committee'),
  ('00000000-0000-0000-0000-000000000076', 'Wren Officer', 'committee')
) as v(id, name, role)
where p.id = v.id::uuid;
insert into public.teams (id, name, kind, squad_id, sort_order) values
  ('00000000-0000-0000-0000-0000000000a7', 'Flag Team', 'team', '00000000-0000-0000-0000-0000000000a1', 3);
insert into public.team_members (team_id, profile_id, team_role, coach_title, selection) values
  ('00000000-0000-0000-0000-0000000000a7', pg_temp.id('70'), 'coach', 'head_coach', null),
  ('00000000-0000-0000-0000-0000000000a7', pg_temp.id('73'), 'coach', 'assistant_coach', null),
  ('00000000-0000-0000-0000-0000000000a7', pg_temp.id('72'), 'manager', null, null),
  ('00000000-0000-0000-0000-0000000000a2', pg_temp.id('72'), 'manager', null, null),
  ('00000000-0000-0000-0000-0000000000a7', pg_temp.id('71'), 'athlete', null, 'touring');
delete from public.safeguarding_post_holders where post in ('child_safety_officer', 'complaints_manager');
insert into public.safeguarding_post_holders (post, profile_id) values
  ('child_safety_officer', pg_temp.id('76')),
  ('complaints_manager', pg_temp.id('75'));

-- Jordan's parent consents to check-ins. Jordan, Kai and Oli are each
-- flagged on 3 of the last 7 days.
select pg_temp.as_member('41');
select public.set_child_consent(pg_temp.id('31'), true, false);
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.check_in('31', 1, 2);
select pg_temp.check_in('31', 2, 1);
select pg_temp.check_in('32', 1, 2);
select pg_temp.check_in('32', 2, 2);
select pg_temp.check_in('32', 3, 1);
select pg_temp.check_in('71', 1, 2);
select pg_temp.check_in('71', 2, 2);
select pg_temp.check_in('71', 3, 1);

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members can call the new setter (it checks for an admin)', has_function_privilege('authenticated', 'public.admin_set_wellbeing_flags(text[], uuid, boolean)', 'execute'), true);
select pg_temp.ok('anon cannot call the new setter', has_function_privilege('anon', 'public.admin_set_wellbeing_flags(text[], uuid, boolean)', 'execute'), false);
select pg_temp.ok('members can call the committee list (it checks for an admin)', has_function_privilege('authenticated', 'public.wellbeing_flag_committee_choices()', 'execute'), true);
select pg_temp.ok('anon cannot call the committee list', has_function_privilege('anon', 'public.wellbeing_flag_committee_choices()', 'execute'), false);
select pg_temp.ok('helper is closed: athlete_team_staff_ids', has_function_privilege('authenticated', 'public.athlete_team_staff_ids(uuid, text)', 'execute'), false);
select pg_temp.ok('helper is closed: can_get_flags_as_committee', has_function_privilege('authenticated', 'public.can_get_flags_as_committee(uuid)', 'execute'), false);
select pg_temp.ok('helper is closed: wellbeing_flag_role_names', has_function_privilege('authenticated', 'public.wellbeing_flag_role_names()', 'execute'), false);
select pg_temp.ok('helper is closed: wellbeing_flag_people', has_function_privilege('authenticated', 'public.wellbeing_flag_people(uuid)', 'execute'), false);

-- ---------------------------------------------------------------------------
-- The club keeps what it chose
-- ---------------------------------------------------------------------------
select pg_temp.ok('no row is changed: the new list is empty until an admin saves one',
  (select wellbeing_flags_adult_roles is null from public.club_settings where id), true);
-- Until then the roles come from the old choice.
update public.club_settings set wellbeing_flags_adults = 'cso_and_physios' where id;
select pg_temp.ok('a club that chose both keeps physios and the officer',
  public.wellbeing_flag_routes() -> 'adult_roles' = '["physios", "cso"]'::jsonb, true);
update public.club_settings set wellbeing_flags_adults = 'cso' where id;
select pg_temp.ok('a club that chose the officer keeps the officer',
  public.wellbeing_flag_routes() -> 'adult_roles' = '["cso"]'::jsonb, true);
update public.club_settings set wellbeing_flags_adults = 'physios' where id;
select pg_temp.ok('routes give the roles, the committee member and the tick',
  public.wellbeing_flag_routes() = '{"adult_roles": ["physios"], "committee_member": null, "include_under_18": false, "adults": "physios"}'::jsonb, true);

-- ---------------------------------------------------------------------------
-- Team head coach
-- ---------------------------------------------------------------------------
select pg_temp.roles(array['head_coach'], false);
select pg_temp.ok('the head coach of the athlete''s team sees an adult', pg_temp.sees('70', '71'), true);
select pg_temp.is('and gets the 3-in-7 to-do', pg_temp.alerts('70'), 1);
select pg_temp.ok('the to-do reaches the head coach''s notifications',
  exists (select 1 from public.member_todos(pg_temp.id('70')) t where t.todo_key like 'wellbeing-flags:%:1'), true);
select pg_temp.ok('an assistant coach of that team does not', pg_temp.sees('73', '71'), false);
select pg_temp.ok('the team manager does not', pg_temp.sees('72', '71'), false);
select pg_temp.ok('the physio does not', pg_temp.sees('14', '71'), false);
select pg_temp.ok('the officer does not', pg_temp.sees('76', '71'), false);
select pg_temp.ok('another team''s head coach does not', pg_temp.sees('11', '71'), false);
select pg_temp.ok('an adult in no team goes to the officer', pg_temp.sees('76', '32'), true);
select pg_temp.ok('and not to a head coach', pg_temp.sees('70', '32'), false);
select pg_temp.ok('a child is not sent to the head coach without the tick', pg_temp.sees('11', '31'), false);
select pg_temp.ok('a child still goes to the officer', pg_temp.sees('76', '31'), true);
update public.profiles set stood_down_at = now() where id = pg_temp.id('70');
select pg_temp.ok('a stood down head coach sees nothing', pg_temp.sees('70', '71'), false);
select pg_temp.ok('and the officer gets the adult instead', pg_temp.sees('76', '71'), true);
update public.profiles set stood_down_at = null where id = pg_temp.id('70');
update public.profiles set wwcc_expires_on = public.club_today() - 1 where id = pg_temp.id('70');
select pg_temp.ok('a head coach whose check lapsed sees nothing', pg_temp.sees('70', '71'), false);
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.id('70');
update public.teams set archived = true where id = pg_temp.id('a7');
select pg_temp.ok('an archived team''s head coach sees nothing', pg_temp.sees('70', '71'), false);
update public.teams set archived = false where id = pg_temp.id('a7');

-- ---------------------------------------------------------------------------
-- Team manager
-- ---------------------------------------------------------------------------
select pg_temp.roles(array['manager'], false);
select pg_temp.ok('the team manager sees an adult in their team', pg_temp.sees('72', '71'), true);
select pg_temp.ok('the head coach does not', pg_temp.sees('70', '71'), false);
select pg_temp.ok('a squad manager not in the team does not', pg_temp.sees('13', '71'), false);
select pg_temp.roles(array['manager'], true);
select pg_temp.ok('with Include under 18s, the manager still never gets a child', pg_temp.sees('72', '31'), false);
select pg_temp.ok('and the officer still does', pg_temp.sees('76', '31'), true);

-- ---------------------------------------------------------------------------
-- Complaints Manager
-- ---------------------------------------------------------------------------
select pg_temp.roles(array['complaints_manager'], false);
select pg_temp.ok('the Complaints Manager sees an adult', pg_temp.sees('75', '71'), true);
select pg_temp.ok('and an adult in no team', pg_temp.sees('75', '32'), true);
select pg_temp.ok('the officer does not', pg_temp.sees('76', '32'), false);
select pg_temp.ok('without the tick, not a child', pg_temp.sees('75', '31'), false);
select pg_temp.is('the Complaints Manager''s to-do counts the two adults', pg_temp.alerts('75'), 2);
select pg_temp.roles(array['complaints_manager'], true);
select pg_temp.ok('with the tick, the Complaints Manager still never gets a child', pg_temp.sees('75', '31'), false);
select pg_temp.ok('and the officer still does', pg_temp.sees('76', '31'), true);

-- ---------------------------------------------------------------------------
-- A named committee member
-- ---------------------------------------------------------------------------
select pg_temp.roles(array['committee_member'], false, '74');
select pg_temp.ok('the named committee member sees an adult', pg_temp.sees('74', '71'), true);
select pg_temp.ok('another committee member does not', pg_temp.sees('23', '71'), false);
select pg_temp.ok('the officer does not', pg_temp.sees('76', '71'), false);
select pg_temp.roles(array['committee_member'], true, '74');
select pg_temp.ok('with Include under 18s, the committee member still never gets a child', pg_temp.sees('74', '31'), false);
select pg_temp.roles(array['committee_member'], false, '22');
select pg_temp.ok('a named committee member with no check gets nothing', pg_temp.sees('22', '71'), false);
select pg_temp.ok('and the officer gets the adult instead', pg_temp.sees('76', '71'), true);
select pg_temp.roles(array['committee_member'], false, null);
select pg_temp.ok('nobody named: the officer gets the adult', pg_temp.sees('76', '71'), true);

-- ---------------------------------------------------------------------------
-- Admins
-- ---------------------------------------------------------------------------
select pg_temp.roles(array['admins'], false);
select pg_temp.ok('an admin with a check sees an adult', pg_temp.sees('01', '71'), true);
select pg_temp.ok('an admin with no check does not', pg_temp.sees('02', '71'), false);
select pg_temp.ok('the officer does not', pg_temp.sees('76', '71'), false);
select pg_temp.ok('without the tick, an admin does not get a child', pg_temp.sees('01', '31'), false);
select pg_temp.roles(array['admins'], true);
select pg_temp.ok('with the tick, an admin still never gets a child', pg_temp.sees('01', '31'), false);
select pg_temp.ok('and the officer does', pg_temp.sees('76', '31'), true);

-- ---------------------------------------------------------------------------
-- Several at once, and the officer
-- ---------------------------------------------------------------------------
select pg_temp.roles(array['physios', 'cso', 'head_coach', 'manager'], false);
select pg_temp.ok('several: the head coach sees the adult', pg_temp.sees('70', '71'), true);
select pg_temp.ok('several: so does the manager', pg_temp.sees('72', '71'), true);
select pg_temp.ok('several: so does the officer', pg_temp.sees('76', '71'), true);
select pg_temp.ok('several: the physio sees the squad''s adult', pg_temp.sees('14', '32'), true);
select pg_temp.ok('several: the officer sees the squad''s adult too', pg_temp.sees('76', '32'), true);
select pg_temp.roles(array['physios', 'head_coach', 'manager'], true);
select pg_temp.ok('with the tick: the head coach of the child''s team still does not see the child', pg_temp.sees('11', '31'), false);
select pg_temp.ok('with the tick: the physio sees the child', pg_temp.sees('14', '31'), true);
select pg_temp.ok('with the tick: the manager still does not', pg_temp.sees('72', '31'), false);
select pg_temp.ok('with the tick: the officer still does', pg_temp.sees('76', '31'), true);
-- Without data consent, nobody sees the child's flags.
select pg_temp.as_member('41');
select public.set_child_consent(pg_temp.id('31'), false, false);
select pg_temp.ok('without consent the physio does not see the child', pg_temp.sees('14', '31'), false);
select pg_temp.as_member('41');
select public.set_child_consent(pg_temp.id('31'), true, false);

-- ---------------------------------------------------------------------------
-- Never a parent, never yourself
-- ---------------------------------------------------------------------------
-- Morgan (42) is Jordan's parent: as head coach of the Sample Team, and as
-- the named committee member, Morgan never gets Jordan's flags.
update public.team_members set coach_title = 'assistant_coach' where team_id = pg_temp.id('a2') and profile_id = pg_temp.id('11');
insert into public.team_members (team_id, profile_id, team_role, coach_title) values (pg_temp.id('a2'), pg_temp.id('42'), 'coach', 'head_coach')
  on conflict do nothing;
update public.team_members set team_role = 'coach', coach_title = 'head_coach' where team_id = pg_temp.id('a2') and profile_id = pg_temp.id('42');
select pg_temp.roles(array['head_coach'], false);
select pg_temp.ok('a head coach who is the child''s parent does not get the child', pg_temp.sees('42', '31'), false);
select pg_temp.ok('and the officer does', pg_temp.sees('76', '31'), true);
update public.profiles set extra_roles = array['guardian', 'committee']::public.app_role[] where id = pg_temp.id('42');
select pg_temp.roles(array['committee_member'], true, '42');
select pg_temp.ok('nor as the named committee member', pg_temp.sees('42', '31'), false);
update public.profiles set extra_roles = array['guardian']::public.app_role[] where id = pg_temp.id('42');
delete from public.team_members where team_id = pg_temp.id('a2') and profile_id = pg_temp.id('42');
update public.team_members set coach_title = 'head_coach' where team_id = pg_temp.id('a2') and profile_id = pg_temp.id('11');
-- An admin who is also an adult athlete never gets their own flags.
update public.profiles set extra_roles = array['admin']::public.app_role[] where id = pg_temp.id('71');
select pg_temp.roles(array['admins'], false);
select pg_temp.ok('an admin who plays does not get their own flags', pg_temp.sees('71', '71'), false);
select pg_temp.ok('another admin does', pg_temp.sees('01', '71'), true);
update public.profiles set extra_roles = '{}' where id = pg_temp.id('71');

-- ---------------------------------------------------------------------------
-- Nobody else
-- ---------------------------------------------------------------------------
select pg_temp.roles(array['head_coach', 'manager', 'committee_member', 'complaints_manager', 'admins'], true, '74');
select pg_temp.as_member('32');
select pg_temp.fails_with('an athlete is refused', 'select * from public.wellbeing_flags()', 'Only the Child Safety Officer sees wellbeing flags');
select pg_temp.as_member('41');
select pg_temp.fails_with('a parent is refused', 'select * from public.wellbeing_flags()', 'Only the Child Safety Officer sees wellbeing flags');
select pg_temp.as_member('73');
select pg_temp.fails_with('an assistant coach is refused', 'select * from public.wellbeing_flags()', 'Only the Child Safety Officer sees wellbeing flags');
select pg_temp.ok('and gets no to-do count', public.wellbeing_flag_alerts() is null, true);
select pg_temp.as_member('23');
select pg_temp.fails_with('a committee member not named is refused', 'select * from public.wellbeing_flags()', 'Only the Child Safety Officer sees wellbeing flags');
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.fails_with('nobody signed in is refused', 'select * from public.wellbeing_flags()', 'Only the Child Safety Officer sees wellbeing flags');
-- With every new role chosen and the tick, a child goes only to the officer
-- (and to physios: the tick adds them whatever adults' flags do).
select pg_temp.ok('the tick adds the child''s physio even with physios not chosen for adults', pg_temp.sees('14', '31'), true);
select pg_temp.ok('every new role and the tick: the head coach does not get a child', pg_temp.sees('11', '31'), false);
select pg_temp.ok('every new role and the tick: the Complaints Manager does not', pg_temp.sees('75', '31'), false);
select pg_temp.ok('every new role and the tick: an admin does not', pg_temp.sees('01', '31'), false);
select pg_temp.ok('every new role and the tick: the committee member does not', pg_temp.sees('74', '31'), false);
select pg_temp.ok('every new role and the tick: the officer does', pg_temp.sees('76', '31'), true);
-- A look at a child's flags is still logged.
delete from public.record_access_log;
select pg_temp.as_member('76');
select count(*) >= 0 from public.wellbeing_flags();
select pg_temp.is('the officer''s look at the child''s flags is logged',
  (select count(*) from public.record_access_log where subject_id = pg_temp.id('31') and viewer_id = pg_temp.id('76') and kind = 'check_ins'), 1);
-- The flags still never carry the answers or notes.
select pg_temp.ok('the flags never return answers or notes',
  pg_get_function_result('public.wellbeing_flags(int)'::regprocedure)
    = 'TABLE(athlete_id uuid, athlete_name text, day date, lowest_score smallint, flags_in_7_days integer)', true);
select set_config('request.jwt.claim.sub', '', false);

-- ---------------------------------------------------------------------------
-- The setter
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select public.admin_set_wellbeing_flags(array['admins', 'head_coach', 'physios', 'head_coach'], null, true);
select pg_temp.ok('an admin saves several roles, once each, in the app''s order',
  (select wellbeing_flags_adult_roles = array['physios', 'head_coach', 'admins'] and wellbeing_flags_include_under_18 from public.club_settings where id), true);
select pg_temp.ok('the old choice follows for apps that haven''t updated',
  (select wellbeing_flags_adults = 'physios' from public.club_settings where id), true);
select public.admin_set_wellbeing_flags(array['cso', 'committee_member'], pg_temp.id('74'), null);
select pg_temp.ok('an admin names the committee member',
  (select wellbeing_flags_committee_member = pg_temp.id('74') and not wellbeing_flags_include_under_18 from public.club_settings where id), true);
select pg_temp.ok('the old choice is the officer',
  (select wellbeing_flags_adults = 'cso' from public.club_settings where id), true);
select pg_temp.ok('routes give the named committee member',
  public.wellbeing_flag_routes() ->> 'committee_member' = pg_temp.id('74')::text, true);
select public.admin_set_wellbeing_flags(array['cso'], pg_temp.id('74'), false);
select pg_temp.ok('taking the committee member off forgets who was named',
  (select wellbeing_flags_committee_member is null from public.club_settings where id), true);
select pg_temp.fails_with('at least one role is needed', $s$ select public.admin_set_wellbeing_flags(array[]::text[], null, false) $s$, 'at least one role');
select pg_temp.fails_with('a role that doesn''t exist is refused', $s$ select public.admin_set_wellbeing_flags(array['cso', 'teammates'], null, false) $s$, 'isn''t a role');
select pg_temp.fails_with('the committee member must be named', $s$ select public.admin_set_wellbeing_flags(array['committee_member'], null, false) $s$, 'Name the committee member');
select pg_temp.fails_with('only a committee member can be named', $s$ select public.admin_set_wellbeing_flags(array['committee_member'], '00000000-0000-0000-0000-000000000032', false) $s$, 'Only a committee member');
select pg_temp.ok('a refused choice changes nothing',
  (select wellbeing_flags_adult_roles = array['cso'] from public.club_settings where id), true);
-- The old setter keeps the other roles.
select public.admin_set_wellbeing_flags(array['cso', 'manager'], null, false);
select public.admin_set_wellbeing_flag_routes('cso_and_physios', true);
select pg_temp.ok('the old setter sets physios and the officer and keeps the manager',
  (select wellbeing_flags_adult_roles = array['physios', 'cso', 'manager'] and wellbeing_flags_include_under_18 from public.club_settings where id), true);
select pg_temp.as_member('01');
select pg_temp.is('the admin lists the committee members', (select count(*) from public.wellbeing_flag_committee_choices()), 6);
select pg_temp.ok('and says which can act',
  (select bool_and(can_act = (id in (pg_temp.id('74'), pg_temp.id('75'), pg_temp.id('76')))) from public.wellbeing_flag_committee_choices()), true);
select pg_temp.as_member('76');
select pg_temp.fails_with('the officer can''t change it', $s$ select public.admin_set_wellbeing_flags(array['cso'], null, false) $s$, 'Only admins');
select pg_temp.fails_with('the officer can''t list the committee', $s$ select * from public.wellbeing_flag_committee_choices() $s$, 'Only admins');
select pg_temp.as_member('74');
select pg_temp.fails_with('a committee member can''t change it', $s$ select public.admin_set_wellbeing_flags(array['cso'], null, false) $s$, 'Only admins');
select pg_temp.as_member('11');
select pg_temp.fails_with('a coach can''t change it', $s$ select public.admin_set_wellbeing_flags(array['cso'], null, false) $s$, 'Only admins');
select pg_temp.as_member('32');
select pg_temp.fails_with('an athlete can''t change it', $s$ select public.admin_set_wellbeing_flags(array['cso'], null, false) $s$, 'Only admins');
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.fails_with('nobody signed in can''t change it', $s$ select public.admin_set_wellbeing_flags(array['cso'], null, false) $s$, 'Only admins');
select pg_temp.fails_with('the table refuses a role that doesn''t exist',
  $s$ update public.club_settings set wellbeing_flags_adult_roles = array['teammates'] where id $s$, 'club_settings_wellbeing_flags_adult_roles_check');
select pg_temp.fails_with('the table refuses no roles',
  $s$ update public.club_settings set wellbeing_flags_adult_roles = '{}' where id $s$, 'club_settings_wellbeing_flags_adult_roles_check');
