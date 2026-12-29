-- Tests for 20261227400000_proposed_teams.sql: a selector reads who signed
-- what for athletes they have signed for, by name and with no totals (SEL-26),
-- and a head coach sends an admin a proposed team that changes nothing until
-- the admin confirms it (SEL-27). Run on a fresh database with the migrations
-- and seed-members.sql loaded.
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
create or replace function pg_temp.round() returns uuid language sql as
$$ select id from public.selection_rounds where name = 'Team round' $$;
create or replace function pg_temp.set_feature(p_on boolean) returns void language sql as
$$ update public.club_settings set features = features || jsonb_build_object('selectionAssessments', p_on) where id $$;
create or replace function pg_temp.team() returns uuid language sql as
$$ select '00000000-0000-0000-0000-0000000000a2'::uuid $$;
create or replace function pg_temp.latest() returns uuid language sql as
$$ select id from public.team_proposals order by sent_at desc limit 1 $$;
create or replace function pg_temp.places(variadic p text[]) returns jsonb language sql as
$$ select jsonb_agg(jsonb_build_object('athlete_id', pg_temp.id(split_part(x, ':', 1)), 'selection', split_part(x, ':', 2))) from unnest(p) x $$;
create or replace function pg_temp.in_team() returns text language sql as
$$ select coalesce(string_agg(right(m.profile_id::text, 2) || ':' || m.selection, ',' order by m.profile_id), 'nobody')
   from public.team_members m where m.team_id = pg_temp.team() and m.team_role = 'athlete' $$;
create or replace function pg_temp.todos(n text, prefix text) returns text language sql as
$$ select coalesce(string_agg(t.title || ' > ' || t.href, ','), 'none') from public.member_todos(pg_temp.id(n)) t where t.todo_key like prefix || '%' $$;

-- 62 is the head coach's own child, and in the squad.
insert into auth.users (id, email, email_confirmed_at) values (pg_temp.id('62'), 'coachs.child@example.test', now());
update public.profiles set status = 'approved', full_name = 'Remy Coach', role = 'athlete', verified_at = now(),
  date_of_birth = public.club_today() - 365 * 15 where id = pg_temp.id('62');
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('11'), pg_temp.id('62'));
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000a1', pg_temp.id('62'), 'athlete');
insert into public.teams (id, name, kind, sort_order) values ('00000000-0000-0000-0000-0000000000a9', 'Another Team', 'team', 9);

select pg_temp.set_feature(true);
select pg_temp.as_member('01');
select pg_temp.works('an admin adds a set', $q$select public.admin_save_criteria_set(null, 'Team set', '{"groups": [{"key": "technical", "name": "Technical ability",
  "scale": ["Below standard", "Meets standard", "Exceeds standard"], "items": [{"key": "passing", "name": "Passing"}]}], "recommendations": ["Final team", "Not selected this time"]}'::jsonb, true, null)$q$);
select pg_temp.works('an admin opens a round', $q$select public.admin_open_selection_round('00000000-0000-0000-0000-0000000000a1', 'Team round',
  public.club_today() - 10, public.club_today() + 20, (select id from public.assessment_criteria_sets where name = 'Team set'), 1, 1)$q$);

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members can call ' || f, has_function_privilege('authenticated', 'public.' || f, 'execute'), true)
  || E'\n' || pg_temp.ok('signed-out visitors can''t call ' || f, has_function_privilege('anon', 'public.' || f, 'execute'), false)
from unnest(array['selection_round_signed(uuid)', 'selection_round_proposals(uuid)', 'propose_team(uuid, uuid, jsonb, jsonb)',
  'take_back_team_proposal(uuid)', 'admin_team_proposal(uuid)', 'admin_confirm_team_proposal(uuid, jsonb)',
  'admin_send_back_team_proposal(uuid)', 'my_selection_todos()']) f;
select pg_temp.ok('members can''t call member_todos_before_team_proposals',
  has_function_privilege('authenticated', 'public.member_todos_before_team_proposals(uuid, timestamptz)', 'execute'), false);
select pg_temp.ok('members have no direct access to ' || t, has_table_privilege('authenticated', 'public.' || t, 'select,insert,update,delete'), false)
from unnest(array['team_proposals', 'team_proposal_places']) t;

