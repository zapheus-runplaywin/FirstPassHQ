-- Tests for 20261229100000_selector_mode.sql: a guest selector uses one of the
-- club's tablets for one round, with no account (SEL-37 to SEL-39). The tablet
-- has no sign-in, so every question it asks runs here as `anon`.
-- Run on a fresh database with the migrations and seed-members.sql loaded.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', case when n = '' then '' else '00000000-0000-0000-0000-0000000000' || n end, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.eq(label text, actual text, expected text) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text, needs text default '') returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then return case when sqlerrm like '%' || needs || '%' then 'PASS ' else 'FAIL ' end || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.round(n text default 'Tablet round') returns uuid language sql as
$$ select id from public.selection_rounds where name = n $$;
create or replace function pg_temp.guest(n text default 'Gale Guest') returns uuid language sql as
$$ select id from public.profiles where full_name = n $$;
-- The tablet: what it was given, and what it asks, signed out and as anon.
create temp table tablet (name text primary key, token text);
grant all on tablet to anon;
create or replace function pg_temp.start(p_name text, p_hours integer default 4, p_guest text default 'Gale Guest') returns jsonb language plpgsql as
$$ declare v jsonb; begin
  perform pg_temp.as_member('01');
  v := public.admin_start_selector_mode(pg_temp.round(), pg_temp.guest(p_guest), p_hours);
  insert into tablet values (p_name, v ->> 'token') on conflict (name) do update set token = excluded.token;
  return v; end $$;
create or replace function pg_temp.ask(p_name text, p_call text, p_args jsonb default '{}') returns jsonb language plpgsql as
$$ declare v jsonb; begin
  perform pg_temp.as_member('');
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
  v := public.selector_mode_call((select t.token from tablet t where t.name = p_name), p_call, p_args);
  reset role;
  return v; end $$;
create or replace function pg_temp.state(p_name text, p_call text, p_args jsonb default '{}') returns text language sql as
$$ select concat_ws(' ', v ->> 'state', v ->> 'how', v ->> 'tries_left') from pg_temp.ask(p_name, p_call, p_args) v $$;
create or replace function pg_temp.summary(athlete text, sign boolean, pin text) returns jsonb language sql as
$$ select jsonb_build_object('p_round_id', pg_temp.round(), 'p_athlete_id', pg_temp.id(athlete), 'p_ratings', '[{"item_key": "passing", "rating": 2}]'::jsonb,
  'p_recommendation', 'Final team', 'p_strengths', 'Reads the play', 'p_priorities', '', 'p_comments', '', 'p_sign', sign, 'p_notes', '[]'::jsonb, 'p_pin', pin) $$;
create or replace function pg_temp.tablets() returns text language sql as
$$ select string_agg(concat_ws(' ', x.selector_name, 'from', x.started_by_name, coalesce(x.ended_how, 'open'), x.signed), ', ' order by x.started_at, x.ends_at)
   from public.selection_round_tablets(pg_temp.round()) x $$;

update public.club_settings set features = features || '{"selectionAssessments": true}' where id;
select pg_temp.as_member('01');
select pg_temp.works('an admin adds a set', $q$select public.admin_save_criteria_set(null, 'Tablet set', '{"groups": [{"key": "technical", "name": "Technical ability",
  "scale": ["Below standard", "Meets standard", "Exceeds standard"], "items": [{"key": "passing", "name": "Passing"}]}], "recommendations": ["Final team", "Not selected this time"]}'::jsonb, true, null)$q$);
select pg_temp.works('opens a round', $q$select public.admin_open_selection_round('00000000-0000-0000-0000-0000000000a1', 'Tablet round',
  public.club_today() - 10, public.club_today() + 20, (select id from public.assessment_criteria_sets where name = 'Tablet set'), 1, 1)$q$);
select pg_temp.works('and one after it', $q$select public.admin_open_selection_round('00000000-0000-0000-0000-0000000000a1', 'Other round',
  public.club_today() + 30, public.club_today() + 40, (select id from public.assessment_criteria_sets where name = 'Tablet set'), 1, 2)$q$);

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members can call ' || f, has_function_privilege('authenticated', 'public.' || f, 'execute'), true)
  || E'\n' || pg_temp.ok('signed-out visitors can''t call ' || f, has_function_privilege('anon', 'public.' || f, 'execute'), false)
