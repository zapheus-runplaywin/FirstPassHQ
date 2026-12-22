-- Tests for 20261219500000_explained_absences.sql: the attendance report tells
-- explained absences from unexplained ones, locked in when the coach takes the
-- register (docs/specs/attendance.md, ATT-9), and lists each reported absence
-- with its reason, and the details typed with it through a function of their own. Admins and committee members with a
-- current check read them; nobody else does. Run on a fresh database with the
-- migrations and seed-members.sql loaded. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;

-- The period the report covers.
create or replace function pg_temp.marks() returns table (session_id uuid, athlete_id uuid, explained_by uuid, reported_late_by uuid) language sql as
$$ select * from public.attendance_absence_marks(public.club_today() - 30, public.club_today()) $$;
create or replace function pg_temp.mark(session text, athlete text)
returns table (explained boolean, late boolean) language sql as
$$ select m.explained_by is not null, m.reported_late_by is not null from pg_temp.marks() m
   where m.session_id = pg_temp.id(session) and m.athlete_id = pg_temp.id(athlete) $$;

-- Four squad sessions at noon, club time, 10, 8, 6 and 4 days ago, each
-- register taken an hour after the session.
insert into public.attendance_sessions (id, team_id, team_name, name, held_at, taken_by)
select pg_temp.id(s.id), pg_temp.id('a1'), 'Sample Squad', s.name,
  ((public.club_today() - s.ago)::timestamp + time '12:00') at time zone public.club_timezone(),
  pg_temp.id('11')
from (values ('d1', 'Monday training', 10), ('d2', 'Wednesday training', 8),
             ('d3', 'Friday training', 6), ('d4', 'Sunday training', 4)) as s(id, name, ago);
create or replace function pg_temp.held(session text) returns timestamptz language sql as
$$ select held_at from public.attendance_sessions where id = pg_temp.id(session) $$;

insert into public.attendance_marks (session_id, profile_id, present, marked_by, marked_at)
select pg_temp.id(m.session), pg_temp.id(m.athlete), m.present, pg_temp.id('11'),
  pg_temp.held(m.session) + interval '1 hour'
from (values ('d1', '31', false), ('d1', '32', false), ('d2', '31', false), ('d2', '32', true),
             ('d3', '31', false), ('d3', '32', true), ('d4', '31', true), ('d4', '32', false))
  as m(session, athlete, present);

