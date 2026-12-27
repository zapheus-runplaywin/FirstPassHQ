-- Tests for 20261227300000_share_with_athlete.sql: the head coach shares
-- feedback and parts of their signed summary in one go, all or nothing, and
-- takes it all back in one go (SEL-24). The athlete and, under 18, their
-- verified parents are then told in the same run that there is something new
-- in Selections, and nothing more (PUSH-11). Run on a fresh database with the
-- migrations and seed-members.sql loaded.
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
$$ select id from public.selection_rounds where name = 'Share round' $$;
create or replace function pg_temp.set_feature(p_on boolean) returns void language sql as
$$ update public.club_settings set features = features || jsonb_build_object('selectionAssessments', p_on) where id $$;

-- Keep what would go to Expo, instead of sending it.
create table net.sent (id serial, body jsonb);
create or replace function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb,
  headers jsonb default '{}'::jsonb, timeout_milliseconds int default 1000)
returns bigint language sql as $$ insert into net.sent (body) values (body) returning id::bigint $$;
create or replace function pg_temp.messages() returns setof jsonb language sql as
$$ select m from net.sent s, jsonb_array_elements(s.body) m $$;
-- Runs the job at an hour of the club's day, and says who was sent one.
create or replace function pg_temp.told(h int default 12) returns text language plpgsql as
$$ declare v text; begin
  delete from net.sent;
  perform public.send_selection_share_pushes(
    (public.club_today() + make_time(h, 0, 0)) at time zone public.club_timezone());
  select coalesce(string_agg(right(t.profile_id::text, 2), ',' order by t.profile_id::text), 'nobody') into v
  from pg_temp.messages() m join public.push_tokens t on t.token = m ->> 'to';
  return v; end $$;
-- What one athlete has now: words shared, parts shared.
create or replace function pg_temp.has(n text) returns text language sql as
$$ select coalesce((select case when f.shared_at is null then 'draft' else 'shared' end from public.assessment_feedback f
     where f.round_id = pg_temp.round() and f.athlete_id = pg_temp.id(n)), 'none') || ', '
   || coalesce((select case when x.released_at is null then 'taken back' else 'shared' end from public.assessment_releases x
     where x.round_id = pg_temp.round() and x.athlete_id = pg_temp.id(n)), 'none') $$;

-- 43: a parent of Jordan's who isn't verified. 63: an athlete under 18 whose
-- only linked parent isn't verified, so they're locked out.
insert into auth.users (id, email, email_confirmed_at) values
  (pg_temp.id('43'), 'parent.unverified@example.test', now()),
  (pg_temp.id('63'), 'locked.child@example.test', now());
update public.profiles p set status = 'approved', full_name = v.name, role = v.role::public.app_role,
  date_of_birth = v.dob, verified_at = case when v.verified then now() end
from (values
  ('43', 'Una Unverified', 'guardian', date '1980-01-01', false),
  ('63', 'Lou Locked', 'athlete', public.club_today() - 365 * 15, true)
) v(n, name, role, dob, verified)
where p.id = pg_temp.id(v.n);
insert into public.guardianships (guardian_id, athlete_id) values
  (pg_temp.id('43'), pg_temp.id('31')), (pg_temp.id('43'), pg_temp.id('63'));
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000a1', pg_temp.id('63'), 'athlete');
insert into public.push_tokens (token, profile_id, platform, club_code)
select 'ExponentPushToken[' || n || ']', pg_temp.id(n), 'ios', 'THUNDER'
from unnest(array['01', '11', '31', '32', '41', '42', '43', '63']) n
on conflict (token) do nothing;

select pg_temp.set_feature(true);
select pg_temp.as_member('01');
select pg_temp.works('an admin adds a set', $q$select public.admin_save_criteria_set(null, 'Share set', '{"groups": [{"key": "technical", "name": "Technical ability",
  "scale": ["Below standard", "Meets standard", "Exceeds standard"], "items": [{"key": "passing", "name": "Passing"}]}], "recommendations": ["Final team", "Not selected this time"]}'::jsonb, true, null)$q$);
select pg_temp.works('an admin opens a round', $q$select public.admin_open_selection_round('00000000-0000-0000-0000-0000000000a1', 'Share round',
  public.club_today() - 10, public.club_today() + 20, (select id from public.assessment_criteria_sets where name = 'Share set'), 1, 1)$q$);

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members can call ' || f, has_function_privilege('authenticated', 'public.' || f, 'execute'), true)
  || E'\n' || pg_temp.ok('signed-out visitors can''t call ' || f, has_function_privilege('anon', 'public.' || f, 'execute'), false)
