-- Tests for 20261209100000_ai_connector_reports.sql: the FirstPass HQ
-- connector's reports, for admins and committee members with a current check
-- (docs/specs/ai-connector.md, AI-3, AI-4 and AI-10). Run on a fresh database
-- with the migrations and seed-members.sql loaded. Prints one line per check.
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

-- Does any answer hold this text anywhere?
create or replace function pg_temp.holds(answer jsonb, words text) returns boolean language sql as
$$ select answer::text ilike '%' || words || '%' $$;

-- ---------------------------------------------------------------------------
-- Sample club: a committee member with a current check (Gale's lapsed in the
-- seed; renewed here), a stood-down one, attendance, a course and absences.
-- Jordan Junior (31) is the child; Kai Senior (32) the adult athlete.
-- ---------------------------------------------------------------------------
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.id('21');
insert into auth.users (id, email, email_confirmed_at) values (pg_temp.id('52'), 'committee.stood@example.test', now());
update public.profiles set status = 'approved', full_name = 'Oak Committee', role = 'committee', wwcc_number = 'WWC0052',
  wwcc_expires_on = public.club_today() + 400, stood_down_at = now() where id = pg_temp.id('52');

insert into public.attendance_sessions (id, team_id, team_name, name, held_at) values
  ('00000000-0000-0000-0000-0000000000e1', pg_temp.id('a1'), 'Sample Squad', 'Tuesday training', now() - interval '3 days'),
  ('00000000-0000-0000-0000-0000000000e2', pg_temp.id('a1'), 'Sample Squad', 'Old training', now() - interval '90 days');
insert into public.attendance_sessions (id, club_wide, team_name, name, held_at) values
  ('00000000-0000-0000-0000-0000000000e3', true, 'Whole club', 'Club night', now() - interval '2 days');
insert into public.attendance_marks (session_id, profile_id, present) values
  ('00000000-0000-0000-0000-0000000000e1', pg_temp.id('31'), true),
  ('00000000-0000-0000-0000-0000000000e1', pg_temp.id('32'), false),
  ('00000000-0000-0000-0000-0000000000e2', pg_temp.id('32'), true),
  ('00000000-0000-0000-0000-0000000000e3', pg_temp.id('31'), true);
insert into public.absence_categories (id, name, sort_order) values ('00000000-0000-0000-0000-0000000000b1', 'Illness', 1);
insert into public.attendance_absences (athlete_id, from_day, to_day, reported_as, category_id) values
  (pg_temp.id('32'), public.club_today() - 3, public.club_today() - 3, 'athlete', '00000000-0000-0000-0000-0000000000b1'),
  (pg_temp.id('31'), public.club_today() - 2, public.club_today() - 2, 'guardian', null);

insert into public.training_requirements (id, season, name, due_on, roles) values
  ('00000000-0000-0000-0000-0000000000d1', 2026, 'Integrity basics', public.club_today() - 1, '{athlete}');
update public.teams set season = 2026;

insert into public.medical_profiles (athlete_id, emergency_contacts, checked_at) values
  (pg_temp.id('32'), '[{"name": "Pat", "relationship": "Partner", "phone": "0400 000 000"}]', now());

select pg_temp.as_member('01');
select pg_temp.works('an admin turns the connector on', 'select public.admin_set_ai_connector(true)');

-- ---------------------------------------------------------------------------
-- Who may ask for reports (AI-10)
-- ---------------------------------------------------------------------------
select pg_temp.as_agent('01');
select pg_temp.works('an admin''s assistant reads the checks report', 'select public.agent_report_checks()');
select pg_temp.as_agent('21');
select pg_temp.works('a checked committee member''s assistant reads the checks report', 'select public.agent_report_checks()');
select pg_temp.works('a checked committee member''s assistant reads the attendance report', 'select public.agent_report_attendance()');
select pg_temp.works('a checked committee member''s assistant reads the integrity report', 'select public.agent_report_integrity()');
select pg_temp.works('a checked committee member''s assistant reads the medical details checks report', 'select public.agent_report_medical_checks()');
select pg_temp.fails_with('a committee member''s assistant can''t read the under 18s report', 'select public.agent_report_juniors()', 'Only admins');
select pg_temp.fails_with('a committee member''s assistant still can''t list members', 'select public.agent_members()', 'report tools');
select pg_temp.as_agent('22');
select pg_temp.fails_with('a committee member with no check yet is refused', 'select public.agent_report_checks()', 'current Working With Children Check');
select pg_temp.as_agent('23');
select pg_temp.fails_with('a committee member exempted with a reason is refused', 'select public.agent_report_attendance()', 'current Working With Children Check');
select pg_temp.as_agent('52');
select pg_temp.fails_with('a stood-down committee member is refused', 'select public.agent_report_integrity()', 'current Working With Children Check');
select pg_temp.as_agent('11');
select pg_temp.fails_with('a coach''s assistant is refused', 'select public.agent_report_checks()', 'current Working With Children Check');
select pg_temp.as_agent('31');
select pg_temp.fails_with('a child''s assistant is refused', 'select public.agent_report_medical_checks()', 'current Working With Children Check');
select pg_temp.as_agent('41');
select pg_temp.fails_with('a parent''s assistant is refused', 'select public.agent_report_attendance()', 'current Working With Children Check');
update public.profiles set wwcc_expires_on = public.club_today() - 1 where id = pg_temp.id('21');
select pg_temp.as_agent('21');
select pg_temp.fails_with('a committee member whose check lapsed is refused at once', 'select public.agent_report_checks()', 'current Working With Children Check');
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.id('21');
select pg_temp.as_member('21');
select pg_temp.fails_with('the app''s own sign-in can''t ask for a connector report', 'select public.agent_report_checks()', 'Only an AI assistant');

