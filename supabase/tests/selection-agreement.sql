-- Tests for 20261228100000_selector_agreement.sql: each selector says whether
-- they agree with a proposed squad or team (SEL-33), and the round's auditors
-- compare it, and what athletes were told, with what was signed (SEL-34).
-- Run on a fresh database with the migrations and seed-members.sql loaded.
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
create or replace function pg_temp.team() returns uuid language sql as
$$ select '00000000-0000-0000-0000-0000000000a2'::uuid $$;
create or replace function pg_temp.latest() returns uuid language sql as
$$ select id from public.team_proposals order by sent_at desc limit 1 $$;
create or replace function pg_temp.places(variadic p text[]) returns jsonb language sql as
$$ select jsonb_agg(jsonb_build_object('athlete_id', pg_temp.id(split_part(x, ':', 1)), 'selection', split_part(x, ':', 2))) from unnest(p) x $$;
create or replace function pg_temp.todos(n text, prefix text) returns text language sql as
$$ select coalesce(string_agg(t.title || ' > ' || t.href, ','), 'none') from public.member_todos(pg_temp.id(n)) t where t.todo_key like prefix || '%' $$;
create or replace function pg_temp.signs(n text, athletes text[], rec text) returns text language plpgsql as
$$ declare a text; begin
  perform pg_temp.as_member(n);
  foreach a in array athletes loop
    perform public.save_assessment_summary(pg_temp.round(), pg_temp.id(a), '[{"item_key": "passing", "rating": 2}]', rec, 'SECRET-strengths', '', '', true);
  end loop; return 'signed'; end $$;
-- What a member is shown of the first proposal: "Name: place".
create or replace function pg_temp.shown() returns text language sql as
$$ select coalesce(string_agg((a ->> 'name') || ': ' || coalesce(a ->> 'place', case when (a ->> 'left_to_admin')::boolean then 'left to admin' else 'none' end), ', '), 'nothing')
   from jsonb_array_elements(public.selector_round_proposals(pg_temp.round()) -> 'proposals' -> 0 -> 'athletes') a $$;
create or replace function pg_temp.answers() returns text language sql as
$$ select string_agg((s ->> 'name') || ': ' || case when (s ->> 'proposed')::boolean then 'proposed' else coalesce(s ->> 'agrees', 'waiting') end
     || coalesce(' (' || (s ->> 'reason') || ')', ''), ', ' order by s ->> 'name')
   from jsonb_array_elements(public.team_proposal_answers_for(pg_temp.latest()) -> 'selectors') s $$;
create or replace function pg_temp.outcome() returns jsonb language sql as
$$ select x from jsonb_array_elements(public.admin_selection_season_outcomes((select season from public.selection_rounds where id = pg_temp.round()))) x
   where x ->> 'round_id' = pg_temp.round()::text $$;

-- 62 is the head coach's own child, 63 the other selector's, 71 an auditor
-- and 63's other parent. All in the squad but 71.
insert into auth.users (id, email, email_confirmed_at) values
  (pg_temp.id('62'), 'coachs.child@example.test', now()), (pg_temp.id('63'), 'selectors.child@example.test', now()),
  (pg_temp.id('71'), 'auditor@example.test', now());
update public.profiles set status = 'approved', full_name = case id when pg_temp.id('62') then 'Remy Coach' else 'Sasha Selector' end,
  role = 'athlete', verified_at = now(), date_of_birth = public.club_today() - 365 * 15 where id in (pg_temp.id('62'), pg_temp.id('63'));
update public.profiles set status = 'approved', full_name = 'Ari Auditor', role = 'committee', wwcc_number = 'WWC0071',
  wwcc_expires_on = public.club_today() + 400, verified_at = now() where id = pg_temp.id('71');
insert into public.guardianships (guardian_id, athlete_id) values
  (pg_temp.id('11'), pg_temp.id('62')), (pg_temp.id('42'), pg_temp.id('63')), (pg_temp.id('71'), pg_temp.id('63'));
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000a1', pg_temp.id('62'), 'athlete'), ('00000000-0000-0000-0000-0000000000a1', pg_temp.id('63'), 'athlete');

update public.club_settings set features = features || '{"selectionAssessments": true}' where id;
select pg_temp.as_member('01');
select pg_temp.works('an admin adds a set', $q$select public.admin_save_criteria_set(null, 'Team set', '{"groups": [{"key": "technical", "name": "Technical ability",
  "scale": ["Below standard", "Meets standard", "Exceeds standard"], "items": [{"key": "passing", "name": "Passing"}]}], "recommendations": ["Final team", "Not selected this time"]}'::jsonb, true, null)$q$);
