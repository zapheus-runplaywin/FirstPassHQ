-- Tests for 20261208400000_ai_connector.sql: the FirstPass HQ connector for AI
-- assistants, admin pilot (docs/specs/ai-connector.md). Run on a fresh
-- database with the migrations and seed-members.sql loaded. Prints one line
-- per check.
--
-- An AI assistant's sign-in is a member's sign-in with a client_id in its
-- claims: pg_temp.as_agent sets both. The app's own sign-ins have none.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false),
          set_config('request.jwt.claims', '{}', false) $$;
create or replace function pg_temp.as_agent(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false),
          set_config('request.jwt.claims', '{"client_id": "test-assistant"}', false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.fails_with(label text, statement text, words text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then
     return case when sqlerrm like '%' || words || '%' then 'PASS ' else 'FAIL ' end || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.guard(p_path text) returns void language sql as
$$ select set_config('request.path', p_path, false); select public.agent_request_guard() $$;

-- ---------------------------------------------------------------------------
-- Sample join requests: two adults, one child, a committee request and two
-- people with the same name.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, email_confirmed_at) values
  (pg_temp.id('71'), 'riley.request@example.test', now()),
  (pg_temp.id('72'), 'sam.young@example.test', now()),
  (pg_temp.id('73'), 'pat.committee@example.test', now()),
  (pg_temp.id('74'), 'quinn.one@example.test', now()),
  (pg_temp.id('75'), 'quinn.two@example.test', now()),
  (pg_temp.id('76'), 'avery.athlete@example.test', now()),
  (pg_temp.id('77'), 'jules.nodob@example.test', now());
update public.profiles set full_name = 'Riley Request', status = 'pending', join_requested_at = now() - interval '2 days',
  requested_role = 'coach', requested_team_id = pg_temp.id('a2'), declared_date_of_birth = '1990-05-01',
  playhq_email = 'riley@playhq.example' where id = pg_temp.id('71');
update public.profiles set full_name = 'Sam Young', status = 'pending', join_requested_at = now() - interval '1 day',
  requested_role = 'athlete', declared_date_of_birth = public.club_today() - interval '15 years' where id = pg_temp.id('72');
update public.profiles set full_name = 'Pat Committee', status = 'pending', join_requested_at = now(),
  requested_role = 'committee', declared_date_of_birth = '1980-01-01' where id = pg_temp.id('73');
update public.profiles set full_name = 'Quinn Twin', status = 'pending', join_requested_at = now(),
  requested_role = 'guest', declared_date_of_birth = '1985-01-01' where id in (pg_temp.id('74'), pg_temp.id('75'));
update public.profiles set full_name = 'Avery Athlete', status = 'pending', join_requested_at = now(),
  requested_role = 'athlete', requested_team_id = pg_temp.id('a1'),
  date_of_birth = public.club_today() - interval '25 years' where id = pg_temp.id('76');
update public.profiles set full_name = 'Jules Nodob', status = 'pending', join_requested_at = now(),
  requested_role = 'athlete', declared_date_of_birth = public.club_today() - interval '30 years' where id = pg_temp.id('77');

insert into public.calendars (id, name, in_hq) values ('00000000-0000-0000-0000-0000000000c1', 'Club calendar', true);
insert into public.hq_calendar_events (calendar_id, title, starts_at, ends_at, all_day, location, note, status) values
  ('00000000-0000-0000-0000-0000000000c1', 'Club training night', now() + interval '3 days', now() + interval '3 days 2 hours', false, 'Main court', 'Private note for the club', 'on'),
  ('00000000-0000-0000-0000-0000000000c1', 'Suggested social', now() + interval '4 days', now() + interval '4 days 2 hours', false, null, null, 'suggested'),
  ('00000000-0000-0000-0000-0000000000c1', 'Presentation night', now() + interval '40 days', now() + interval '40 days 3 hours', false, null, null, 'on');

-- ---------------------------------------------------------------------------
-- Telling an assistant's sign-in from the app's own (AI-1)
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.ok('the app''s own sign-in is not an assistant', public.is_agent_session(), false);
select pg_temp.as_agent('01');
select pg_temp.ok('a sign-in with a client_id is an assistant', public.is_agent_session(), true);

-- ---------------------------------------------------------------------------
-- The fence: the pre-request check (AI-1)
-- ---------------------------------------------------------------------------
select pg_temp.ok('the pre-request check is set on authenticator', public.agent_fence_ready(), true);
select pg_temp.as_member('01');
select pg_temp.works('the app may read a table', $$select pg_temp.guard('/profiles')$$);
select pg_temp.works('the app may call any function', $$select pg_temp.guard('/rpc/admin_save_member')$$);
select pg_temp.as_agent('01');
select pg_temp.works('an assistant may call a connector question', $$select pg_temp.guard('/rpc/agent_members')$$);
select pg_temp.fails_with('an assistant may not read a table', $$select pg_temp.guard('/profiles')$$, 'connector''s own questions');
select pg_temp.fails_with('an assistant may not call an admin function', $$select pg_temp.guard('/rpc/admin_save_member')$$, 'connector''s own questions');
select pg_temp.fails_with('an assistant may not use GraphQL', $$select pg_temp.guard('/rpc/graphql')$$, 'connector''s own questions');
select pg_temp.fails_with('an assistant may not slip past the pattern', $$select pg_temp.guard('/rpc/agent_members/../admin_save_member')$$, 'connector''s own questions');
select pg_temp.fails_with('an assistant with no path is refused', $$select pg_temp.guard('')$$, 'connector''s own questions');
-- PostgREST runs the check as each request's own role.
select set_config('request.path', '/rpc/club_policies', false);
select pg_temp.as_member('01');
set role anon;
select pg_temp.works('a signed-out visitor passes the pre-request check', $$select public.agent_request_guard()$$);
reset role;
set role service_role;
select pg_temp.works('the service role passes the pre-request check', $$select public.agent_request_guard()$$);
reset role;
select pg_temp.as_agent('01');
set role authenticated;
select pg_temp.fails_with('an assistant is refused as its own role', $$select public.agent_request_guard()$$, 'connector''s own questions');
reset role;
select pg_temp.ok('a signed-out visitor cannot run is_agent_session itself',
  has_function_privilege('anon', 'public.is_agent_session()', 'execute'), false);
select set_config('request.path', '', false);

-- ---------------------------------------------------------------------------
-- The fence: every table, the file store and live updates (AI-1)
-- ---------------------------------------------------------------------------
select pg_temp.ok('every table with row security refuses an assistant''s sign-in', (
  select count(*) = 0
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relrowsecurity
    and not exists (
      select 1 from pg_policies p
      where p.schemaname = 'public' and p.tablename = c.relname
        and p.policyname = 'no AI assistant sign-ins' and p.permissive = 'RESTRICTIVE')), true);
select pg_temp.ok('every table in public has row security', (
  select count(*) = 0 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity), true);
select pg_temp.ok('the file store refuses an assistant''s sign-in', exists (
  select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
    and policyname = 'no AI assistant sign-ins' and permissive = 'RESTRICTIVE'), true);

select pg_temp.as_member('01');
set role authenticated;
select pg_temp.ok('the admin in the app reads profiles', (select count(*) > 0 from public.profiles), true);
select pg_temp.as_agent('01');
select pg_temp.ok('the admin''s assistant reads no profiles', (select count(*) = 0 from public.profiles), true);
select pg_temp.ok('the admin''s assistant reads no injuries', (select count(*) = 0 from public.injuries), true);
with changed as (update public.club_settings set club_name = 'Hacked' where id returning 1)
select pg_temp.ok('the admin''s assistant changes no row', (select count(*) = 0 from changed), true);
select pg_temp.fails('the admin''s assistant adds no row', $$insert into public.personal_tasks (profile_id, title) values ('00000000-0000-0000-0000-000000000001', 'Sneaky')$$);
reset role;
select pg_temp.ok('the club name is unchanged', (select club_name is distinct from 'Hacked' from public.club_settings where id), true);

-- ---------------------------------------------------------------------------
-- Turning the connector on and off (AI-2)
-- ---------------------------------------------------------------------------
select pg_temp.as_agent('01');
select pg_temp.fails_with('off by default: an assistant is refused', 'select public.agent_club_overview()', 'hasn''t turned on the AI connector');
select pg_temp.fails('an assistant can''t turn the connector on', 'select public.admin_set_ai_connector(true)');
select pg_temp.as_member('11');
select pg_temp.fails('a coach can''t turn the connector on', 'select public.admin_set_ai_connector(true)');
select pg_temp.fails('a coach can''t see the connector screen', 'select public.admin_ai_connector()');
select pg_temp.as_member('21');
select pg_temp.fails('the committee can''t turn the connector on', 'select public.admin_set_ai_connector(true)');
select pg_temp.as_member('01');
select pg_temp.ok('the admin sees it off', (select (public.admin_ai_connector() ->> 'on')::boolean), false);
select pg_temp.works('the admin turns it on', 'select public.admin_set_ai_connector(true)');
select pg_temp.ok('it is on, by Alex Admin', (select ai_connector_on and ai_connector_changed_by_name = 'Alex Admin' from public.club_settings where id), true);
select pg_temp.ok('turning it on is in the use log', exists (
  select 1 from public.ai_connector_log where tool = 'turned on' and member_name = 'Alex Admin'), true);

-- ---------------------------------------------------------------------------
-- Admins only, at the moment of each call (AI-3)
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.fails_with('the app''s own sign-in can''t ask a connector question', 'select public.agent_club_overview()', 'Only an AI assistant');
select pg_temp.as_agent('11');
select pg_temp.fails_with('a coach''s assistant is refused', 'select public.agent_club_overview()', 'Only admins');
select pg_temp.as_agent('21');
select pg_temp.fails_with('a committee member''s assistant is refused', 'select public.agent_members()', 'Only admins');
select pg_temp.as_agent('31');
select pg_temp.fails_with('a child''s assistant is refused', 'select public.agent_members()', 'Only admins');
update public.profiles set stood_down_at = now() where id = pg_temp.id('02');
select pg_temp.as_agent('02');
select pg_temp.fails_with('a stood-down admin''s assistant is refused', 'select public.agent_members()', 'Only admins');
update public.profiles set stood_down_at = null where id = pg_temp.id('02');
select pg_temp.works('the same admin, back in post', 'select public.agent_members()');
update public.profiles set status = 'rejected' where id = pg_temp.id('02');
select pg_temp.fails_with('an admin whose access was removed is refused at once', 'select public.agent_members()', 'Only admins');
update public.profiles set status = 'approved' where id = pg_temp.id('02');

-- Without the pre-request check in place the connector stays shut.
alter role authenticator reset pgrst.db_pre_request;
select pg_temp.as_agent('01');
select pg_temp.fails_with('without the fence the connector stays shut', 'select public.agent_club_overview()', 'isn''t ready');
alter role authenticator set pgrst.db_pre_request = 'public.agent_request_guard';
select pg_temp.works('with the fence back it answers', 'select public.agent_club_overview()');

-- ---------------------------------------------------------------------------
-- What the admin's assistant reads, and never a child's details (AI-4, AI-5)
-- ---------------------------------------------------------------------------
select pg_temp.as_agent('01');
create temp table answers as select
  public.agent_club_overview() as overview,
  public.agent_members() as members,
  public.agent_members('athlete') as athletes,
  public.agent_members(null, 'sample team') as team,
  public.agent_join_requests() as requests,
  public.agent_screening_checks() as checks,
  public.agent_squads_and_teams() as squads,
  public.agent_upcoming_events() as events,
  public.agent_upcoming_events(60) as events60;
grant select on answers to public;

select pg_temp.ok('the overview counts one approved member under 18', (select (overview ->> 'approved_members_under_18')::int = 1 from answers), true);
select pg_temp.ok('the overview counts the child''s join request apart', (select (overview ->> 'join_requests_waiting_under_18')::int = 1 from answers), true);
select pg_temp.ok('the overview counts the adults'' join requests', (select (overview ->> 'join_requests_waiting')::int = 6 from answers), true);
select pg_temp.ok('the overview counts athletes by role', (select (overview -> 'members_by_role' ->> 'athlete')::int = 2 from answers), true);
select pg_temp.ok('members lists adults by name', (select members::text like '%Kai Senior%' from answers), true);
select pg_temp.ok('members lists the coach with their squads and teams', (select members::text like '%Casey Coach%Sample Squad%' from answers), true);
select pg_temp.ok('athletes: one adult, the child only counted', (select jsonb_array_length(athletes -> 'adults') = 1 and (athletes ->> 'under_18_also_matching')::int = 1 from answers), true);
select pg_temp.ok('a squad or team by name, any case', (select team::text like '%Casey Coach%' and team::text not like '%Emery Manager%' from answers), true);
select pg_temp.ok('join requests list adults with the team asked for', (select requests::text like '%Riley Request%Sample Team%' from answers), true);
select pg_temp.ok('join requests count the child', (select (requests ->> 'under_18_waiting')::int = 1 from answers), true);
select pg_temp.ok('a lapsed check is listed', (select checks::text like '%Drew Lapsed%lapsed%' from answers), true);
select pg_temp.ok('a missing admin check is listed', (select checks::text like '%Blair Admin%missing%' from answers), true);
select pg_temp.ok('a current check is not listed', (select checks::text not like '%Casey Coach%' from answers), true);
select pg_temp.ok('an exemption is not listed', (select checks::text not like '%Indy Treasurer%' from answers), true);
select pg_temp.ok('squads and teams count athletes and children', (
  select (x ->> 'athletes')::int = 2 and (x ->> 'athletes_under_18')::int = 1
  from answers, jsonb_array_elements(squads -> 'squads_and_teams') x where x ->> 'name' = 'Sample Squad'), true);
select pg_temp.ok('squads and teams name the staff', (select squads::text like '%Casey Coach%' from answers), true);
select pg_temp.ok('events: the training night, not the suggestion', (select events::text like '%Club training night%' and events::text not like '%Suggested social%' from answers), true);
select pg_temp.ok('events: never the note', (select events::text not like '%Private note%' from answers), true);
select pg_temp.ok('events: 14 days by default, 60 when asked', (select events::text not like '%Presentation night%' and events60::text like '%Presentation night%' from answers), true);

select pg_temp.ok('no answer names a child', (select (a::text) not like '%Jordan%' and (a::text) not like '%Sam Young%' from answers a), true);
select pg_temp.ok('join requests give an adult''s emails and date of birth, to match in PlayHQ', (
  select requests::text like '%riley.request@example.test%' and requests::text like '%riley@playhq.example%'
    and requests::text like '%1990-05-01%' from answers), true);
select pg_temp.ok('no answer holds a child''s email or date of birth', (
  select a::text not like '%sam.young%' and a::text not like '%' || (select date_of_birth::text from public.profiles where id = pg_temp.id('31')) || '%'
    and a::text not like '%' || (select declared_date_of_birth::text from public.profiles where id = pg_temp.id('72')) || '%'
  from answers a), true);
select pg_temp.ok('only join requests hold emails', (
  select (overview::text || members::text || athletes::text || team::text || checks::text || squads::text || events::text) not like '%@%' from answers), true);
select pg_temp.ok('no approved member''s date of birth is given', (
  select (overview::text || members::text || athletes::text || team::text || checks::text || squads::text || events::text)
    not like '%' || (select date_of_birth::text from public.profiles where id = pg_temp.id('32')) || '%' from answers), true);
select pg_temp.ok('no answer holds a check card number', (
  select not exists (select 1 from public.profiles p where coalesce(trim(p.wwcc_number), '') <> '' and a::text like '%' || p.wwcc_number || '%')
  from answers a), true);
select pg_temp.fails_with('an unknown role is refused', $$select public.agent_members('captain')$$, 'Unknown role');

-- ---------------------------------------------------------------------------
-- Approving an adult's join request (AI-7)
-- ---------------------------------------------------------------------------
select pg_temp.as_agent('01');
select pg_temp.fails_with('no approval without a PlayHQ match', $$select public.agent_approve_join_request('Riley Request')$$, 'PlayHQ export first');
select pg_temp.fails_with('no approval when PlayHQ has another date of birth', $$select public.agent_approve_join_request('Riley Request', '1990-05-02')$$, 'isn''t the one');
select pg_temp.ok('Riley is still waiting after a mismatch', (select status = 'pending' and verified_at is null from public.profiles where id = pg_temp.id('71')), true);
select pg_temp.works('approves an adult coach as asked, matched in PlayHQ', $$select public.agent_approve_join_request('riley request', '1990-05-01', 'Registration 12345')$$);
select pg_temp.ok('Riley is verified against PlayHQ, by the admin, noting the assistant', (
  select verification_method = 'playhq' and verified_by = pg_temp.id('01')
    and verification_note like '%AI assistant%Registration 12345%'
  from public.profiles where id = pg_temp.id('71')), true);
select pg_temp.ok('Riley''s date of birth is recorded as checked, by the admin', (
  select date_of_birth = '1990-05-01' and date_of_birth_recorded_by = pg_temp.id('01')
  from public.profiles where id = pg_temp.id('71')), true);
select pg_temp.ok('Riley is approved as a coach', (select status = 'approved' and role = 'coach' from public.profiles where id = pg_temp.id('71')), true);
select pg_temp.ok('Riley is placed in the team asked for', exists (
  select 1 from public.team_members where profile_id = pg_temp.id('71') and team_id = pg_temp.id('a2') and team_role = 'coach'), true);
select pg_temp.ok('and in its squad', exists (
  select 1 from public.team_members where profile_id = pg_temp.id('71') and team_id = pg_temp.id('a1') and team_role = 'coach'), true);
select pg_temp.ok('Riley, with no check, can''t act as a coach yet', (
  select not public.is_cleared(pg_temp.id('71'))), true);
select pg_temp.works('approves an adult athlete with a checked date of birth', format($$select public.agent_approve_join_request('Avery Athlete', %L)$$, (select date_of_birth from public.profiles where id = pg_temp.id('76'))));
select pg_temp.ok('Avery is approved in the squad asked for', exists (
  select 1 from public.team_members where profile_id = pg_temp.id('76') and team_id = pg_temp.id('a1') and team_role = 'athlete'), true);
select pg_temp.works('an athlete''s date of birth, matched in PlayHQ, is recorded and they''re approved', format($$select public.agent_approve_join_request('Jules Nodob', %L)$$, (select declared_date_of_birth from public.profiles where id = pg_temp.id('77'))));
select pg_temp.ok('Jules is approved with a checked date of birth', (select status = 'approved' and date_of_birth = declared_date_of_birth from public.profiles where id = pg_temp.id('77')), true);
select pg_temp.fails_with('a child''s request is never approved or named', format($$select public.agent_approve_join_request('Sam Young', %L)$$, (select declared_date_of_birth from public.profiles where id = pg_temp.id('72'))), 'No join request from an adult');
select pg_temp.ok('Sam is still waiting', (select status = 'pending' from public.profiles where id = pg_temp.id('72')), true);
select pg_temp.fails_with('a committee request stays in HQ', $$select public.agent_approve_join_request('Pat Committee', '1980-01-01')$$, 'approved in FirstPass HQ');
select pg_temp.fails_with('two requests with one name stay in HQ', $$select public.agent_approve_join_request('Quinn Twin', '1985-01-01')$$, 'More than one');
select pg_temp.fails_with('a name with no request is refused', $$select public.agent_approve_join_request('Nobody Here', '1985-01-01')$$, 'No join request');
select pg_temp.fails_with('an approved member isn''t approved again', $$select public.agent_approve_join_request('Kai Senior', '2001-12-08')$$, 'No join request');
select pg_temp.as_agent('11');
select pg_temp.fails_with('a coach''s assistant approves nobody', $$select public.agent_approve_join_request('Pat Committee', '1980-01-01')$$, 'Only admins');

-- ---------------------------------------------------------------------------
-- The use log (AI-6)
-- ---------------------------------------------------------------------------
select pg_temp.ok('each answer is logged with the assistant', (
  select count(distinct tool) = 6 from public.ai_connector_log
  where client_id = 'test-assistant' and member_name = 'Alex Admin'
    and tool in ('club_overview', 'members', 'join_requests', 'screening_checks', 'squads_and_teams', 'upcoming_events')), true);
select pg_temp.ok('each approval is logged', (
  select count(*) = 3 from public.ai_connector_log where tool = 'approve_join_request'), true);
select pg_temp.ok('a refused call leaves no line', not exists (
  select 1 from public.ai_connector_log where member_name in ('Casey Coach', 'Gale Committee')), true);
select pg_temp.as_member('02');
select pg_temp.ok('every admin reads the log', (select jsonb_array_length(public.admin_ai_connector() -> 'uses') > 8), true);
select pg_temp.as_agent('01');
select pg_temp.fails('an assistant can''t read the log', 'select public.admin_ai_connector()');

-- Turning it off refuses the next call at once.
select pg_temp.as_member('02');
select pg_temp.works('another admin turns it off', 'select public.admin_set_ai_connector(false)');
select pg_temp.as_agent('01');
select pg_temp.fails_with('turned off: refused at once', 'select public.agent_members()', 'hasn''t turned on');

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('nobody signed in can ask a connector question', not has_function_privilege('anon', 'public.agent_members(text, text)', 'execute'), true);
select pg_temp.ok('nobody signed in can approve', not has_function_privilege('anon', 'public.agent_approve_join_request(text, date, text)', 'execute'), true);
select pg_temp.ok('members can''t read the log directly', not has_table_privilege('authenticated', 'public.ai_connector_log', 'select'), true);
select pg_temp.ok('members can''t write the log directly', not has_function_privilege('authenticated', 'public.agent_log(text, integer)', 'execute'), true);
select pg_temp.ok('members can''t skip the checks', not has_function_privilege('authenticated', 'public.agent_begin()', 'execute'), true);
select pg_temp.ok('nobody signed in can turn it on', not has_function_privilege('anon', 'public.admin_set_ai_connector(boolean)', 'execute'), true);