from unnest(array['share_with_athlete(uuid, uuid, text, text, jsonb)', 'take_back_from_athlete(uuid, uuid)']) f;
select pg_temp.ok('members can''t call ' || f, has_function_privilege('authenticated', 'public.' || f, 'execute'), false)
from unnest(array['send_selection_share_pushes(timestamptz)', 'note_selection_shared()']) f;
select pg_temp.ok('members have no direct access to who is waiting to be told',
  has_table_privilege('authenticated', 'public.selection_share_notices', 'select,insert,update,delete'), false);

select pg_temp.as_member(n) || pg_temp.fails(who || ' can''t share', $q$select public.share_with_athlete(pg_temp.round(), pg_temp.id('31'), 'Hello', '', null)$q$)
  || E'\n' || pg_temp.fails(who || ' can''t take back', $q$select public.take_back_from_athlete(pg_temp.round(), pg_temp.id('31'))$q$)
from (values ('01', 'an admin'), ('31', 'the athlete'), ('41', 'a parent'), ('42', 'a selector who isn''t the head coach')) v(n, who);

-- ---------------------------------------------------------------------------
-- All or nothing
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.fails('sharing nothing is refused', $q$select public.share_with_athlete(pg_temp.round(), pg_temp.id('31'), '  ', '', null)$q$);
select pg_temp.fails('words with part of an unsigned summary are refused',
  $q$select public.share_with_athlete(pg_temp.round(), pg_temp.id('31'), 'WORDS-one', '', '{"strengths": true}')$q$);
select pg_temp.eq('and the words weren''t shared by themselves', pg_temp.has('31'), 'none, none');
select pg_temp.fails('there is nothing to take back yet', $q$select public.take_back_from_athlete(pg_temp.round(), pg_temp.id('31'))$q$);
select pg_temp.works('the head coach signs a summary of Jordan',
  $q$select public.save_assessment_summary(pg_temp.round(), pg_temp.id('31'), '[{"item_key": "passing", "rating": 2}]', 'Final team', 'STRENGTHS-abc', 'PRIORITIES-def', '', true)$q$);
select pg_temp.eq('nobody is told about a summary being signed', pg_temp.told(), 'nobody');
select pg_temp.works('a draft is saved', $q$select public.save_assessment_feedback(pg_temp.round(), pg_temp.id('31'), 'WORDS-one', '', false)$q$);
select pg_temp.eq('nobody is told about a draft', pg_temp.told(), 'nobody');
select pg_temp.works('words and strengths are shared in one go',
  $q$select public.share_with_athlete(pg_temp.round(), pg_temp.id('31'), 'WORDS-one', 'WORDS-two', '{"strengths": true}')$q$);
select pg_temp.eq('both are shared', pg_temp.has('31'), 'shared, shared');
select pg_temp.fails('sharing again is refused until it is taken back',
  $q$select public.share_with_athlete(pg_temp.round(), pg_temp.id('31'), 'More', '', null)$q$);
select pg_temp.as_member('41');
select pg_temp.eq('a verified parent reads the words', (select went_well || '/' || work_on from public.my_selection_feedback()), 'WORDS-one/WORDS-two');
select pg_temp.eq('and the part that was ticked, not the rest',
  (select (r ->> 'strengths') || '/' || coalesce(r ->> 'priorities', 'left out') from jsonb_array_elements(public.my_released_assessments()) r), 'STRENGTHS-abc/left out');

-- ---------------------------------------------------------------------------
-- Telling the athlete and their parents
-- ---------------------------------------------------------------------------
select pg_temp.eq('nothing goes at 9 pm', pg_temp.told(21), 'nobody');
select pg_temp.eq('at 7 am the child and each verified parent are told in the same run, once each, and the unverified one isn''t',
  pg_temp.told(7), (select string_agg(x, ',' order by x) from (
    select '31' as x union select right(g.guardian_id::text, 2) from public.guardianships g join public.profiles p on p.id = g.guardian_id
    where g.athlete_id = pg_temp.id('31') and p.verified_at is not null) y));