from unnest(array['admin_add_guest_selector(text, date)', 'admin_start_selector_mode(uuid, uuid, integer)', 'admin_end_selector_mode(uuid)', 'selection_round_tablets(uuid)']) f;
select pg_temp.ok('nobody calls ' || f || ' directly', has_function_privilege('authenticated', 'public.' || f, 'execute') or has_function_privilege('anon', 'public.' || f, 'execute'), false)
from unnest(array['selector_mode_answer(uuid, text, jsonb)', 'end_selector_tablet(uuid, text)', 'forget_signed_tablet()']) f;
select pg_temp.ok('a tablet can ask, signed out', has_function_privilege('anon', 'public.selector_mode_call(text, text, jsonb)', 'execute'), true);
select pg_temp.ok(r || ' has no direct access to the tablets', has_table_privilege(r, 'public.selector_tablets', 'select,insert,update,delete'), false)
from unnest(array['anon', 'authenticated']) r;
select pg_temp.eq('someone with no tablet is told nothing', (select pg_temp.ask('none', c)::text), '{"state": "ended"}') from unnest(array['state', 'selection_round_sheet', 'unlock', 'set_pin']) c;

-- ---------------------------------------------------------------------------
-- A guest with no account
-- ---------------------------------------------------------------------------
select pg_temp.as_member(n) || pg_temp.fails(who || ' can''t add a guest selector', $q$select public.admin_add_guest_selector('Nobody', '1980-02-03')$q$, 'Only admins')
from (values ('11', 'a coach'), ('31', 'an athlete'), ('42', 'a parent')) v (n, who);
select pg_temp.as_member('01');
select pg_temp.fails('a guest needs a name', $q$select public.admin_add_guest_selector('  ', '1980-02-03')$q$, 'name');
select pg_temp.fails('and to be 18 or over', $q$select public.admin_add_guest_selector('Young Guest', public.club_today() - 365 * 16)$q$, '18 or over');
select pg_temp.fails('with a date of birth', $q$select public.admin_add_guest_selector('Gale Guest', null)$q$, 'date of birth');
select pg_temp.works('an admin adds a guest with no account', $q$select public.admin_add_guest_selector(' Gale Guest ', '1980-02-03')$q$);
select pg_temp.eq('they are an approved guest and nothing else', (select concat_ws(' ', role, status, no_sign_in, cardinality(extra_roles), email) from public.profiles where id = pg_temp.guest()), 'guest approved t 0');
select pg_temp.ok('who can''t sign in', (select banned_until = 'infinity' and email is null from auth.users where id = pg_temp.guest()), true);
select pg_temp.works('an admin can save them as a guest', $q$select public.admin_save_member(pg_temp.guest(), 'guest', 'approved')$q$);
select pg_temp.fails('never with a role that needs the app', $q$select public.admin_save_member(pg_temp.guest(), 'coach', 'approved')$q$, 'can only be a guest');
select pg_temp.fails('nor as an athlete', $q$select public.admin_save_member(pg_temp.guest(), 'athlete', 'approved')$q$, 'can only be a guest');
select pg_temp.fails('without a check they can''t be a selector', $q$select public.admin_add_selection_panel_member(pg_temp.round(), pg_temp.guest())$q$, 'Working With Children');
update public.profiles set wwcc_number = 'WWC7001', wwcc_expires_on = public.club_today() + 400, verified_at = now() where id = pg_temp.guest();
select pg_temp.fails('not on the panel, no tablet', $q$select public.admin_start_selector_mode(pg_temp.round(), pg_temp.guest(), 4)$q$, 'isn’t one of');
select pg_temp.works('with a check they can', $q$select public.admin_add_selection_panel_member(pg_temp.round(), pg_temp.guest())$q$);

-- ---------------------------------------------------------------------------
-- Starting it
-- ---------------------------------------------------------------------------
select pg_temp.as_member(n) || pg_temp.fails(who || ' can''t start selector mode', $q$select public.admin_start_selector_mode(pg_temp.round(), pg_temp.guest(), 4)$q$, 'Only admins')
from (values ('11', 'the head coach'), ('31', 'an athlete'), ('42', 'a parent')) v (n, who);
select pg_temp.as_member('01');
select pg_temp.fails('it is for guests, never the head coach', $q$select public.admin_start_selector_mode(pg_temp.round(), pg_temp.id('11'), 4)$q$, 'guest selectors');
select pg_temp.fails('for ' || coalesce(h, 'no') || ' hours is refused', format('select public.admin_start_selector_mode(pg_temp.round(), pg_temp.guest(), %s)', coalesce(h, 'null')), '12 hours') from unnest(array['0', '13', null]) h;
select pg_temp.eq('an admin starts it, for one guest and one round', (select concat_ws(' ', v ->> 'selector_name', (v ->> 'round_id')::uuid = pg_temp.round()) from pg_temp.start('one') v), 'Gale Guest t');
select pg_temp.ok('only a hash of the token is kept', (select not exists (select 1 from public.selector_tablets s, tablet t where to_jsonb(s)::text like '%' || t.token || '%')), true);

