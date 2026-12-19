-- Tests for 20261219200000_own_team_records.sql. Run on a fresh database with
-- the migrations and seed-members.sql loaded. Prints one line per check.
--
-- Nobody changes their own athlete record in a squad or team with the powers
-- of another role (ACC-19; Matt, 19 December 2026: "An admin shouldn't be
-- able to update things for themselves within team they are an athlete in").
-- Alex Admin (01) is made an athlete too and plays in the Sample Squad; Blair
-- Admin (02) and Casey Coach (11) do it for them.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', pg_temp.id(n)::text, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails_with(label text, statement text, words text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then
     return case when position(words in sqlerrm) > 0 then 'PASS ' else 'FAIL ' end || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
-- Refused for some other reason than acting on oneself (the new check let it through).
create or replace function pg_temp.not_own_refusal(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then
     return case when sqlerrm like 'Another admin%' then 'FAIL ' else 'PASS ' end || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.mark_of(session_id uuid, n text) returns boolean language sql as
$$ select present from public.attendance_marks where session_id = $1 and profile_id = pg_temp.id(n) $$;
create or replace function pg_temp.in_team(team text, n text) returns text language sql as
$$ select coalesce((select coalesce(selection::text, 'in') from public.team_members
   where team_id = pg_temp.id(team) and profile_id = pg_temp.id(n) and team_role = 'athlete'), 'out') $$;
create or replace function pg_temp.captain_of(team text, n text) returns text language sql as
$$ select coalesce((select captain_role::text from public.team_captains
   where team_id = pg_temp.id(team) and profile_id = pg_temp.id(n)), 'none') $$;
create temp table session_ids (name text primary key, id uuid);

-- Alex Admin is an adult athlete too, in the Sample Squad (a1).
update public.club_settings set admins_can_be_athletes = true where id;
update public.profiles set extra_roles = '{athlete}', date_of_birth = public.club_today() - interval '30 years'
where id = pg_temp.id('01');
insert into public.team_members (team_id, profile_id, team_role) values (pg_temp.id('a1'), pg_temp.id('01'), 'athlete');


-- ---------------------------------------------------------------------------
-- 1. Attendance: nobody marks themselves
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
insert into session_ids
select 'squad', public.save_attendance(null, pg_temp.id('a1'), 'Tuesday training', now() - interval '1 hour',
  jsonb_build_array(
    jsonb_build_object('profile_id', pg_temp.id('01'), 'present', true),
    jsonb_build_object('profile_id', pg_temp.id('32'), 'present', true),
    jsonb_build_object('profile_id', pg_temp.id('31'), 'present', false)));
select pg_temp.ok('Alex saves the squad register', (select id is not null from session_ids where name = 'squad'), true);
select pg_temp.ok('Kai is marked present', pg_temp.mark_of((select id from session_ids where name = 'squad'), '32'), true);
select pg_temp.ok('Jordan is marked absent', pg_temp.mark_of((select id from session_ids where name = 'squad'), '31'), false);
select pg_temp.ok('Alex''s own mark is left out', pg_temp.mark_of((select id from session_ids where name = 'squad'), '01') is null, true);

select pg_temp.as_member('11');
select pg_temp.works('Casey (coach) marks Alex present',
  format('select public.save_attendance(%L, null, ''Tuesday training'', now() - interval ''1 hour'', %L)',
    (select id from session_ids where name = 'squad'),
    jsonb_build_array(jsonb_build_object('profile_id', pg_temp.id('01'), 'present', true))));
select pg_temp.ok('Alex is marked present by Casey', pg_temp.mark_of((select id from session_ids where name = 'squad'), '01'), true);

select pg_temp.as_member('01');
select pg_temp.works('Alex changes the register, marking themselves absent and Kai absent',
  format('select public.save_attendance(%L, null, ''Tuesday training'', now() - interval ''1 hour'', %L)',
    (select id from session_ids where name = 'squad'),
    jsonb_build_array(
      jsonb_build_object('profile_id', pg_temp.id('01'), 'present', false),
      jsonb_build_object('profile_id', pg_temp.id('32'), 'present', false))));
select pg_temp.ok('Kai''s change is saved', pg_temp.mark_of((select id from session_ids where name = 'squad'), '32'), false);
select pg_temp.ok('Alex''s own mark stays as Casey left it', pg_temp.mark_of((select id from session_ids where name = 'squad'), '01'), true);

select pg_temp.as_member('02');
select pg_temp.works('Blair (another admin) marks Alex absent',
  format('select public.save_attendance(%L, null, ''Tuesday training'', now() - interval ''1 hour'', %L)',
    (select id from session_ids where name = 'squad'),
    jsonb_build_array(jsonb_build_object('profile_id', pg_temp.id('01'), 'present', false))));
select pg_temp.ok('Alex is marked absent by Blair', pg_temp.mark_of((select id from session_ids where name = 'squad'), '01'), false);

select pg_temp.as_member('01');
insert into session_ids
select 'club', public.save_attendance(null, null, 'Club day', now() - interval '2 hours',
  jsonb_build_array(jsonb_build_object('profile_id', pg_temp.id('01'), 'present', true)));
select pg_temp.ok('a whole-club register with only Alex on it saves, with Alex not marked',
  (select count(*) = 0 from public.attendance_marks where session_id = (select id from session_ids where name = 'club')), true);
select pg_temp.fails_with('the register still checks its marks',
  format('select public.save_attendance(null, %L, ''Thursday'', now(), %L)', pg_temp.id('a1'), '{"not": "an array"}'),
  'Mark each athlete');

-- ---------------------------------------------------------------------------
-- 2. Places in squads and teams
-- ---------------------------------------------------------------------------
select pg_temp.fails_with('Alex can''t pick themselves for the Sample Team',
  format('select public.admin_set_team_members(%L, %L)', pg_temp.id('a2'), jsonb_build_array(
    jsonb_build_object('profile_id', pg_temp.id('31'), 'selection', 'touring'),
    jsonb_build_object('profile_id', pg_temp.id('01'), 'selection', 'touring'))),
  'Another admin needs to change your own place in a team');
select pg_temp.ok('Alex is still not in the team', pg_temp.in_team('a2', '01') = 'out', true);
select pg_temp.works('Alex names the team without themselves',
  format('select public.admin_set_team_members(%L, %L)', pg_temp.id('a2'), jsonb_build_array(
    jsonb_build_object('profile_id', pg_temp.id('31'), 'selection', 'touring'),
    jsonb_build_object('profile_id', pg_temp.id('32'), 'selection', 'training_partner'))));
select pg_temp.ok('Kai is a training partner', pg_temp.in_team('a2', '32') = 'training_partner', true);

select pg_temp.as_member('02');
select pg_temp.works('Blair picks Alex for the final team',
  format('select public.admin_set_team_members(%L, %L)', pg_temp.id('a2'), jsonb_build_array(
    jsonb_build_object('profile_id', pg_temp.id('31'), 'selection', 'touring'),
    jsonb_build_object('profile_id', pg_temp.id('32'), 'selection', 'training_partner'),
    jsonb_build_object('profile_id', pg_temp.id('01'), 'selection', 'touring'))));
select pg_temp.ok('Alex is in the final team', pg_temp.in_team('a2', '01') = 'touring', true);

select pg_temp.as_member('01');
select pg_temp.works('Alex saves the team with their own place unchanged (Kai moves up)',
  format('select public.admin_set_team_members(%L, %L)', pg_temp.id('a2'), jsonb_build_array(
    jsonb_build_object('profile_id', pg_temp.id('31'), 'selection', 'touring'),
    jsonb_build_object('profile_id', pg_temp.id('32'), 'selection', 'touring'),
    jsonb_build_object('profile_id', pg_temp.id('01'), 'selection', 'touring'))));
select pg_temp.ok('Kai is in the final team', pg_temp.in_team('a2', '32') = 'touring', true);
select pg_temp.fails_with('Alex can''t make themselves a training partner',
  format('select public.admin_set_team_members(%L, %L)', pg_temp.id('a2'), jsonb_build_array(
    jsonb_build_object('profile_id', pg_temp.id('31'), 'selection', 'touring'),
    jsonb_build_object('profile_id', pg_temp.id('32'), 'selection', 'touring'),
    jsonb_build_object('profile_id', pg_temp.id('01'), 'selection', 'training_partner'))),
  'Another admin needs to change your own place in a team');
select pg_temp.fails_with('Alex can''t take themselves out of the team',
  format('select public.admin_set_team_members(%L, %L)', pg_temp.id('a2'), jsonb_build_array(
    jsonb_build_object('profile_id', pg_temp.id('31'), 'selection', 'touring'),
    jsonb_build_object('profile_id', pg_temp.id('32'), 'selection', 'touring'))),
  'Another admin needs to change your own place in a team');
select pg_temp.ok('nothing changed: Alex and Kai are still in the final team',
  pg_temp.in_team('a2', '01') = 'touring' and pg_temp.in_team('a2', '32') = 'touring', true);

-- A squad for another season, to place people in.
insert into public.teams (id, name, kind, sort_order, season)
values (pg_temp.id('a9'), 'Next Squad', 'squad', 9, (select season + 1 from public.teams where id = pg_temp.id('a1')));
select pg_temp.as_member('01');
select pg_temp.fails_with('Alex can''t place themselves in a squad',
  format('select public.admin_place_members(%L, %L)', pg_temp.id('a9'), array[pg_temp.id('32'), pg_temp.id('01')]),
  'Another admin needs to place you in a squad or team');
select pg_temp.ok('nobody was placed', pg_temp.in_team('a9', '32') = 'out', true);
select pg_temp.ok('Alex places Kai', public.admin_place_members(pg_temp.id('a9'), array[pg_temp.id('32')]) = 1, true);
select pg_temp.as_member('02');
select pg_temp.ok('Blair places Alex', public.admin_place_members(pg_temp.id('a9'), array[pg_temp.id('01')]) = 1, true);

-- Alex's own member page sends their places back unchanged.
select pg_temp.as_member('01');
select pg_temp.works('Alex saves their own member page with their places unchanged',
  format('select public.admin_save_member(%L, ''admin'', ''approved'', %L, false, ''{}'', null, ''{athlete}'')',
    pg_temp.id('01'), jsonb_build_array(
      jsonb_build_object('team_id', pg_temp.id('a1'), 'team_role', 'athlete'),
      jsonb_build_object('team_id', pg_temp.id('a2'), 'team_role', 'athlete', 'selection', 'touring'),
      jsonb_build_object('team_id', pg_temp.id('a9'), 'team_role', 'athlete'))));
select pg_temp.fails_with('Alex can''t leave a squad from their own member page',
  format('select public.admin_save_member(%L, ''admin'', ''approved'', %L, false, ''{}'', null, ''{athlete}'')',
    pg_temp.id('01'), jsonb_build_array(
      jsonb_build_object('team_id', pg_temp.id('a1'), 'team_role', 'athlete'),
      jsonb_build_object('team_id', pg_temp.id('a2'), 'team_role', 'athlete', 'selection', 'touring'))),
  'Another admin needs to change your own squads and teams as an athlete');
select pg_temp.fails_with('Alex can''t change their own selection from their member page',
  format('select public.admin_save_member(%L, ''admin'', ''approved'', %L, false, ''{}'', null, ''{athlete}'')',
    pg_temp.id('01'), jsonb_build_array(
      jsonb_build_object('team_id', pg_temp.id('a1'), 'team_role', 'athlete'),
      jsonb_build_object('team_id', pg_temp.id('a2'), 'team_role', 'athlete', 'selection', 'training_partner'),
      jsonb_build_object('team_id', pg_temp.id('a9'), 'team_role', 'athlete'))),
  'Another admin needs to change your own squads and teams as an athlete');
select pg_temp.ok('Alex is still in all three', pg_temp.in_team('a1', '01') = 'in' and pg_temp.in_team('a2', '01') = 'touring' and pg_temp.in_team('a9', '01') = 'in', true);
select pg_temp.works('Alex still saves Kai''s member page',
  format('select public.admin_save_member(%L, ''athlete'', ''approved'', %L)',
    pg_temp.id('32'), jsonb_build_array(
      jsonb_build_object('team_id', pg_temp.id('a1'), 'team_role', 'athlete'),
      jsonb_build_object('team_id', pg_temp.id('a2'), 'team_role', 'athlete', 'selection', 'touring'))));
select pg_temp.ok('Kai left the Next Squad', pg_temp.in_team('a9', '32') = 'out', true);
select pg_temp.as_member('02');
select pg_temp.works('Blair takes Alex out of the Next Squad',
  format('select public.admin_save_member(%L, ''admin'', ''approved'', %L, false, ''{}'', null, ''{athlete}'')',
    pg_temp.id('01'), jsonb_build_array(
      jsonb_build_object('team_id', pg_temp.id('a1'), 'team_role', 'athlete'),
      jsonb_build_object('team_id', pg_temp.id('a2'), 'team_role', 'athlete', 'selection', 'touring'))));
select pg_temp.ok('Alex left the Next Squad', pg_temp.in_team('a9', '01') = 'out', true);

-- ---------------------------------------------------------------------------
-- 3. Captains
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.fails_with('Alex can''t make themselves captain',
  format('select public.set_group_captains(%L, %L::uuid[], ''{}''::uuid[])', pg_temp.id('a2'), array[pg_temp.id('01')]),
  'Another admin or a coach needs to choose you as a captain');
select pg_temp.fails_with('nor with the older captain call',
  format('select public.set_group_captains(%L, %L::uuid, ''{}''::uuid[])', pg_temp.id('a2'), pg_temp.id('01')),
  'Another admin or a coach needs to choose you as a captain');
select pg_temp.works('Alex makes Jordan captain',
  format('select public.set_group_captains(%L, %L::uuid[], ''{}''::uuid[])', pg_temp.id('a2'), array[pg_temp.id('31')]));
select pg_temp.ok('Jordan is captain', pg_temp.captain_of('a2', '31') = 'captain', true);
select pg_temp.as_member('02');
select pg_temp.works('Blair makes Alex vice captain',
  format('select public.set_group_captains(%L, %L::uuid[], %L::uuid[])', pg_temp.id('a2'), array[pg_temp.id('31')], array[pg_temp.id('01')]));
select pg_temp.as_member('01');
select pg_temp.works('Alex saves captains with their own vice captaincy unchanged',
  format('select public.set_group_captains(%L, %L::uuid[], %L::uuid[])', pg_temp.id('a2'), array[pg_temp.id('31'), pg_temp.id('32')], array[pg_temp.id('01')]));
select pg_temp.ok('Kai is captain too', pg_temp.captain_of('a2', '32') = 'captain', true);
select pg_temp.fails_with('Alex can''t drop their own vice captaincy',
  format('select public.set_group_captains(%L, %L::uuid[], ''{}''::uuid[])', pg_temp.id('a2'), array[pg_temp.id('31'), pg_temp.id('32')]),
  'Another admin or a coach needs to choose you as a captain');
select pg_temp.ok('Alex is still vice captain', pg_temp.captain_of('a2', '01') = 'vice_captain', true);

select pg_temp.fails_with('Alex can''t make themselves a club captain',
  format('select public.admin_set_club_captains(%s, %L)', (select season from public.teams where id = pg_temp.id('a1')), array[pg_temp.id('01'), pg_temp.id('32')]),
  'Another admin needs to make you a club captain');
select pg_temp.works('Alex makes Kai a club captain',
  format('select public.admin_set_club_captains(%s, %L)', (select season from public.teams where id = pg_temp.id('a1')), array[pg_temp.id('32')]));
select pg_temp.ok('Alex is not a club captain', not exists (select 1 from public.club_captains where profile_id = pg_temp.id('01')), true);
select pg_temp.as_member('02');
select pg_temp.works('Blair makes Alex a club captain',
  format('select public.admin_set_club_captains(%s, %L)', (select season from public.teams where id = pg_temp.id('a1')), array[pg_temp.id('32'), pg_temp.id('01')]));
select pg_temp.as_member('01');
select pg_temp.works('Alex keeps the club captains as they are',
  format('select public.admin_set_club_captains(%s, %L)', (select season from public.teams where id = pg_temp.id('a1')), array[pg_temp.id('01'), pg_temp.id('32')]));
select pg_temp.fails_with('Alex can''t stop being a club captain',
  format('select public.admin_set_club_captains(%s, %L)', (select season from public.teams where id = pg_temp.id('a1')), array[pg_temp.id('32')]),
  'Another admin needs to make you a club captain');

-- ---------------------------------------------------------------------------
-- 4. Tours and playing up
-- ---------------------------------------------------------------------------
select pg_temp.fails_with('Alex can''t bring themselves in for a tour',
  format('select public.bring_in_for_tour(gen_random_uuid(), %L, %L)', pg_temp.id('a2'), pg_temp.id('01')),
  'Another admin or the head coach needs to bring you in for a tour');
select pg_temp.fails_with('Alex can''t take themselves off a tour',
  format('select public.take_off_tour(gen_random_uuid(), %L, %L)', pg_temp.id('a2'), pg_temp.id('01')),
  'Another admin or the head coach needs to take you off a tour');
select pg_temp.fails_with('Alex can''t mark themselves not touring',
  format('select public.set_not_touring(gen_random_uuid(), %L, %L, true)', pg_temp.id('a2'), pg_temp.id('01')),
  'Another admin or the head coach needs to mark whether you''re touring');
select pg_temp.fails_with('Alex can''t elevate themselves for a tour',
  format('select public.set_tour_elevated(gen_random_uuid(), %L, %L, true)', pg_temp.id('a2'), pg_temp.id('01')),
  'Another admin or the head coach needs to take you on a tour');
select pg_temp.fails_with('Alex can''t bring themselves in for a game',
  format('select public.bring_in_for_game(gen_random_uuid(), %L)', pg_temp.id('01')),
  'Another admin or the head coach needs to bring you in for a game');
select pg_temp.not_own_refusal('Alex bringing Kai in for a tour reaches the tour''s own checks',
  format('select public.bring_in_for_tour(gen_random_uuid(), %L, %L)', pg_temp.id('a2'), pg_temp.id('32')));
select pg_temp.not_own_refusal('Alex bringing Kai in for a game reaches the game''s own checks',
  format('select public.bring_in_for_game(gen_random_uuid(), %L)', pg_temp.id('32')));

insert into public.fixtures (playhq_game_id, playhq_team_id, team_id, team_name, opponent, starts_at, is_home)
values ('own1', 'pt1', pg_temp.id('a2'), 'Sample Team', 'Comets', now() - interval '3 days', true);
insert into public.play_ups (fixture_id, team_id, from_team_id, profile_id, state)
select f.id, pg_temp.id('a2'), pg_temp.id('a1'), p, 'in'
from public.fixtures f, unnest(array[pg_temp.id('01'), pg_temp.id('32')]) as p
where f.playhq_game_id = 'own1';
select pg_temp.as_member('01');
select pg_temp.fails_with('Alex can''t record their own game played up',
  format('select public.admin_set_play_up_played(%L, true)',
    (select id from public.play_ups where profile_id = pg_temp.id('01'))),
  'Another admin needs to record your own games played up');
select pg_temp.works('Alex records Kai''s game played up',
  format('select public.admin_set_play_up_played(%L, true)',
    (select id from public.play_ups where profile_id = pg_temp.id('32'))));
select pg_temp.ok('Kai''s is recorded, Alex''s is not',
  (select bool_and(played is not distinct from (profile_id = pg_temp.id('32')) or (profile_id = pg_temp.id('01') and played is null))
   from public.play_ups), true);
select pg_temp.as_member('02');
select pg_temp.works('Blair records Alex''s game played up',
  format('select public.admin_set_play_up_played(%L, true)',
    (select id from public.play_ups where profile_id = pg_temp.id('01'))));

-- ---------------------------------------------------------------------------
-- 5. Milestones and award shortlists
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.fails_with('Alex can''t add their own milestone',
  format('select public.admin_save_milestone(%L, ''games'', 100, %L, ''Sample Team'', ''100 games'', public.club_today(), true)',
    pg_temp.id('01'), pg_temp.id('a2')),
  'Another admin needs to approve or add your own milestones');
select pg_temp.fails_with('Alex can''t change their own milestone details',
  format('select public.admin_set_milestone_details(%L, 2010, 40)', pg_temp.id('01')),
  'Another admin needs to change your own milestone details');
select pg_temp.not_own_refusal('Alex changing Kai''s milestone details reaches the usual checks',
  format('select public.admin_set_milestone_details(%L, 2010, 40)', pg_temp.id('32')));
select pg_temp.as_member('02');
select pg_temp.not_own_refusal('Blair adding Alex''s milestone reaches the usual checks',
  format('select public.admin_save_milestone(%L, ''games'', 100, %L, ''Sample Team'', ''100 games'', public.club_today(), true)',
    pg_temp.id('01'), pg_temp.id('a2')));
select pg_temp.as_member('01');
select pg_temp.fails_with('Alex can''t take themselves off an award shortlist',
  format('select public.admin_set_award_nominee_removed(gen_random_uuid(), %L, %L, true)', pg_temp.id('a2'), pg_temp.id('01')),
  'Another admin needs to change whether you''re on the shortlist');
select pg_temp.not_own_refusal('Alex taking Kai off a shortlist reaches the award''s own checks',
  format('select public.admin_set_award_nominee_removed(gen_random_uuid(), %L, %L, true)', pg_temp.id('a2'), pg_temp.id('32')));

-- ---------------------------------------------------------------------------
-- 6. The old bodies can't be called from the app, and the new ones can.
-- ---------------------------------------------------------------------------
select pg_temp.ok(p.oid::regprocedure::text || ' is closed to the app', not has_function_privilege('authenticated', p.oid, 'execute'), true)
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname like '%\_before\_own\_record'
order by 1;
select pg_temp.ok('sixteen old bodies are kept',
  (select count(*) = 16 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname like '%\_before\_own\_record'), true);
select pg_temp.ok('the app runs save_attendance', has_function_privilege('authenticated', 'public.save_attendance(uuid, uuid, text, timestamptz, jsonb)', 'execute'), true);
select pg_temp.ok('signed-out visitors don''t', has_function_privilege('anon', 'public.save_attendance(uuid, uuid, text, timestamptz, jsonb)', 'execute'), false);
select pg_temp.ok('the app runs admin_save_member with its defaults',
  has_function_privilege('authenticated', 'public.admin_save_member(uuid, public.app_role, public.member_status, jsonb, boolean, uuid[], public.rejection_reason, public.app_role[], text)', 'execute'), true);
select pg_temp.ok('own_team_record is closed to the app', has_function_privilege('authenticated', 'public.own_team_record()', 'execute'), false);
