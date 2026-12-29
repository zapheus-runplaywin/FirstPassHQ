-- Tests for 20261227600000_selection_sign_off.sql: a round's auditor signs it
-- off once it has finished, an admin says how something raised was followed up
-- (SEL-31), and what the season's committee report adds (SEL-32). Run on a
-- fresh database with the migrations and seed-members.sql loaded.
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
create or replace function pg_temp.todos(n text, prefix text) returns text language sql as
$$ select coalesce(string_agg(t.title || ' > ' || t.href, ','), 'none') from public.member_todos(pg_temp.id(n)) t where t.todo_key like prefix || '%' $$;
create or replace function pg_temp.set_feature(k text, p_on boolean) returns void language sql as
$$ update public.club_settings set features = features || jsonb_build_object(k, p_on) where id $$;
create or replace function pg_temp.sign(r text, f text, n text) returns text language sql as
$$ select format('select public.sign_off_selection_round(%L, %L, %L)', pg_temp.round(r), f, n) $$;
create or replace function pg_temp.latest() returns uuid language sql as
$$ select id from public.selection_round_findings where replaced_at is null order by signed_at desc limit 1 $$;
create or replace function pg_temp.outcome(r text) returns jsonb language sql as
$$ select x from jsonb_array_elements(public.admin_selection_season_outcomes((select season from public.selection_rounds where id = pg_temp.round(r)))) x
   where x ->> 'round_id' = pg_temp.round(r)::text $$;

-- A sample auditor: on the committee, with a current check.
insert into auth.users (id, email, email_confirmed_at) values (pg_temp.id('71'), 'auditor@example.test', now());
update public.profiles set status = 'approved', full_name = 'Ari Auditor', role = 'committee', wwcc_number = 'WWC0071',
  wwcc_expires_on = public.club_today() + 400, verified_at = now() where id = pg_temp.id('71');
select pg_temp.set_feature('selectionAssessments', true);
update public.team_members set created_at = now() - interval '60 days';
select pg_temp.as_member('01');
select pg_temp.works('an admin adds a set', $q$select public.admin_save_criteria_set(null, 'Audit set', '{"groups": [{"key": "technical", "name": "Technical ability",
  "scale": ["Below standard", "Meets standard", "Exceeds standard"], "items": [{"key": "passing", "name": "Passing"}]}], "recommendations": ["Final team", "Not selected this time"]}'::jsonb, true, null)$q$);
select pg_temp.works('and opens ' || n, format($q$select public.admin_open_selection_round('00000000-0000-0000-0000-0000000000a1', %L,
  public.club_today() + %s, public.club_today() + %s, (select id from public.assessment_criteria_sets where name = 'Audit set'), 1, %s)$q$, n, a, b, k))
from (values ('Long ago', -40, -21, 1), ('Finished', -20, -2, 2), ('Running', -1, 20, 3)) v(n, a, b, k);
select pg_temp.works('and puts an auditor on ' || n, format('select public.admin_add_selection_auditor(%L, %L)', pg_temp.round(n), pg_temp.id('71')))
from unnest(array['Finished', 'Running']) n;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members can call ' || f, has_function_privilege('authenticated', 'public.' || f, 'execute'), true)
  || E'\n' || pg_temp.ok('signed-out visitors can''t call ' || f, has_function_privilege('anon', 'public.' || f, 'execute'), false)
from unnest(array['sign_off_selection_round(uuid, text, text, boolean, boolean)', 'selection_round_findings_list(uuid)',
  'admin_follow_up_finding(uuid, text)', 'admin_selection_season_outcomes(integer)']) f;
select pg_temp.ok('members can''t call names_round_athlete', has_function_privilege('authenticated', 'public.names_round_athlete(uuid, text)', 'execute'), false);
select pg_temp.ok('members have no direct access to the findings',
  has_table_privilege('authenticated', 'public.selection_round_findings', 'select,insert,update,delete'), false);
select pg_temp.as_member(n) || pg_temp.fails(who || ' can''t sign off a round', pg_temp.sign('Finished', 'no_concerns', null))
  || E'\n' || pg_temp.fails(who || ' can''t follow one up', $q$select public.admin_follow_up_finding(gen_random_uuid(), 'Done')$q$)
from (values ('01', 'an admin'), ('11', 'the head coach'), ('13', 'the manager'), ('31', 'an athlete'), ('41', 'a parent')) v(n, who);
select pg_temp.as_member(n) || pg_temp.fails(who || ' can''t read the findings', $q$select public.selection_round_findings_list(pg_temp.round('Finished'))$q$)
  || E'\n' || pg_temp.fails(who || ' can''t read the season''s outcomes', $q$select public.admin_selection_season_outcomes(2026)$q$)
from (values ('11', 'the head coach'), ('13', 'the manager'), ('31', 'an athlete'), ('41', 'a parent')) v(n, who);

-- ---------------------------------------------------------------------------
-- Signing off
-- ---------------------------------------------------------------------------
select pg_temp.eq('an auditor has a to-do for the finished round only', pg_temp.todos('71', 'selection-sign-off'),
  'Sign off your audit: Finished > /audits/round?id=' || pg_temp.round('Finished') || '&tab=sign');