-- ---------------------------------------------------------------------------
-- Working With Children Checks
-- ---------------------------------------------------------------------------
select pg_temp.as_agent('21');
select pg_temp.ok('checks: Drew''s lapsed check is listed', (
  select exists (select 1 from jsonb_array_elements(public.agent_report_checks() -> 'to_sort_out') r
                 where r ->> 'name' = 'Drew Lapsed' and r ->> 'check' = 'lapsed')), true);
select pg_temp.ok('checks: totals count the current ones', ((public.agent_report_checks() -> 'totals' ->> 'current')::int >= 5), true);
select pg_temp.ok('checks: an exemption counts as sorted', ((public.agent_report_checks() -> 'totals' ->> 'exempt')::int = 1), true);
select pg_temp.ok('checks: the stood-down committee member is counted', ((public.agent_report_checks() ->> 'stood_down')::int = 1), true);
select pg_temp.ok('checks: no answer holds a check card number', pg_temp.holds(public.agent_report_checks(), 'WWC00'), false);

-- ---------------------------------------------------------------------------
-- Attendance: counts only
-- ---------------------------------------------------------------------------
select pg_temp.ok('attendance: the last four weeks by default', (public.agent_report_attendance() -> 'totals' ->> 'sessions')::int = 2, true);
select pg_temp.ok('attendance: two of three marked present', (public.agent_report_attendance() -> 'totals' ->> 'present_percent')::int = 67, true);
select pg_temp.ok('attendance: one squad', (
  select (public.agent_report_attendance(null, null, 'sample squad') -> 'totals' ->> 'present_percent')::int = 50), true);
select pg_temp.ok('attendance: the whole club''s events', (
  select (public.agent_report_attendance(null, null, 'Whole club') -> 'totals' ->> 'sessions')::int = 1), true);
select pg_temp.ok('attendance: a longer period takes in the old session', (
  select (public.agent_report_attendance(public.club_today() - 120, public.club_today()) -> 'totals' ->> 'sessions')::int = 3), true);
select pg_temp.ok('attendance: absences by reason', (
  select public.agent_report_attendance() -> 'absences_reported_by_reason' @> '[{"reason": "Illness", "absences": 1}, {"reason": "No reason given", "absences": 1}]'), true);
select pg_temp.ok('attendance: nobody is named', pg_temp.holds(public.agent_report_attendance(public.club_today() - 120, public.club_today()), 'Kai')
  or pg_temp.holds(public.agent_report_attendance(public.club_today() - 120, public.club_today()), 'Jordan'), false);
select pg_temp.fails_with('attendance: an unknown squad is refused', $$select public.agent_report_attendance(null, null, 'Nobody')$$, 'No squad or team');
select pg_temp.fails_with('attendance: at most a year', $$select public.agent_report_attendance(public.club_today() - 400, public.club_today())$$, 'at most a year');
select pg_temp.fails_with('attendance: the days the right way round', $$select public.agent_report_attendance(public.club_today(), public.club_today() - 5)$$, 'on or before');

-- ---------------------------------------------------------------------------
-- Integrity training: adults named, children counted
-- ---------------------------------------------------------------------------
select pg_temp.ok('integrity: the course and how many need it', (
  select c ->> 'course' = 'Integrity basics' and (c ->> 'required')::int = 2 and (c ->> 'overdue')::int = 2
  from jsonb_array_elements(public.agent_report_integrity() -> 'courses') c), true);
select pg_temp.ok('integrity: the adult not done is named', (
  select c -> 'adults_not_done' @> '[{"name": "Kai Senior", "status": "not started"}]'
  from jsonb_array_elements(public.agent_report_integrity(2026) -> 'courses') c), true);
select pg_temp.ok('integrity: the child is only counted', (
  select (c ->> 'under_18_not_done')::int = 1 from jsonb_array_elements(public.agent_report_integrity() -> 'courses') c), true);
select pg_temp.ok('integrity: no answer names a child', pg_temp.holds(public.agent_report_integrity(), 'Jordan'), false);
select pg_temp.ok('integrity: another season has no courses', jsonb_array_length(public.agent_report_integrity(2025) -> 'courses') = 0, true);