-- ---------------------------------------------------------------------------
-- The PIN
-- ---------------------------------------------------------------------------
select pg_temp.eq('before a PIN is chosen it opens nothing', pg_temp.state('one', 'selection_round_sheet'), 'setup');
select pg_temp.fails('a PIN of "' || p || '" is refused', format($q$select pg_temp.ask('one', 'set_pin', '{"p_pin": "%s"}')$q$, p), 'PIN') from unnest(array['', '12', '12345', 'abcd', '1111', '1234', '4321', '7890']) p;
select pg_temp.eq('the guest chooses one', pg_temp.state('one', 'set_pin', '{"p_pin": "2580"}'), 'open');
select pg_temp.ok('kept only as a hash', (select pin_hash like '$2%' from public.selector_tablets where ended_at is null), true);
select pg_temp.fails('it can''t be changed', $q$select pg_temp.ask('one', 'set_pin', '{"p_pin": "2468"}')$q$, 'isn’t available');
select pg_temp.eq('the screen locks', pg_temp.state('one', 'lock'), 'locked');
select pg_temp.eq('and then opens nothing', pg_temp.ask('one', 'selection_round_sheet') ->> 'data', null);
select pg_temp.eq('a wrong PIN is counted', pg_temp.state('one', 'unlock', '{"p_pin": "0001"}'), 'pin_wrong 4');
select pg_temp.eq('so is none at all', pg_temp.state('one', 'unlock'), 'pin_wrong 3');
select pg_temp.eq('the right one opens it', pg_temp.state('one', 'unlock', '{"p_pin": "2580"}'), 'open');
select pg_temp.eq('and the count starts again', pg_temp.state('one', 'unlock', '{"p_pin": "0001"}'), 'pin_wrong 4');
select pg_temp.eq('which leaves it open', pg_temp.state('one', 'state'), 'open');
update public.selector_tablets set last_used_at = now() - interval '16 minutes' where ended_at is null;
select pg_temp.eq('15 minutes unused locks it', pg_temp.state('one', 'selection_round_sheet'), 'locked');
select pg_temp.eq('until the PIN is entered', pg_temp.state('one', 'unlock', '{"p_pin": "2580"}'), 'open');

-- ---------------------------------------------------------------------------
-- What it opens: this round, as that guest, and nothing else
-- ---------------------------------------------------------------------------
select pg_temp.eq('the round opens', pg_temp.ask('one', 'selection_round_sheet') -> 'data' ->> 'id', pg_temp.round()::text);
select pg_temp.fails('another round doesn''t', $q$select pg_temp.ask('one', 'selection_round_sheet', jsonb_build_object('p_round_id', pg_temp.round('Other round')))$q$, 'one round only');
select pg_temp.fails('nor does ' || c, format('select pg_temp.ask(%L, %L)', 'one', c), 'isn’t available')
from unnest(array['my_selection_rounds', 'selection_round_feedback', 'share_assessment_feedback', 'propose_team', 'reopen_assessment_summary', 'club_profile', 'admin_selection_rounds', 'record_access_history', 'log_out; select 1']) c;
select pg_temp.eq('a list comes back as a list', jsonb_typeof(pg_temp.ask('one', c) -> 'data'), 'array') from unnest(array['selection_round_dates', 'selection_round_summaries']) c;
select pg_temp.eq(c || ' answers about an athlete', pg_temp.state('one', c, jsonb_build_object('p_round_id', pg_temp.round(), 'p_athlete_id', pg_temp.id('31'))), 'open')
from unnest(array['athlete_assessment', 'athlete_round_attendance', 'athlete_round_tests', 'selection_round_games', 'my_assessment_summary']) c;
select pg_temp.eq(c || ' answers about the round', pg_temp.state('one', c), 'open') from unnest(array['selection_round_signed', 'selector_round_proposals']) c;
select pg_temp.ok('the look at an under 18 is recorded as the guest''s', exists (select 1 from public.record_access_log where viewer_id = pg_temp.guest() and subject_id = pg_temp.id('31')), true);
select pg_temp.fails('someone who isn''t in the round doesn''t open', $q$select pg_temp.ask('one', 'athlete_assessment', jsonb_build_object('p_athlete_id', pg_temp.id('11')))$q$);
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.guest(), pg_temp.id('32'));
select pg_temp.fails('their own child doesn''t open either', $q$select pg_temp.ask('one', 'athlete_assessment', jsonb_build_object('p_athlete_id', pg_temp.id('32')))$q$);
delete from public.guardianships where guardian_id = pg_temp.guest();