select pg_temp.works('opens a round', $q$select public.admin_open_selection_round('00000000-0000-0000-0000-0000000000a1', 'Team round',
  public.club_today() - 10, public.club_today() + 20, (select id from public.assessment_criteria_sets where name = 'Team set'), 1, 1)$q$);
select pg_temp.works('and adds an auditor', $q$select public.admin_add_selection_auditor(pg_temp.round(), pg_temp.id('71'))$q$);
select pg_temp.works('and another admin as a third selector', $q$select public.admin_add_selection_panel_member(pg_temp.round(), pg_temp.id('01'))$q$);

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members can call ' || f, has_function_privilege('authenticated', 'public.' || f, 'execute'), true)
  || E'\n' || pg_temp.ok('signed-out visitors can''t call ' || f, has_function_privilege('anon', 'public.' || f, 'execute'), false)
from unnest(array['selector_round_proposals(uuid)', 'answer_team_proposal(uuid, boolean, text)', 'team_proposal_answers_for(uuid)',
  'selection_round_ready_to_sign(uuid)', 'auditor_round_proposals(uuid)', 'auditor_athlete_places(uuid, uuid)', 'sign_off_selection_round(uuid, text, text, boolean, boolean)']) f;
select pg_temp.ok('members can''t call ' || f, has_function_privilege('authenticated', 'public.' || f, 'execute'), false)
from unnest(array['team_proposal_audit(uuid)', 'team_proposal_audited_first(uuid)', 'team_proposal_selectors(uuid)', 'team_proposal_agreement(uuid)', 'team_proposal_named_answers(uuid)', 'selection_left_to_sign(uuid)', 'keep_confirmed_places()']) f;
select pg_temp.ok('members have no direct access to ' || t, has_table_privilege('authenticated', 'public.' || t, 'select,insert,update,delete'), false)
from unnest(array['team_proposal_answers', 'team_proposal_confirmed_places']) t;

