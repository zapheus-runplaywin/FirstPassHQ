-- Where no other selector agrees with the head coach about an athlete, in
-- either direction (SEL-36): the head coach says why, the round's auditors
-- read it, the committee gets a count, and nobody else is told.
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

-- Who differs in the last proposal, as its auditor reads it: "Name: reason".
create or replace function pg_temp.differ() returns text language sql as
$$ select coalesce(string_agg((a ->> 'name') || ': ' || coalesce(a ->> 'difference_reason', 'no reason'), ', '), 'nobody')
   from jsonb_array_elements(public.auditor_round_proposals(pg_temp.round()) -> 0 -> 'athletes') a where (a ->> 'differs')::boolean $$;
create or replace function pg_temp.why(variadic p text[]) returns jsonb language sql as
$$ select coalesce(jsonb_agg(jsonb_build_object('athlete_id', pg_temp.id(split_part(x, ':', 1)), 'reason', split_part(x, ':', 2))), '[]'::jsonb) from unnest(p) x $$;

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
  "scale": ["Below standard", "Meets standard", "Exceeds standard"], "items": [{"key": "passing", "name": "Passing"}]}], "recommendations": ["Final team", "Training partner", "Not selected this time"]}'::jsonb, true, null)$q$);
select pg_temp.works('opens a round', $q$select public.admin_open_selection_round('00000000-0000-0000-0000-0000000000a1', 'Team round',
  public.club_today() - 10, public.club_today() + 20, (select id from public.assessment_criteria_sets where name = 'Team set'), 1, 1)$q$);
select pg_temp.works('and adds an auditor', $q$select public.admin_add_selection_auditor(pg_temp.round(), pg_temp.id('71'))$q$);
select pg_temp.works('and another admin as a third selector', $q$select public.admin_add_selection_panel_member(pg_temp.round(), pg_temp.id('01'))$q$);

select pg_temp.ok('members have no direct access to the reasons', has_table_privilege('authenticated', 'public.team_proposal_reasons', 'select,insert,update,delete'), false);
select pg_temp.ok('members can''t call ' || f, has_function_privilege('authenticated', 'public.' || f, 'execute'), false)
from unnest(array['team_proposal_differences(uuid)', 'recommended_place(text, text)', 'round_teams_all_proposed(uuid)']) f;
select pg_temp.eq('what the starting recommendations mean',
  (select string_agg(coalesce(public.recommended_place(r, k), 'unknown'), ',' order by k, n)
   from unnest(array[' Final Team', 'Training partner', 'Not selected this time', 'More evidence needed']) with ordinality x(r, n), unnest(array['squad', 'team']) k),
  'touring,touring,out,unknown,touring,training_partner,out,unknown');

-- Kai (32): the head coach alone says Final team. Jordan (31): one other agrees.
select pg_temp.signs('11', array['31', '32'], 'Final team');
select pg_temp.signs('42', array['32'], 'Not selected this time');
select pg_temp.signs('01', array['32'], 'Training partner');
select pg_temp.signs('01', array['31'], 'Final team');
select pg_temp.signs('42', array['62'], 'Final team');
select pg_temp.as_member('11');
select pg_temp.fails('the head coach can''t send it without saying why', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring', '31:touring'), '[]')$q$);
select pg_temp.fails('nor with an empty reason', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring', '31:touring'), pg_temp.why('32:  '))$q$);
select pg_temp.fails('nor a long one', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring', '31:touring'), pg_temp.why('32:' || repeat('a', 501)))$q$);
select pg_temp.eq('and nothing is sent', (select count(*)::text from public.team_proposals), '0');
select pg_temp.works('with a reason it is sent', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('32:touring', '31:touring'), pg_temp.why('32:SECRET-we need a defender', '31:SECRET-not asked for'))$q$);
select pg_temp.eq('only the reason asked for is kept', (select string_agg(reason, ',') from public.team_proposal_reasons), 'SECRET-we need a defender');
select pg_temp.eq('the head coach reads their own reason', (public.selection_round_proposals(pg_temp.round())::text ~ 'SECRET-we need a defender')::text, 'true');

select pg_temp.as_member('71');
select pg_temp.eq('the auditor is shown it, and not where another selector agrees', pg_temp.differ(), 'Kai Senior: SECRET-we need a defender');
select pg_temp.eq('on the athlete too', public.auditor_athlete_places(pg_temp.round(), pg_temp.id('32')) -> 0 ->> 'difference_reason', 'SECRET-we need a defender');
select pg_temp.eq('and nothing there for the others', public.auditor_athlete_places(pg_temp.round(), pg_temp.id('31')) -> 0 ->> 'differs', 'false');
select pg_temp.ok('the head coach''s own child is never counted as their decision', pg_temp.differ() ~ 'Remy', false);
select pg_temp.as_member('42');
select pg_temp.ok('another selector isn''t shown the reason', public.selector_round_proposals(pg_temp.round())::text ~ 'SECRET-we', false);
select pg_temp.as_member('02');
select pg_temp.ok('nor is an admin', (public.admin_team_proposal(pg_temp.team())::text || public.team_proposal_answers_for(pg_temp.latest())::text) ~ 'SECRET-we', false);
select pg_temp.eq('the committee''s report has how many', pg_temp.outcome() -> 'proposals' -> 0 ->> 'differences', '1');
select pg_temp.ok('and never who or why', pg_temp.outcome()::text ~ 'SECRET|Kai', false);

-- The other way: the others rated Kai highly and the head coach leaves them out.
-- (As after the head coach reopened their summaries.)
update public.assessment_summaries set recommendation = 'Final team' where athlete_id = pg_temp.id('32') and author_id in (pg_temp.id('42'), pg_temp.id('01'));
select pg_temp.as_member('11');
select pg_temp.fails('leaving out someone the others recommended needs a reason too', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('31:touring'), '[]')$q$);
select pg_temp.works('an app from before the reasons still sends it', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('31:touring'))$q$);
select pg_temp.as_member('71');
select pg_temp.eq('and the auditor sees there is no reason', pg_temp.differ(), 'Kai Senior: no reason');