-- Jordan's parent reported d1 a day ahead (explains it); Jordan reported d2
-- ahead and withdrew it after the register (still explains it); Jordan
-- reported d3 ahead and withdrew it before the register (doesn't).
insert into public.attendance_absences (id, athlete_id, from_day, to_day, category_id, reason,
  reported_by, reported_by_name, reported_as, created_at, withdrawn_at)
values
  (pg_temp.id('e1'), pg_temp.id('31'), public.club_today() - 10, public.club_today() - 10,
   (select id from public.absence_categories where name = 'Personal illness'), 'Has a temperature',
   pg_temp.id('41'), 'Logan Parent', 'guardian', pg_temp.held('d1') - interval '1 day', null),
  (pg_temp.id('e2'), pg_temp.id('31'), public.club_today() - 8, public.club_today() - 8,
   (select id from public.absence_categories where name = 'School or uni exam'), null,
   pg_temp.id('31'), 'Jordan Junior', 'athlete', pg_temp.held('d2') - interval '1 day',
   pg_temp.held('d2') + interval '2 hours'),
  (pg_temp.id('e3'), pg_temp.id('31'), public.club_today() - 6, public.club_today() - 6,
   (select id from public.absence_categories where name = 'Planned event'), null,
   pg_temp.id('31'), 'Jordan Junior', 'athlete', pg_temp.held('d3') - interval '2 days',
   pg_temp.held('d3') - interval '1 day');

-- Kai, an adult, reports d1 after the register was taken: allowed, but d1 stays unexplained.
select pg_temp.as_member('32');
select pg_temp.works('an athlete can still report a day the register has been taken for',
  $q$select public.report_absence(pg_temp.id('32'), public.club_today() - 10, public.club_today() - 9,
       (select id from public.absence_categories where name = 'Work commitment'), null)$q$);

-- Who reads them
select pg_temp.as_member('01');
select pg_temp.ok('admin sees the five absent marks', (select count(*) = 5 from pg_temp.marks()), true);
select pg_temp.ok('present marks are not absences',
  (select count(*) = 0 from pg_temp.marks() where session_id = pg_temp.id('d4') and athlete_id = pg_temp.id('31')), true);
select pg_temp.ok('admin sees the reported absences, withdrawn ones included',
  (select count(*) = 4 from public.absence_report_details(public.club_today() - 30, public.club_today())), true);

-- Explained or unexplained
select pg_temp.ok('reported before the register: explained', (select explained from pg_temp.mark('d1', '31')), true);
select pg_temp.ok('no report: unexplained', (select explained from pg_temp.mark('d4', '32')), false);
select pg_temp.ok('reported after the register: still unexplained', (select explained from pg_temp.mark('d1', '32')), false);
select pg_temp.ok('and the late report shows beside it', (select late from pg_temp.mark('d1', '32')), true);
select pg_temp.ok('the late report is Kai''s',
  (select a.athlete_id = pg_temp.id('32') and a.reported_as = 'athlete'
   from pg_temp.marks() m join public.attendance_absences a on a.id = m.reported_late_by
   where m.session_id = pg_temp.id('d1') and m.athlete_id = pg_temp.id('32')), true);
select pg_temp.ok('withdrawn after the register: still explained', (select explained from pg_temp.mark('d2', '31')), true);
select pg_temp.ok('withdrawn before the register: unexplained', (select explained from pg_temp.mark('d3', '31')), false);
select pg_temp.ok('a withdrawn report is never shown as late', (select late from pg_temp.mark('d3', '31')), false);
select pg_temp.ok('an absence on another day explains nothing',
  (select count(*) = 0 from pg_temp.marks() where explained_by = pg_temp.id('e1') and session_id <> pg_temp.id('d1')), true);
select pg_temp.ok('outside the period nothing shows',
  (select count(*) = 0 from public.attendance_absence_marks(public.club_today() - 3, public.club_today())), true);

-- Reported absences: the reason and who reported it, never the details
select pg_temp.ok('the reason, who reported it and when',
  (select category = 'Personal illness' and reported_as = 'guardian' and withdrawn_at is null
     and reported_at = pg_temp.held('d1') - interval '1 day'
   from public.absence_report_details(public.club_today() - 30, public.club_today()) where id = pg_temp.id('e1')), true);
select pg_temp.ok('a withdrawn absence says when',
  (select withdrawn_at is not null from public.absence_report_details(public.club_today() - 30, public.club_today())
   where id = pg_temp.id('e2')), true);
select pg_temp.ok('admin reads the details a family typed',
  (select count(*) = 1 from public.absence_report_typed_details(public.club_today() - 30, public.club_today())
   where absence_id = pg_temp.id('e1') and details = 'Has a temperature'), true);
select pg_temp.ok('an absence with no details is left out',
  (select count(*) = 0 from public.absence_report_typed_details(public.club_today() - 30, public.club_today())
   where absence_id = pg_temp.id('e2')), true);
select pg_temp.ok('and only for the period asked for',
  (select count(*) = 0 from public.absence_report_typed_details(public.club_today() - 3, public.club_today())), true);

-- The coach changes the mark: worked out again from then. Kai present at d1, then absent again.
select pg_temp.as_member('11');
select pg_temp.works('coach marks Kai present at d1',
  $q$select public.save_attendance(pg_temp.id('d1'), null, 'Monday training', pg_temp.held('d1'),
       jsonb_build_array(jsonb_build_object('profile_id', pg_temp.id('32'), 'present', true)))$q$);
select pg_temp.works('coach saves the register again without changing Jordan',
  $q$select public.save_attendance(pg_temp.id('d3'), null, 'Friday training', pg_temp.held('d3'),
       jsonb_build_array(jsonb_build_object('profile_id', pg_temp.id('31'), 'present', false)))$q$);
select pg_temp.works('coach marks Kai absent at d1 again',
  $q$select public.save_attendance(pg_temp.id('d1'), null, 'Monday training', pg_temp.held('d1'),
       jsonb_build_array(jsonb_build_object('profile_id', pg_temp.id('32'), 'present', false)))$q$);
select pg_temp.as_member('01');
select pg_temp.ok('a mark the coach changes is worked out again: explained by Kai''s report',
  (select explained from pg_temp.mark('d1', '32')), true);
select pg_temp.ok('saving the register again without changing a mark keeps it unexplained',
  (select explained from pg_temp.mark('d3', '31')), false);

-- Nobody else reads them, both ways
select pg_temp.as_member('21');
select pg_temp.ok('committee with a lapsed check sees no marks', (select count(*) = 0 from pg_temp.marks()), true);
select pg_temp.ok('committee with a lapsed check sees no reported absences',
  (select count(*) = 0 from public.absence_report_details(public.club_today() - 30, public.club_today())), true);
select pg_temp.ok('committee with a lapsed check reads no details',
  (select count(*) = 0 from public.absence_report_typed_details(public.club_today() - 30, public.club_today())), true);
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.id('21');
select pg_temp.ok('committee with a current check sees the marks', (select count(*) = 5 from pg_temp.marks()), true);
select pg_temp.ok('committee with a current check sees the reported absences',
  (select count(*) = 4 from public.absence_report_details(public.club_today() - 30, public.club_today())), true);
select pg_temp.ok('committee with a current check reads the details',
  (select count(*) > 0 from public.absence_report_typed_details(public.club_today() - 30, public.club_today())), true);

select pg_temp.as_member('11');
select pg_temp.ok('coach sees no marks here', (select count(*) = 0 from pg_temp.marks()), true);
select pg_temp.ok('coach sees no reported absences here',
  (select count(*) = 0 from public.absence_report_details(public.club_today() - 30, public.club_today())), true);
select pg_temp.ok('coach reads no details here',
  (select count(*) = 0 from public.absence_report_typed_details(public.club_today() - 30, public.club_today())), true);
select pg_temp.as_member('13');
select pg_temp.ok('manager sees no marks', (select count(*) = 0 from pg_temp.marks()), true);
select pg_temp.ok('manager reads no details here',
  (select count(*) = 0 from public.absence_report_typed_details(public.club_today() - 30, public.club_today())), true);
select pg_temp.as_member('14');
select pg_temp.ok('physio sees no marks', (select count(*) = 0 from pg_temp.marks()), true);
select pg_temp.ok('physio reads no details',
  (select count(*) = 0 from public.absence_report_typed_details(public.club_today() - 30, public.club_today())), true);
select pg_temp.as_member('31');
select pg_temp.ok('athlete sees no marks, not even their own', (select count(*) = 0 from pg_temp.marks()), true);
select pg_temp.ok('athlete sees no reported absences here',
  (select count(*) = 0 from public.absence_report_details(public.club_today() - 30, public.club_today())), true);
select pg_temp.ok('athlete reads no details here',
  (select count(*) = 0 from public.absence_report_typed_details(public.club_today() - 30, public.club_today())), true);
select pg_temp.as_member('41');
select pg_temp.ok('parent sees no marks', (select count(*) = 0 from pg_temp.marks()), true);
select pg_temp.ok('parent sees no reported absences here',
  (select count(*) = 0 from public.absence_report_details(public.club_today() - 30, public.club_today())), true);
select pg_temp.ok('parent reads no details here',
  (select count(*) = 0 from public.absence_report_typed_details(public.club_today() - 30, public.club_today())), true);
select pg_temp.as_member('22');
select pg_temp.ok('committee with no check sees no marks', (select count(*) = 0 from pg_temp.marks()), true);
select pg_temp.ok('committee with no check reads no details',
  (select count(*) = 0 from public.absence_report_typed_details(public.club_today() - 30, public.club_today())), true);
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.ok('nobody signed in sees no marks', (select count(*) = 0 from pg_temp.marks()), true);
select pg_temp.ok('nobody signed in reads no details',
  (select count(*) = 0 from public.absence_report_typed_details(public.club_today() - 30, public.club_today())), true);
select pg_temp.ok('anon may not call the report',
  (select not has_function_privilege('anon', 'public.attendance_absence_marks(date, date)', 'execute')
     and not has_function_privilege('anon', 'public.absence_report_details(date, date)', 'execute')
     and not has_function_privilege('anon', 'public.absence_report_typed_details(date, date)', 'execute')), true);