select pg_temp.eq('the guest writes an observation', pg_temp.state('one', 'save_assessment_observation', jsonb_build_object('p_id', null, 'p_round_id', pg_temp.round(), 'p_athlete_id', pg_temp.id('31'),
  'p_context', 'training', 'p_observed_on', public.club_today(), 'p_note', 'Passes under pressure', 'p_ratings', '[{"item_key": "passing", "rating": 2}]'::jsonb)), 'open');
select pg_temp.eq('kept in their name', (select author_name || ': ' || note from public.assessment_observations where author_id = pg_temp.guest()), 'Gale Guest: Passes under pressure');
select pg_temp.eq('and removes it', pg_temp.state('one', 'delete_assessment_observation', jsonb_build_object('p_id', (select id from public.assessment_observations where author_id = pg_temp.guest()))), 'open');
select pg_temp.fails('never one from elsewhere', $q$select pg_temp.ask('one', 'delete_assessment_observation', jsonb_build_object('p_id', gen_random_uuid()))$q$, 'one round only');
select pg_temp.fails('nor an answer to another round''s team', $q$select pg_temp.ask('one', 'answer_team_proposal', jsonb_build_object('p_proposal_id', gen_random_uuid(), 'p_agrees', true))$q$, 'one round only');

-- ---------------------------------------------------------------------------
-- Signing with the PIN
-- ---------------------------------------------------------------------------
select pg_temp.eq('a draft needs no PIN', pg_temp.state('one', 'save_assessment_summary', pg_temp.summary('31', false, null)), 'open');
select pg_temp.eq('signing does', pg_temp.state('one', 'save_assessment_summary', pg_temp.summary('31', true, null)), 'pin_wrong 4');
select pg_temp.eq('the right one', pg_temp.state('one', 'save_assessment_summary', pg_temp.summary('31', true, '1379')), 'pin_wrong 3');
select pg_temp.ok('so nothing was signed', (select signed_at is null from public.assessment_summaries where author_id = pg_temp.guest()), true);
select pg_temp.eq('with it, it is signed', pg_temp.state('one', 'save_assessment_summary', pg_temp.summary('31', true, '2580')), 'open');
select pg_temp.ok('in the guest''s name, with the tablet it was signed on', (select signed_at is not null and author_name = 'Gale Guest' and signed_tablet_id = (select id from public.selector_tablets where ended_at is null) from public.assessment_summaries where author_id = pg_temp.guest()), true);
select pg_temp.as_member('01');
select pg_temp.eq('an admin sees who used it and how many were signed', pg_temp.tablets(), 'Gale Guest from ' || public.member_display_name(pg_temp.id('01')) || ' open 1');
select pg_temp.works('a summary reopened', $q$select public.reopen_assessment_summary((select id from public.assessment_summaries where author_id = pg_temp.guest()))$q$);
select pg_temp.ok('is no longer signed on it', (select signed_tablet_id is null from public.assessment_summaries where author_id = pg_temp.guest()), true);
select pg_temp.as_member(n) || pg_temp.fails(who || ' can''t see the tablets', $q$select * from public.selection_round_tablets(pg_temp.round())$q$, 'Only admins')
from (values ('11', 'the head coach'), ('31', 'an athlete'), ('42', 'a parent')) v (n, who);
insert into auth.users (id, email, email_confirmed_at) values (pg_temp.id('71'), 'auditor@example.test', now());
update public.profiles set status = 'approved', full_name = 'Ari Auditor', role = 'committee', wwcc_number = 'WWC0071',
  wwcc_expires_on = public.club_today() + 400, verified_at = now() where id = pg_temp.id('71');
select pg_temp.as_member('71');
select pg_temp.fails('nor can a committee member who doesn''t audit it', $q$select * from public.selection_round_tablets(pg_temp.round())$q$, 'Only admins');
select pg_temp.as_member('01');
select pg_temp.works('once they do', $q$select public.admin_add_selection_auditor(pg_temp.round(), pg_temp.id('71'))$q$);
select pg_temp.as_member('71');
select pg_temp.ok('the auditor can', pg_temp.tablets() like 'Gale Guest from %', true);