-- Remy (62) is the head coach's child; Jordan (31) and Sasha (63) are the
-- children of the second selector, Morgan (42).
select pg_temp.signs('11', array['31', '32', '63'], 'Final team');
select pg_temp.signs('42', array['32'], 'Not selected this time');
select pg_temp.as_member('11');
select pg_temp.works('the head coach proposes a team', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring', '31:training_partner'))$q$);

select pg_temp.as_member(n) || pg_temp.fails(who || ' can''t read it as a selector', $q$select public.selector_round_proposals(pg_temp.round())$q$)
  || E'\n' || pg_temp.fails(who || ' can''t say they agree', $q$select public.answer_team_proposal(pg_temp.latest(), true)$q$)
  || E'\n' || pg_temp.eq(who || ' isn''t asked', pg_temp.todos(n, 'selector-agree'), 'none')
from (values ('02', 'an admin who isn''t a selector'), ('13', 'the manager'), ('14', 'the physio'), ('71', 'the auditor'), ('23', 'the committee'), ('31', 'an athlete'), ('41', 'a parent')) v(n, who);
select pg_temp.as_member(n) || pg_temp.fails(who || ' can''t see who agrees', $q$select public.team_proposal_answers_for(pg_temp.latest())$q$)
from (values ('42', 'another selector'), ('13', 'the manager'), ('14', 'the physio'), ('23', 'the committee'), ('31', 'an athlete'), ('41', 'a parent')) v(n, who);

-- ---------------------------------------------------------------------------
-- A selector, once they have signed for everyone (SEL-33)
-- ---------------------------------------------------------------------------
select pg_temp.eq('each other selector has a to-do that opens it', pg_temp.todos('42', 'selector-agree'),
  'Say whether you agree: Sample Team > /assessments/agree?round=' || pg_temp.round() || '&team=' || pg_temp.team());
select pg_temp.eq('the head coach who sent it has none', pg_temp.todos('11', 'selector-agree'), 'none');
select pg_temp.as_member('42');
select pg_temp.eq('one still to sign', public.selector_round_proposals(pg_temp.round()) ->> 'left_to_sign', '1');
select pg_temp.eq('so nobody''s place is shown', pg_temp.shown(), 'nothing');
select pg_temp.fails('and they can''t answer yet', $q$select public.answer_team_proposal(pg_temp.latest(), true)$q$);
select pg_temp.signs('42', array['62'], 'Final team');
select pg_temp.eq('signed for everyone, they see who was given a place, never their own children', pg_temp.shown(),
  'Kai Senior: touring, Remy Coach: left to admin');
select pg_temp.eq('and that some are left out, not who or what place', public.selector_round_proposals(pg_temp.round()) ->> 'hidden', '2');
select pg_temp.ok('their children are nowhere in it', public.selector_round_proposals(pg_temp.round())::text ~ 'Jordan|Sasha|000031|000063', false);
select pg_temp.ok('looking is kept in an under 18''s record views',
  exists (select 1 from public.record_access_log where subject_id = pg_temp.id('62') and viewer_id = pg_temp.id('42') and kind = 'assessment'), true);
select pg_temp.fails('an answer is needed', $q$select public.answer_team_proposal(pg_temp.latest(), null)$q$);
select pg_temp.fails('a disagreement needs a reason', $q$select public.answer_team_proposal(pg_temp.latest(), false, '  ')$q$);
select pg_temp.fails('a long reason is refused', $q$select public.answer_team_proposal(pg_temp.latest(), false, repeat('a', 501))$q$);
select pg_temp.eq('refused answers leave nothing', (select count(*)::text from public.team_proposal_answers), '0');
select pg_temp.works('they don''t agree', $q$select public.answer_team_proposal(pg_temp.latest(), false, 'SECRET-reason about Sasha Selector')$q$);
select pg_temp.eq('their to-do goes', pg_temp.todos('42', 'selector-agree'), 'none');
select pg_temp.eq('they see their own answer', public.selector_round_proposals(pg_temp.round()) -> 'proposals' -> 0 -> 'my_answer' ->> 'reason', 'SECRET-reason about Sasha Selector');

select pg_temp.as_member('11');
select pg_temp.fails('the head coach can''t agree with themselves', $q$select public.answer_team_proposal(pg_temp.latest(), true)$q$);
select pg_temp.eq('the head coach isn''t told where the audit stands', public.team_proposal_answers_for(pg_temp.latest()) ->> 'audit', null);
select pg_temp.eq('the head coach reads who said what, and who hasn''t', pg_temp.answers(),
  'Alex Admin: waiting, Casey Coach: proposed, Morgan Coach-Parent: false (SECRET-reason about Sasha Selector)');
select pg_temp.as_member('71');
select pg_temp.eq('an auditor doesn''t read a reason that names their own child', pg_temp.answers(),
  'Alex Admin: waiting, Casey Coach: proposed, Morgan Coach-Parent: false');
select pg_temp.as_member('02');
select pg_temp.eq('an admin gets counts only', public.team_proposal_answers_for(pg_temp.latest())::text,
  '{"audit": {"raised": 0, "signed": 0, "auditors": 1}, "agreement": {"agreed": 1, "waiting": 1, "disagreed": 1}, "selectors": null}');
select pg_temp.as_member('42');
select pg_temp.works('they change their mind after the meeting', $q$select public.answer_team_proposal(pg_temp.latest(), true, 'Not kept')$q$);
select pg_temp.eq('both answers are kept, the newer one counts',
  (select string_agg(agrees::text || case when replaced_at is null then '' else ' (replaced)' end || coalesce(' ' || left(reason, 6), ''), ', ' order by answered_at) from public.team_proposal_answers),
  'false (replaced) SECRET, true');

-- Sent again, everyone is asked again.
select pg_temp.as_member('11');
select pg_temp.works('the head coach sends it again, changed', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring'))$q$);
select pg_temp.eq('and the selectors are asked again', left(pg_temp.todos('42', 'selector-agree'), 34), 'Say whether you agree: Sample Team');
select pg_temp.as_member('42');
select pg_temp.fails('an answer to the old one is refused', $q$select public.answer_team_proposal((select id from public.team_proposals where status = 'replaced' limit 1), true)$q$);
select pg_temp.works('they don''t agree with the new one', $q$select public.answer_team_proposal(pg_temp.latest(), false, 'SECRET-second')$q$);

-- Taken off the panel, their answer still counts: it can't be made to go away.
select pg_temp.as_member('02');
select pg_temp.works('an admin takes that selector off', $q$select public.admin_remove_selection_panel_member(pg_temp.round(), pg_temp.id('42'))$q$);
select pg_temp.eq('the disagreement still counts', public.team_proposal_answers_for(pg_temp.latest()) -> 'agreement' ->> 'disagreed', '1');
select pg_temp.as_member('42');
select pg_temp.fails('and they can''t answer now', $q$select public.answer_team_proposal(pg_temp.latest(), true)$q$);

-- ---------------------------------------------------------------------------
-- The auditor compares (SEL-34)
-- ---------------------------------------------------------------------------
select pg_temp.as_member(n) || pg_temp.fails(who || ' can''t compare as an auditor', $q$select public.auditor_round_proposals(pg_temp.round())$q$)
  || E'\n' || pg_temp.fails(who || ' can''t read an athlete''s places', $q$select public.auditor_athlete_places(pg_temp.round(), pg_temp.id('32'))$q$)
from (values ('01', 'an admin'), ('11', 'the head coach'), ('42', 'a selector'), ('13', 'the manager'), ('23', 'the rest of the committee'), ('31', 'an athlete'), ('41', 'a parent')) v(n, who);
select pg_temp.as_member('71');
select pg_temp.eq('the auditor is asked to sign off as soon as something is proposed, with the round still running',
  left(pg_temp.todos('71', 'selection-sign-off'), 19), 'Sign off your audit');
select pg_temp.ok('and can', public.selection_round_ready_to_sign(pg_temp.round()), true);
select pg_temp.works('with an older app, which asks neither question', $q$select public.sign_off_selection_round(p_round_id => pg_temp.round(), p_finding => 'follow_up', p_note => 'One observation has no date')$q$);
select pg_temp.eq('so neither is answered', (select coalesce(feedback_fits::text, 'null') || ',' || coalesce(team_fits::text, 'null') from public.selection_round_findings), 'null,null');
select pg_temp.eq('and has nothing to do', pg_temp.todos('71', 'selection-sign-off'), 'none');
select pg_temp.as_member('02');
select pg_temp.eq('an admin is told it is signed, with something open', public.team_proposal_answers_for(pg_temp.latest()) ->> 'audit', '{"raised": 1, "signed": 1, "auditors": 1}');
select pg_temp.as_member('11');
select pg_temp.works('the head coach sends a changed team', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring'))$q$);
select pg_temp.as_member('02');
select pg_temp.eq('a sign-off from before it doesn''t cover it', public.team_proposal_answers_for(pg_temp.latest()) ->> 'audit', '{"raised": 0, "signed": 0, "auditors": 1}');
select pg_temp.eq('so the auditor is asked again', left(pg_temp.todos('71', 'selection-sign-off'), 19), 'Sign off your audit');
select pg_temp.as_member('02');
select pg_temp.works('the admin puts the selector back on', $q$select public.admin_add_selection_panel_member(pg_temp.round(), pg_temp.id('42'))$q$);
select pg_temp.as_member('42');
select pg_temp.works('who still doesn''t agree', $q$select public.answer_team_proposal(pg_temp.latest(), false, 'SECRET-third')$q$);

select pg_temp.as_member('02');
select pg_temp.works('an admin can confirm it with a change, before the auditor and whoever hasn''t agreed', $q$select public.admin_confirm_team_proposal(pg_temp.latest(), jsonb_build_array(
  jsonb_build_object('profile_id', pg_temp.id('31'), 'team_role', 'athlete', 'selection', 'training_partner'),
  jsonb_build_object('profile_id', pg_temp.id('32'), 'team_role', 'athlete', 'selection', 'touring')))$q$);
select pg_temp.eq('and the report says it wasn''t signed off first', pg_temp.outcome() -> 'proposals' -> 0 ->> 'audited_first', 'false');
select pg_temp.eq('the places as confirmed are kept',
  (select string_agg(right(athlete_id::text, 2) || ':' || selection, ',' order by athlete_id) from public.team_proposal_confirmed_places), '31:training_partner,32:touring');
update public.selection_rounds set starts_on = public.club_today() - 20, ends_on = public.club_today() - 1 where id = pg_temp.round();
select pg_temp.eq('the auditor is still asked once the round is over', left(pg_temp.todos('71', 'selection-sign-off'), 19), 'Sign off your audit');
select pg_temp.eq('nobody is asked to agree any more', pg_temp.todos('01', 'selector-agree'), 'none');
select pg_temp.as_member('01');
select pg_temp.signs('01', array['31', '32', '62', '63'], 'Final team');
select pg_temp.fails('and it is too late to', $q$select public.answer_team_proposal(pg_temp.latest(), true)$q$);

select pg_temp.as_member('71');
select pg_temp.eq('the auditor sees every proposal, newest first, and where each stands',
  (select string_agg((x ->> 'status') || case when (x ->> 'latest')::boolean then ' latest' else '' end, ', ') from jsonb_array_elements(public.auditor_round_proposals(pg_temp.round())) x),
  'confirmed latest, replaced, replaced');
select pg_temp.eq('each athlete''s place and confirmed place, never their own child''s',
  (select string_agg((a ->> 'name') || ': ' || coalesce(a ->> 'place', 'none') || ' > ' || coalesce(a ->> 'confirmed_place', 'none'), ', ')
   from jsonb_array_elements(public.auditor_round_proposals(pg_temp.round()) -> 0 -> 'athletes') a),
  'Jordan Junior: none > training_partner, Kai Senior: touring > touring, Remy Coach: none > none');
select pg_temp.eq('beside what each selector recommended',
  (select string_agg((s ->> 'name') || ': ' || (s ->> 'recommendation'), ', ')
   from jsonb_array_elements(public.auditor_round_proposals(pg_temp.round()) -> 0 -> 'athletes') a, jsonb_array_elements(a -> 'signed') s where a ->> 'name' = 'Kai Senior'),
  'Alex Admin: Final team, Casey Coach: Final team, Morgan Coach-Parent: Not selected this time');
select pg_temp.eq('one athlete''s places', public.auditor_athlete_places(pg_temp.round(), pg_temp.id('31'))::text,
  '[{"kind": "team", "place": null, "status": "confirmed", "differs": true, "team_name": "Sample Team", "places_kept": true, "confirmed_place": "training_partner", "difference_reason": null}]');
select pg_temp.fails('never their own child''s', $q$select public.auditor_athlete_places(pg_temp.round(), pg_temp.id('63'))$q$);

select pg_temp.fails('something that didn''t fit isn''t No concerns', $q$select public.sign_off_selection_round(pg_temp.round(), 'no_concerns', null, true, false)$q$);
select pg_temp.fails('and needs a note', $q$select public.sign_off_selection_round(pg_temp.round(), 'follow_up', null, true, false)$q$);
select pg_temp.works('the auditor signs off with both answers', $q$select public.sign_off_selection_round(pg_temp.round(), 'follow_up', 'One place changed with no reason given', true, false)$q$);
select pg_temp.eq('which clears their to-do', pg_temp.todos('71', 'selection-sign-off'), 'none');
select pg_temp.eq('and are read back', (public.selection_round_findings_list(pg_temp.round()) -> 0 ->> 'feedback_fits') || ',' || (public.selection_round_findings_list(pg_temp.round()) -> 0 ->> 'team_fits'), 'true,false');

-- ---------------------------------------------------------------------------
-- The committee's report
-- ---------------------------------------------------------------------------
select pg_temp.as_member('02');
select pg_temp.eq('the report has how many agreed', pg_temp.outcome() -> 'proposals' -> 0 -> 'agreement' ->> 'agreed', '1');
select pg_temp.eq('how many didn''t, and how many never answered',
  (pg_temp.outcome() -> 'proposals' -> 0 -> 'agreement' ->> 'disagreed') || ',' || (pg_temp.outcome() -> 'proposals' -> 0 -> 'agreement' ->> 'waiting'), '1,1');
select pg_temp.eq('and the auditor''s answers', (pg_temp.outcome() -> 'findings' -> 0 ->> 'feedback_fits') || ',' || (pg_temp.outcome() -> 'findings' -> 0 ->> 'team_fits'), 'true,false');
select pg_temp.ok('with no selector or athlete named, and no reason', pg_temp.outcome()::text ~ 'SECRET|Morgan|Kai|Jordan|Remy|Sasha', false);
select pg_temp.as_member('11');
select pg_temp.works('the head coach proposes who stays in the squad', $q$select public.propose_team(pg_temp.round(), '00000000-0000-0000-0000-0000000000a1', pg_temp.places('31:touring', '32:touring', '63:touring'))$q$);
select pg_temp.as_member('71');
select pg_temp.works('the auditor signs that off', $q$select public.sign_off_selection_round(pg_temp.round(), 'no_concerns', null, true, true)$q$);
select pg_temp.as_member('02');
select pg_temp.works('and then an admin confirms it', $q$select public.admin_cut_squad('00000000-0000-0000-0000-0000000000a1', '{}', pg_temp.latest())$q$);
select pg_temp.eq('so that one was signed off first', (select x ->> 'audited_first' from jsonb_array_elements(pg_temp.outcome() -> 'proposals') x where x ->> 'kind' = 'squad'), 'true');
update public.team_proposals set asks_selectors = false where true;
select pg_temp.eq('one from before the selectors were asked says so', pg_temp.outcome() -> 'proposals' -> 0 ->> 'agreement', null);

update public.club_settings set features = features || '{"selectionAssessments": false}' where id;
select pg_temp.fails('with the switch off an admin sees nothing', $q$select public.team_proposal_answers_for(pg_temp.latest())$q$);
select pg_temp.as_member('11');
select pg_temp.fails('nor does a selector', $q$select public.selector_round_proposals(pg_temp.round())$q$);
select pg_temp.as_member('71');
select pg_temp.fails('nor an auditor', $q$select public.auditor_round_proposals(pg_temp.round())$q$);