-- Sasha (63) isn't signed for by the head coach: the others' views stay theirs (SEL-6).
select pg_temp.signs('01', array['63'], 'Final team');
select pg_temp.as_member('11');
select pg_temp.works('someone the head coach hasn''t signed for isn''t mentioned to them', $q$select public.propose_team(pg_temp.round(), pg_temp.team(), pg_temp.places('31:touring'), pg_temp.why('32:SECRET-injured'))$q$);
select pg_temp.as_member('02');
select pg_temp.eq('though the count has them', pg_temp.outcome() -> 'proposals' -> 0 ->> 'differences', '2');
select pg_temp.as_member('71');
select pg_temp.eq('an auditor isn''t shown their own child', pg_temp.differ(), 'Kai Senior: SECRET-injured');

-- A second team not proposed yet: someone left out may be meant for it.
insert into public.teams (id, name, kind, season, squad_id)
select '00000000-0000-0000-0000-0000000000b9', 'Second Team', 'team', season, '00000000-0000-0000-0000-0000000000a1' from public.teams where id = '00000000-0000-0000-0000-0000000000a1';
select pg_temp.eq('with a team still to come, nobody is left out yet', pg_temp.differ(), 'nobody');
select pg_temp.eq('and the auditor is told so', public.auditor_round_proposals(pg_temp.round()) -> 0 ->> 'left_out_later', 'true');
select pg_temp.as_member('11');
select pg_temp.works('someone placed in the second team isn''t left out of the first', $q$select public.propose_team(pg_temp.round(), '00000000-0000-0000-0000-0000000000b9', pg_temp.places('32:touring'), '[]')$q$);
select pg_temp.as_member('71');
select pg_temp.eq('so nobody differs', pg_temp.differ(), 'nobody');

-- A club's own words are compared with what the head coach signed.
update public.assessment_summaries set recommendation = case when author_id = pg_temp.id('11') then 'Ready now' else 'Ready next year' end where athlete_id = pg_temp.id('32');
select pg_temp.eq('a club''s own words differ from the head coach''s', pg_temp.differ(), 'Kai Senior: no reason');
update public.assessment_summaries set recommendation = ' ready NOW' where athlete_id = pg_temp.id('32') and author_id = pg_temp.id('42');
select pg_temp.eq('and match them when they are the same', pg_temp.differ(), 'nobody');
update public.assessment_summaries set signed_at = null where athlete_id = pg_temp.id('32') and author_id <> pg_temp.id('11');
select pg_temp.eq('with no other selector signed there is nothing to compare', pg_temp.differ(), 'nobody');

-- Who stays in the squad.
select pg_temp.as_member('11');
select pg_temp.fails('cutting someone the others recommended needs a reason', $q$select public.propose_team(pg_temp.round(), '00000000-0000-0000-0000-0000000000a1', pg_temp.places('32:touring'), '[]')$q$);