select pg_temp.ok('that includes a parent', (select count(*) > 1 from pg_temp.messages()), true);
select pg_temp.eq('it says only that there is something new',
  (select string_agg(distinct (m ->> 'title') || ' | ' || (m ->> 'body'), ',') from pg_temp.messages() m),
  'There''s something new in Selections | Open the app to read it.');
select pg_temp.ok('it opens Selection, in the club it came from',
  (select bool_and(m -> 'data' = '{"kind": "selection", "href": "/selection", "club": "THUNDER"}'::jsonb) from pg_temp.messages() m), true);
select pg_temp.eq('nobody is told twice', pg_temp.told(), 'nobody');
select public.mark_selection_feedback_seen(pg_temp.round(), pg_temp.id('31'));
select pg_temp.eq('reading it tells nobody', pg_temp.told(), 'nobody');

-- Taken back, then shared again.
select pg_temp.as_member('11');
select pg_temp.works('everything is taken back in one go', $q$select public.take_back_from_athlete(pg_temp.round(), pg_temp.id('31'))$q$);
select pg_temp.eq('both are taken back', pg_temp.has('31'), 'draft, taken back');
select pg_temp.eq('taking back tells nobody', pg_temp.told(), 'nobody');
select pg_temp.works('shared, then taken back before the run', $q$select public.share_with_athlete(pg_temp.round(), pg_temp.id('31'), 'WORDS-one', '', null)$q$);
select pg_temp.works('(taken back)', $q$select public.take_back_from_athlete(pg_temp.round(), pg_temp.id('31'))$q$);
select pg_temp.eq('nobody is told about something taken back first', pg_temp.told(), 'nobody');
select pg_temp.works('only part of the summary', $q$select public.share_with_athlete(pg_temp.round(), pg_temp.id('31'), null, null, '{"priorities": true}')$q$);
select pg_temp.eq('the words stay a draft', pg_temp.has('31'), 'draft, shared');
select pg_temp.ok('the athlete is told about that too', pg_temp.told() like '31%', true);
select pg_temp.works('words can be added after', $q$select public.share_with_athlete(pg_temp.round(), pg_temp.id('31'), 'WORDS-one', '', null)$q$);
select pg_temp.eq('and both are shared again', pg_temp.has('31'), 'shared, shared');
select pg_temp.told() is not null as cleared;

-- An adult, and someone who turned To-do notifications off.
select pg_temp.works('an adult is shared with', $q$select public.share_with_athlete(pg_temp.round(), pg_temp.id('32'), 'WORDS-kai', '', null)$q$);
select pg_temp.eq('an adult is told, and nobody else', pg_temp.told(), '32');
select pg_temp.works('(taken back)', $q$select public.take_back_from_athlete(pg_temp.round(), pg_temp.id('32'))$q$);
select pg_temp.as_member('32');
select public.set_todo_notifications(false);
select pg_temp.as_member('11');
select pg_temp.works('shared again', $q$select public.share_with_athlete(pg_temp.round(), pg_temp.id('32'), 'WORDS-kai', '', null)$q$);
select pg_temp.eq('someone who turned To-do notifications off isn''t told', pg_temp.told(), 'nobody');

-- A child locked out until a parent is verified.
select pg_temp.works('a locked child is shared with', $q$select public.share_with_athlete(pg_temp.round(), pg_temp.id('63'), 'WORDS-lou', '', null)$q$);
select pg_temp.eq('neither a locked child nor their unverified parent is told', pg_temp.told(), 'nobody');

-- The feature off, and a closed round.
select pg_temp.works('(taken back)', $q$select public.take_back_from_athlete(pg_temp.round(), pg_temp.id('31'))$q$);
select pg_temp.works('shared once more', $q$select public.share_with_athlete(pg_temp.round(), pg_temp.id('31'), 'WORDS-one', '', null)$q$);
select pg_temp.set_feature(false);
select pg_temp.eq('nobody is told while Selections is off', pg_temp.told(), 'nobody');
select pg_temp.set_feature(true);
update public.selection_rounds set closed_at = now() where id = pg_temp.round();
select pg_temp.fails('nothing is taken back once the round is closed', $q$select public.take_back_from_athlete(pg_temp.round(), pg_temp.id('31'))$q$);
select pg_temp.fails('and nothing more is shared', $q$select public.share_with_athlete(pg_temp.round(), pg_temp.id('63'), null, null, '{"strengths": true}')$q$);