-- ---------------------------------------------------------------------------
-- What everyone signed
-- ---------------------------------------------------------------------------
select pg_temp.as_member(n) || pg_temp.fails(who || ' can''t read what everyone signed', $q$select public.selection_round_signed(pg_temp.round())$q$)
from (values ('01', 'an admin who isn''t a selector'), ('13', 'the manager'), ('23', 'the committee'), ('31', 'an athlete'), ('41', 'a parent')) v(n, who);

select pg_temp.as_member('11');
select pg_temp.eq('nothing before the member signs', public.selection_round_signed(pg_temp.round())::text, '[]');
select pg_temp.works('the head coach signs for Kai',
  $q$select public.save_assessment_summary(pg_temp.round(), pg_temp.id('32'), '[{"item_key": "passing", "rating": 2}]', 'Final team', 'SECRET-strengths', 'SECRET-priorities', 'SECRET-comments', true)$q$);
select pg_temp.works('and only drafts one for Jordan',
  $q$select public.save_assessment_summary(pg_temp.round(), pg_temp.id('31'), '[{"item_key": "passing", "rating": 2}]', 'Final team', '', '', '', false)$q$);
select pg_temp.as_member('42');
select pg_temp.works('another selector signs for Kai',
  $q$select public.save_assessment_summary(pg_temp.round(), pg_temp.id('32'), '[{"item_key": "passing", "rating": 1}]', 'Not selected this time', 'SECRET-other', '', '', true)$q$);
select pg_temp.as_member('11');
select pg_temp.eq('only the athlete the member signed for is listed',
  (select string_agg(x ->> 'name', ',') from jsonb_array_elements(public.selection_round_signed(pg_temp.round())) x), 'Kai Senior');
select pg_temp.eq('each selector''s recommendation is by name, the member''s own first',
  (select string_agg((s ->> 'name') || ': ' || (s ->> 'recommendation') || case when (s ->> 'mine')::boolean then ' (mine)' else '' end, ', ')
   from jsonb_array_elements(public.selection_round_signed(pg_temp.round()) -> 0 -> 'signed') s),
  (select 'Casey Coach: Final team (mine), ' || public.member_display_name(pg_temp.id('42')) || ': Not selected this time'));
select pg_temp.ok('with no words, steps, counts or totals',
  public.selection_round_signed(pg_temp.round())::text ~ 'SECRET|rating|count|total|passing', false);
select pg_temp.eq('nothing else is in it', (select string_agg(k, ',' order by k) from jsonb_object_keys(public.selection_round_signed(pg_temp.round()) -> 0) k), 'athlete_id,name,signed');
select pg_temp.works('the head coach signs for Jordan, an under 18',
  $q$select public.save_assessment_summary(pg_temp.round(), pg_temp.id('31'), '[{"item_key": "passing", "rating": 2}]', 'Final team', '', '', '', true)$q$);
delete from public.record_access_log where subject_id = pg_temp.id('31');
select public.selection_round_signed(pg_temp.round()) is not null as looked;
select pg_temp.ok('looking is kept in an under 18''s record views',
  exists (select 1 from public.record_access_log where subject_id = pg_temp.id('31') and viewer_id = pg_temp.id('11') and kind = 'assessment'), true);