-- ---------------------------------------------------------------------------
-- How it ends
-- ---------------------------------------------------------------------------
select pg_temp.eq('Log out ends it, locked or not', pg_temp.state('one', 'log_out'), 'ended logged_out');
select pg_temp.eq('and the tablet opens nothing after', pg_temp.state('one', c, '{"p_pin": "2580"}'), 'ended logged_out') from unnest(array['state', 'unlock', 'selection_round_sheet', 'set_pin', 'log_out']) c;
select pg_temp.ok('its PIN is forgotten', (select bool_and(pin_hash is null) from public.selector_tablets where ended_at is not null), true);

select pg_temp.start('two') is not null as started \gset
select pg_temp.start('three') is not null as started \gset
select pg_temp.eq('a second tablet for the same guest ends the first', pg_temp.state('two', 'state'), 'ended replaced');
select pg_temp.eq('and works itself', pg_temp.state('three', 'set_pin', '{"p_pin": "2580"}'), 'open');
select pg_temp.eq('wrong PIN ' || n, pg_temp.state('three', 'unlock', '{"p_pin": "0001"}'), 'pin_wrong ' || 5 - n) from generate_series(1, 4) n;
select pg_temp.eq('the fifth logs it out', pg_temp.state('three', 'unlock', '{"p_pin": "0001"}'), 'ended tries');
select pg_temp.eq('and the right PIN is too late', pg_temp.state('three', 'unlock', '{"p_pin": "2580"}'), 'ended tries');

select pg_temp.start('four', 2) is not null as started \gset
select pg_temp.eq('PIN chosen', pg_temp.state('four', 'set_pin', '{"p_pin": "2580"}'), 'open');
update public.selector_tablets set ends_at = now() - interval '1 second' where ended_at is null;
select pg_temp.as_member('01');
select pg_temp.ok('when its time is up it shows as ended', pg_temp.tablets() like '%time 0', true);
select pg_temp.eq('and logs itself out', pg_temp.state('four', 'selection_round_sheet'), 'ended time');

select pg_temp.start('five') is not null as started \gset
select pg_temp.eq('PIN chosen again', pg_temp.state('five', 'set_pin', '{"p_pin": "2580"}'), 'open');
select pg_temp.as_member('11');
select pg_temp.fails('a coach can''t end it', $q$select public.admin_end_selector_mode((select id from public.selector_tablets where ended_at is null))$q$, 'Only admins');
select pg_temp.as_member('01');
select pg_temp.works('an admin can, from their own phone', $q$select public.admin_end_selector_mode((select id from public.selector_tablets where ended_at is null))$q$);
select pg_temp.eq('and the tablet is out', pg_temp.state('five', 'state'), 'ended admin');

select pg_temp.start('six') is not null as started \gset
select pg_temp.eq('PIN chosen once more', pg_temp.state('six', 'set_pin', '{"p_pin": "2580"}'), 'open');
update public.profiles set wwcc_expires_on = public.club_today() - 1 where id = pg_temp.guest();
select pg_temp.eq('a check that runs out ends it', pg_temp.state('six', 'selection_round_sheet'), 'ended not_selector');
select pg_temp.fails('and it can''t start again', $q$select pg_temp.start('seven')$q$, 'Working With Children');
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.guest();
select pg_temp.start('seven') is not null as started \gset
select pg_temp.as_member('01');
select pg_temp.works('taken off the round', $q$select public.admin_remove_selection_panel_member(pg_temp.round(), pg_temp.guest())$q$);
select pg_temp.eq('they are out at once', pg_temp.state('seven', 'set_pin', '{"p_pin": "2580"}'), 'ended not_selector');

select pg_temp.as_member('01');
select pg_temp.works('put back on it', $q$select public.admin_add_selection_panel_member(pg_temp.round(), pg_temp.guest())$q$);
select pg_temp.start('eight') is not null as started \gset
update public.club_settings set features = features || '{"selectionAssessments": false}' where id;
select pg_temp.eq('turning selections off ends it too', pg_temp.state('eight', 'state'), 'ended not_selector');
update public.club_settings set features = features || '{"selectionAssessments": true}' where id;
select pg_temp.as_member('01');
select pg_temp.works('the round closes', $q$select public.admin_close_selection_round(pg_temp.round(), true)$q$);
select pg_temp.fails('and no tablet starts on a closed round', $q$select public.admin_start_selector_mode(pg_temp.round(), pg_temp.guest(), 4)$q$, 'closed');