-- ---------------------------------------------------------------------------
-- Medical details checks: counts only, for everyone
-- ---------------------------------------------------------------------------
select pg_temp.ok('medical: the adult checked this year is current', (
  public.agent_report_medical_checks() -> 'totals' -> 'adults' ->> 'current')::int = 1, true);
select pg_temp.ok('medical: the child is counted as never checked', (
  public.agent_report_medical_checks() -> 'totals' -> 'under_18' ->> 'never_checked')::int = 1, true);
select pg_temp.ok('medical: no names and no details', pg_temp.holds(public.agent_report_medical_checks(), 'Kai')
  or pg_temp.holds(public.agent_report_medical_checks(), 'Partner') or pg_temp.holds(public.agent_report_medical_checks(), '0400'), false);

-- ---------------------------------------------------------------------------
-- Under 18s: admins only, counts only
-- ---------------------------------------------------------------------------
select pg_temp.as_agent('01');
select pg_temp.ok('under 18s: counted', (public.agent_report_juniors() -> 'totals' ->> 'under_18')::int = 1, true);
select pg_temp.ok('under 18s: with a verified parent', (public.agent_report_juniors() -> 'totals' ->> 'with_a_verified_parent_or_guardian')::int = 1, true);
select pg_temp.ok('under 18s: by squad and team', (
  public.agent_report_juniors() -> 'by_squad_or_team' @> '[{"squad_or_team": "Sample Squad", "under_18": 1}]'), true);
select pg_temp.ok('under 18s: no answer names a child or a parent', pg_temp.holds(public.agent_report_juniors(), 'Jordan')
  or pg_temp.holds(public.agent_report_juniors(), 'Logan'), false);

-- ---------------------------------------------------------------------------
-- Every report is logged, with whoever asked (AI-6)
-- ---------------------------------------------------------------------------
select pg_temp.ok('each report is logged with the committee member', exists (
  select 1 from public.ai_connector_log where member_name = 'Gale Committee' and tool = 'report_attendance' and client_id = 'test-assistant'), true);
select pg_temp.ok('a refused report leaves no line', not exists (
  select 1 from public.ai_connector_log where member_name in ('Harper Committee', 'Indy Treasurer', 'Oak Committee', 'Casey Coach')), true);

-- Turned off: refused at once, for the committee too.
select pg_temp.as_member('02');
select pg_temp.works('another admin turns it off', 'select public.admin_set_ai_connector(false)');
select pg_temp.as_agent('21');
select pg_temp.fails_with('turned off: a committee member is refused at once', 'select public.agent_report_checks()', 'hasn''t turned on');

-- ---------------------------------------------------------------------------
-- What the approval page and the app are told
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.ok('access: an admin may ask everything', public.ai_connector_access() ->> 'tools' = 'all', true);
select pg_temp.as_member('21');
select pg_temp.ok('access: a checked committee member may ask for reports', public.ai_connector_access() ->> 'tools' = 'reports', true);
select pg_temp.ok('access: and is told the connector is off', (public.ai_connector_access() ->> 'on')::boolean, false);
select pg_temp.as_member('22');
select pg_temp.ok('access: a committee member with no check may ask nothing', public.ai_connector_access() ->> 'tools' = 'none', true);
select pg_temp.as_member('11');
select pg_temp.ok('access: a coach may ask nothing and isn''t told the switch', public.ai_connector_access() ->> 'tools' = 'none'
  and public.ai_connector_access() -> 'on' = 'null'::jsonb, true);

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('nobody signed in can ask for a report', not has_function_privilege('anon', 'public.agent_report_checks(integer)', 'execute')
  and not has_function_privilege('anon', 'public.agent_report_attendance(date, date, text)', 'execute')
  and not has_function_privilege('anon', 'public.agent_report_integrity(integer)', 'execute')
  and not has_function_privilege('anon', 'public.agent_report_medical_checks()', 'execute')
  and not has_function_privilege('anon', 'public.agent_report_juniors()', 'execute')
  and not has_function_privilege('anon', 'public.ai_connector_access()', 'execute'), true);
select pg_temp.ok('members can''t skip the report checks', not has_function_privilege('authenticated', 'public.agent_begin_reports()', 'execute')
  and not has_function_privilege('authenticated', 'public.agent_open()', 'execute'), true);

-- The fence lets an assistant reach every report, and only through it (AI-1).
select pg_temp.as_agent('21');
select pg_temp.works('the fence lets the reports through', $$select pg_temp.guard('/rpc/agent_report_checks'), pg_temp.guard('/rpc/agent_report_attendance'),
  pg_temp.guard('/rpc/agent_report_integrity'), pg_temp.guard('/rpc/agent_report_medical_checks'), pg_temp.guard('/rpc/agent_report_juniors')$$);
select pg_temp.fails('the fence refuses the app''s own report functions', $$select pg_temp.guard('/rpc/report_members')$$);
select pg_temp.fails('the fence refuses the access check', $$select pg_temp.guard('/rpc/ai_connector_access')$$);
select set_config('request.path', '', false);