-- ---------------------------------------------------------------------------
-- Proposing a team
-- ---------------------------------------------------------------------------
select pg_temp.as_member(n) || pg_temp.fails(who || ' can''t propose a team', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring'))$q$)
  || E'\n' || pg_temp.fails(who || ' can''t read the head coach''s proposals', $q$select public.selection_round_proposals(pg_temp.round())$q$)
from (values ('01', 'an admin'), ('42', 'a selector who isn''t the head coach'), ('13', 'the manager'), ('31', 'an athlete'), ('41', 'a parent')) v(n, who);
select pg_temp.as_member('11');
select pg_temp.eq('the head coach sees the squad and its teams, with nothing sent',
  public.selection_round_proposals(pg_temp.round())::text, jsonb_build_array(
    jsonb_build_object('team_id', '00000000-0000-0000-0000-0000000000a1', 'team_name', 'Sample Squad', 'kind', 'squad', 'proposal', null),
    jsonb_build_object('team_id', pg_temp.team(), 'team_name', 'Sample Team', 'kind', 'team', 'proposal', null))::text);
select pg_temp.fails('an empty team is refused', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), '[]')$q$);
select pg_temp.fails('a team outside the squad is refused', $q$select public.propose_team(pg_temp.round(), '00000000-0000-0000-0000-0000000000a9', pg_temp.places('32:touring'))$q$);
select pg_temp.fails('a training partner in the squad itself is refused', $q$select public.propose_team(pg_temp.round(), '00000000-0000-0000-0000-0000000000a1', pg_temp.places('32:training_partner'))$q$);
select pg_temp.fails('an unknown place is refused', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:captain'))$q$);
select pg_temp.fails('one athlete twice is refused', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring', '32:training_partner'))$q$);
select pg_temp.fails('their own child is refused', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring', '62:touring'))$q$);
select pg_temp.fails('someone who isn''t an athlete in the round is refused', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('13:touring'))$q$);
select pg_temp.eq('refused proposals leave nothing', (select count(*)::text from public.team_proposals), '0');

select pg_temp.eq('Jordan is in the team before', pg_temp.in_team(), '31:touring');
select pg_temp.works('the head coach sends a team', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring'))$q$);
select pg_temp.works('and sends it again, changed', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring', '31:training_partner'))$q$);
select pg_temp.eq('one waits, and the first is kept as replaced',
  (select string_agg(status, ',' order by sent_at) from public.team_proposals), 'replaced,sent');
select pg_temp.eq('the team hasn''t changed', pg_temp.in_team(), '31:touring');
select pg_temp.eq(who || ' is told nothing', pg_temp.todos(n, 'team-proposal') || pg_temp.todos(n, 'selector-agree'), 'nonenone')
from (values ('31', 'an athlete in it'), ('41', 'a parent'), ('13', 'the manager'), ('11', 'the head coach')) v(n, who);
select pg_temp.ok('another selector is only asked whether they agree (SEL-33)',
  pg_temp.todos('42', 'team-proposal') = 'none' and pg_temp.todos('42', 'selector-agree') like 'Say whether you agree: Sample Team%', true);
select pg_temp.eq('an admin has a to-do that opens the team', pg_temp.todos('01', 'team-proposal'),
  'Check a proposed team: Sample Team > /admin/team/' || pg_temp.team());

-- ---------------------------------------------------------------------------
-- The admin's side
-- ---------------------------------------------------------------------------
select pg_temp.as_member(n) || pg_temp.fails(who || ' can''t read it as an admin', $q$select public.admin_team_proposal(pg_temp.team())$q$)
  || E'\n' || pg_temp.fails(who || ' can''t confirm it', $q$select public.admin_confirm_team_proposal(pg_temp.latest(), '[]')$q$)
  || E'\n' || pg_temp.fails(who || ' can''t send it back', $q$select public.admin_send_back_team_proposal(pg_temp.latest())$q$)
from (values ('11', 'the head coach'), ('13', 'the manager'), ('23', 'the committee'), ('31', 'an athlete'), ('41', 'a parent')) v(n, who);
select pg_temp.as_member('01');
select pg_temp.eq('the admin sees who sent it, from which round',
  (select (x ->> 'sent_by_name') || ', ' || (x ->> 'round_name') from public.admin_team_proposal(pg_temp.team()) x), 'Casey Coach, Team round');
select pg_temp.eq('names and places only',
  (select string_agg(k, ',' order by k) from jsonb_object_keys(public.admin_team_proposal(pg_temp.team()) -> 'places' -> 0) k), 'athlete_id,selection');
select pg_temp.eq('the head coach''s own child is left to the admin',
  public.admin_team_proposal(pg_temp.team()) -> 'left_to_you' -> 0 ->> 'name', 'Remy Coach');
select pg_temp.ok('nothing a selector wrote', public.admin_team_proposal(pg_temp.team())::text ~ 'SECRET|recommendation|rating', false);

select pg_temp.works('the admin sends it back', $q$select public.admin_send_back_team_proposal(pg_temp.latest())$q$);
select pg_temp.eq('the team still hasn''t changed', pg_temp.in_team(), '31:touring');
select pg_temp.eq('the admin''s to-do goes', pg_temp.todos('01', 'team-proposal'), 'none');
select pg_temp.eq('the head coach has one that opens it', pg_temp.todos('11', 'team-proposal'),
  'What you proposed came back: Sample Team > /assessments/propose?round=' || pg_temp.round() || '&team=' || pg_temp.team());
select pg_temp.fails('it can''t be confirmed after that', $q$select public.admin_confirm_team_proposal((select id from public.team_proposals where status = 'sent_back'), '[]')$q$);

select pg_temp.as_member('11');
select pg_temp.works('sent once more', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring', '31:training_partner'))$q$);
select pg_temp.eq('which clears the head coach''s to-do', pg_temp.todos('11', 'team-proposal'), 'none');
select pg_temp.works('and taken back', $q$select public.take_back_team_proposal(pg_temp.latest())$q$);
select pg_temp.fails('twice is refused', $q$select public.take_back_team_proposal(pg_temp.latest())$q$);
select pg_temp.as_member('01');
select pg_temp.ok('nothing waits for the admin then', public.admin_team_proposal(pg_temp.team()) is null, true);
select pg_temp.as_member('11');
select pg_temp.works('sent for the last time', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring', '31:training_partner'))$q$);

select pg_temp.as_member('01');
select pg_temp.fails('a team that can''t be saved leaves it waiting',
  $q$select public.admin_confirm_team_proposal(pg_temp.latest(), jsonb_build_array(jsonb_build_object('profile_id', pg_temp.id('23'), 'selection', 'touring')))$q$);
select pg_temp.eq('still waiting', (select status from public.team_proposals where id = pg_temp.latest()), 'sent');
select pg_temp.works('the admin confirms it', $q$select public.admin_confirm_team_proposal(pg_temp.latest(), jsonb_build_array(
  jsonb_build_object('profile_id', pg_temp.id('32'), 'team_role', 'athlete', 'selection', 'touring'),
  jsonb_build_object('profile_id', pg_temp.id('31'), 'team_role', 'athlete', 'selection', 'training_partner'),
  jsonb_build_object('profile_id', pg_temp.id('11'), 'team_role', 'coach', 'coach_title', 'head_coach')))$q$);
select pg_temp.eq('now the team changes', pg_temp.in_team(), '31:training_partner,32:touring');
select pg_temp.eq('who confirmed it is kept, unchanged',
  (select status || ', ' || answered_by_name || ', ' || changed from public.team_proposals where id = pg_temp.latest()), 'confirmed, Alex Admin, false');
select pg_temp.as_member('11');
select pg_temp.eq('the head coach sees it was confirmed',
  public.selection_round_proposals(pg_temp.round()) -> 1 -> 'proposal' ->> 'status', 'confirmed');
select pg_temp.works('another is sent', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring'))$q$);
select pg_temp.as_member('01');
select pg_temp.works('and confirmed with a place changed', $q$select public.admin_confirm_team_proposal(pg_temp.latest(), jsonb_build_array(
  jsonb_build_object('profile_id', pg_temp.id('32'), 'team_role', 'athlete', 'selection', 'training_partner')))$q$);
select pg_temp.ok('which is kept too', (select changed from public.team_proposals where id = pg_temp.latest()), true);

-- ---------------------------------------------------------------------------
-- Closed rounds, the switch, and deleting
-- ---------------------------------------------------------------------------
select pg_temp.ok('a round a team was proposed from can''t be deleted', public.selection_round_has_assessments(pg_temp.round()), true);
update public.selection_rounds set closed_at = now() where id = pg_temp.round();
select pg_temp.as_member('11');
select pg_temp.fails('a closed round takes no proposal', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring'))$q$);
update public.selection_rounds set closed_at = null where id = pg_temp.round();
select pg_temp.works('(sent again)', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring'))$q$);
select pg_temp.set_feature(false);
select pg_temp.fails('with the switch off nobody proposes', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring'))$q$);
select pg_temp.fails('or reads what everyone signed', $q$select public.selection_round_signed(pg_temp.round())$q$);
select pg_temp.as_member('01');
select pg_temp.ok('and the admin is shown none', public.admin_team_proposal(pg_temp.team()) is null, true);
select pg_temp.eq('or asked', pg_temp.todos('01', 'team-proposal'), 'none');