select pg_temp.eq('nobody else does', pg_temp.todos('01', 'selection-sign-off') || pg_temp.todos('11', 'selection-sign-off'), 'nonenone');
select pg_temp.as_member('71');
select pg_temp.fails('not while the round runs', pg_temp.sign('Running', 'no_concerns', null));
select pg_temp.fails('nor a round they don''t audit', pg_temp.sign('Long ago', 'no_concerns', null));
select pg_temp.fails('no finding is refused', pg_temp.sign('Finished', null, null));
select pg_temp.fails('an unknown finding is refused', pg_temp.sign('Finished', 'fine', null));
select pg_temp.fails('something to follow up needs a note', pg_temp.sign('Finished', 'follow_up', '  '));
select pg_temp.fails('a long note is refused', pg_temp.sign('Finished', 'follow_up', repeat('a', 501)));
select pg_temp.fails('an athlete''s name is refused', pg_temp.sign('Finished', 'follow_up', 'Nobody wrote about kai senior'));
select pg_temp.eq('refused sign-offs leave nothing', (select count(*)::text from public.selection_round_findings), '0');
select pg_temp.works('the auditor raises something', pg_temp.sign('Finished', 'follow_up', 'Two athletes had nothing written about them'));
select pg_temp.eq('their to-do goes', pg_temp.todos('71', 'selection-sign-off'), 'none');
select pg_temp.eq('an admin has one', pg_temp.todos('01', 'selection-follow-up'),
  'An auditor raised something: Finished > /admin/assessments/round?id=' || pg_temp.round('Finished') || '&tab=auditors');
select pg_temp.eq('nobody else is told', pg_temp.todos('11', 'selection-follow-up') || pg_temp.todos('31', 'selection-follow-up') || pg_temp.todos('71', 'selection-follow-up'), 'nonenonenone');
select pg_temp.ok('the auditor sees it as theirs', (public.selection_round_findings_list(pg_temp.round('Finished')) -> 0 ->> 'mine')::boolean, true);

-- ---------------------------------------------------------------------------
-- Following up
-- ---------------------------------------------------------------------------
select pg_temp.fails('the auditor can''t answer their own', $q$select public.admin_follow_up_finding(pg_temp.latest(), 'Done')$q$);
select pg_temp.as_member('01');
select pg_temp.fails('it needs a note', $q$select public.admin_follow_up_finding(pg_temp.latest(), '')$q$);
select pg_temp.fails('with no athlete named', $q$select public.admin_follow_up_finding(pg_temp.latest(), 'Spoke to Kai Senior')$q$);
select pg_temp.works('an admin says how it was followed up', $q$select public.admin_follow_up_finding(pg_temp.latest(), 'The selectors wrote about both')$q$);
select pg_temp.fails('only once', $q$select public.admin_follow_up_finding(pg_temp.latest(), 'Again')$q$);
select pg_temp.eq('the to-do goes with it', pg_temp.todos('01', 'selection-follow-up'), 'none');
select pg_temp.eq('who and how is kept', (select followed_up_by_name || ': ' || follow_up_note from public.selection_round_findings), 'Alex Admin: The selectors wrote about both');
select pg_temp.as_member('71');
select pg_temp.works('the auditor signs again', pg_temp.sign('Finished', 'no_concerns', null));
select pg_temp.eq('the newer one counts and the first is kept',
  (select string_agg((x ->> 'finding') || case when x ->> 'replaced_at' is null then '' else ' (replaced)' end, ', ')
   from jsonb_array_elements(public.selection_round_findings_list(pg_temp.round('Finished'))) x), 'no_concerns, follow_up (replaced)');

-- ---------------------------------------------------------------------------
-- The season's outcomes, for the committee report
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.works('the head coach writes a summary', $q$select public.save_assessment_summary(pg_temp.round('Finished'), pg_temp.id('32'), '[{"item_key": "passing", "rating": 2}]', 'Final team', 'SECRET', '', '', true)$q$);
select pg_temp.works('shares feedback and part of it', $q$select public.share_with_athlete(pg_temp.round('Finished'), pg_temp.id('32'), 'SECRET-words', null, '{"strengths": true}')$q$);
select pg_temp.works('and proposes a team', $q$select public.propose_team(pg_temp.round('Finished'), '00000000-0000-0000-0000-0000000000a2',
  jsonb_build_array(jsonb_build_object('athlete_id', pg_temp.id('32'), 'selection', 'touring')))$q$);
select pg_temp.as_member('01');
select pg_temp.eq('an athlete told twice counts once', pg_temp.outcome('Finished') ->> 'told', '1');
select pg_temp.eq('only the finding that counts', (select string_agg(x ->> 'finding', ',') from jsonb_array_elements(pg_temp.outcome('Finished') -> 'findings') x), 'no_concerns');
select pg_temp.eq('the team, who sent it and where it stands',
  (select string_agg(concat_ws(', ', x ->> 'team_name', x ->> 'kind', x ->> 'places', x ->> 'sent_by_name', x ->> 'status'), ';') from jsonb_array_elements(pg_temp.outcome('Finished') -> 'proposals') x),
  'Sample Team, team, 1, Casey Coach, sent');
select pg_temp.ok('no athlete is named and nothing written is in it', pg_temp.outcome('Finished')::text ~ 'Kai|Jordan|SECRET|00000000-0000-0000-0000-000000000032', false);
select pg_temp.eq('a round with nothing has nothing', (pg_temp.outcome('Long ago') - 'round_id')::text, '{"told": 0, "findings": [], "proposals": []}');

-- An auditor taken off, or whose check lapsed, signs nothing.
select pg_temp.works('an admin takes the auditor off', $q$select public.admin_remove_selection_auditor(pg_temp.round('Finished'), pg_temp.id('71'))$q$);
select pg_temp.as_member('71');
select pg_temp.fails('who can''t sign off after that', pg_temp.sign('Finished', 'no_concerns', null));
select pg_temp.fails('or read the findings', $q$select public.selection_round_findings_list(pg_temp.round('Finished'))$q$);
select pg_temp.eq('what they signed is kept', (select count(*)::text from public.selection_round_findings), '2');
select pg_temp.as_member('01');
select pg_temp.set_feature('selectionAssessments', false);
select pg_temp.fails('with the switch off there is no report', $q$select public.admin_selection_season_outcomes(2026)$q$);
