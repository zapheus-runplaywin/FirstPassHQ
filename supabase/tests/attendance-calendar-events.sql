-- Tests for 20261221500000_attendance_calendar_events.sql: each register can
-- be linked to its calendar event, once for each event and group (ATT-10),
-- and athletes count only from the day they joined the squad or team (ATT-11).
-- Run on a fresh database with the migrations and seed-members.sql loaded.
-- Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.at(ago int) returns timestamptz language sql as
$$ select ((public.club_today() - ago)::timestamp + time '18:00') at time zone public.club_timezone() $$;
create or replace function pg_temp.marks(n text) returns jsonb language sql as
$$ select jsonb_build_array(
     jsonb_build_object('profile_id', pg_temp.id('31'), 'present', true),
     jsonb_build_object('profile_id', pg_temp.id(n), 'present', false)) $$;

-- Kai (32) joined the squad 5 days ago; Jordan (31) has been in it a while.
update public.team_members set created_at = pg_temp.at(5) - interval '6 hours'
  where team_id = pg_temp.id('a1') and profile_id = pg_temp.id('32');
update public.team_members set created_at = pg_temp.at(60)
  where team_id = pg_temp.id('a1') and profile_id = pg_temp.id('31');

-- One register for each calendar event
select pg_temp.as_member('11');
select pg_temp.works('coach takes the register for a calendar event',
  $q$select public.save_attendance(null, pg_temp.id('a1'), 'Tuesday training', pg_temp.at(3), pg_temp.marks('32'), 'uid-1:2026-12-15T10:00:00.000Z')$q$);
select pg_temp.ok('the register is linked to the event',
  (select count(*) = 1 from public.attendance_sessions where event_key = 'uid-1:2026-12-15T10:00:00.000Z'), true);
select pg_temp.works('the same register sent again updates it',
  $q$select public.save_attendance(null, pg_temp.id('a1'), 'Tuesday training', pg_temp.at(3), pg_temp.marks('32'), 'uid-1:2026-12-15T10:00:00.000Z')$q$);
select pg_temp.ok('still one register for the event',
  (select count(*) = 1 from public.attendance_sessions where event_key = 'uid-1:2026-12-15T10:00:00.000Z'), true);
select pg_temp.fails('a second register for the same event and squad is refused',
  $q$select public.save_attendance(null, pg_temp.id('a1'), 'Tuesday', pg_temp.at(3) + interval '1 minute', pg_temp.marks('32'), 'uid-1:2026-12-15T10:00:00.000Z')$q$);
select pg_temp.works('the same event for another team is a register of its own',
  $q$select public.save_attendance(null, pg_temp.id('a2'), 'Tuesday training', pg_temp.at(3),
       jsonb_build_array(jsonb_build_object('profile_id', pg_temp.id('31'), 'present', true)), 'uid-1:2026-12-15T10:00:00.000Z')$q$);
select pg_temp.works('a register with no event still saves (five arguments, older apps)',
  $q$select public.save_attendance(null, pg_temp.id('a1'), 'Extra session', pg_temp.at(2), pg_temp.marks('32'))$q$);
select pg_temp.ok('and is not linked',
  (select event_key is null from public.attendance_sessions where name = 'Extra session'), true);

-- Linking an existing register, by changing it with an event
select pg_temp.works('coach links an earlier register to its event, moving it to the event time',
  $q$select public.save_attendance((select id from public.attendance_sessions where name = 'Extra session'),
       null, 'Extra session', pg_temp.at(2) - interval '1 hour', '[]'::jsonb, 'uid-2:2026-12-16T09:00:00.000Z')$q$);
select pg_temp.ok('the register now has the event and its time',
  (select event_key = 'uid-2:2026-12-16T09:00:00.000Z' and held_at = pg_temp.at(2) - interval '1 hour'
   from public.attendance_sessions where name = 'Extra session'), true);
select pg_temp.ok('linking kept every mark',
  (select count(*) = 2 from public.attendance_marks m join public.attendance_sessions s on s.id = m.session_id
   where s.name = 'Extra session'), true);
select pg_temp.works('changing it again without an event keeps the link',
  $q$select public.save_attendance((select id from public.attendance_sessions where name = 'Extra session'),
       null, 'Extra session renamed', pg_temp.at(2) - interval '1 hour', '[]'::jsonb)$q$);
select pg_temp.ok('the link stays',
  (select event_key is not null from public.attendance_sessions where name = 'Extra session renamed'), true);
select pg_temp.fails('linking another register to an event that has one is refused',
  $q$select public.save_attendance((select id from public.attendance_sessions where name = 'Extra session renamed'),
       null, 'Extra session renamed', pg_temp.at(3), '[]'::jsonb, 'uid-1:2026-12-15T10:00:00.000Z')$q$);

-- Which events already have a register
select pg_temp.ok('coach sees which events have a register',
  (select count(*) = 3 from public.attendance_events_taken(array['uid-1:2026-12-15T10:00:00.000Z', 'uid-2:2026-12-16T09:00:00.000Z', 'uid-9:x'])), true);
select pg_temp.ok('coach sees the event a register is linked to',
  (select public.attendance_session_event_key((select id from public.attendance_sessions where name = 'Extra session renamed')) = 'uid-2:2026-12-16T09:00:00.000Z'), true);
select pg_temp.as_member('32');
select pg_temp.ok('an athlete learns nothing about registers',
  (select count(*) = 0 from public.attendance_events_taken(array['uid-1:2026-12-15T10:00:00.000Z'])), true);
select pg_temp.ok('an athlete sees no register''s event',
  (select public.attendance_session_event_key((select id from public.attendance_sessions where name = 'Extra session renamed')) is null), true);
select pg_temp.as_member('41');
select pg_temp.ok('a parent learns nothing about registers',
  (select count(*) = 0 from public.attendance_events_taken(array['uid-1:2026-12-15T10:00:00.000Z'])), true);
select pg_temp.as_member('14');
select pg_temp.ok('a physio learns nothing about registers',
  (select count(*) = 0 from public.attendance_events_taken(array['uid-1:2026-12-15T10:00:00.000Z'])), true);
select pg_temp.as_member('12');
select pg_temp.fails('a coach with a lapsed check cannot link a register',
  $q$select public.save_attendance((select id from public.attendance_sessions where name = 'Tuesday training' and team_id = pg_temp.id('a1')),
       null, 'Tuesday training', pg_temp.at(3), '[]'::jsonb, 'uid-3:x')$q$);

-- Athletes count from the day they joined
select pg_temp.as_member('11');
select pg_temp.ok('a register for a session before Kai joined leaves Kai out',
  (select not bool_or(profile_id = pg_temp.id('32')) from public.attendance_roster(pg_temp.id('a1'), pg_temp.at(8))), true);
select pg_temp.ok('and keeps Jordan',
  (select bool_or(profile_id = pg_temp.id('31')) from public.attendance_roster(pg_temp.id('a1'), pg_temp.at(8))), true);
select pg_temp.ok('a register from the day Kai joined has Kai',
  (select bool_or(profile_id = pg_temp.id('32')) from public.attendance_roster(pg_temp.id('a1'), pg_temp.at(5))), true);
select pg_temp.ok('the register for now has everyone, as before',
  (select count(*) = (select count(*) from public.attendance_roster(pg_temp.id('a1'))) from public.attendance_roster(pg_temp.id('a1'), now())), true);
select pg_temp.as_member('32');
select pg_temp.ok('an athlete gets no register',
  (select count(*) = 0 from public.attendance_roster(pg_temp.id('a1'), pg_temp.at(8))), true);

-- The joining days, for the report
select pg_temp.as_member('01');
select pg_temp.ok('admin reads the day Kai joined the squad',
  (select joined_on = public.club_today() - 5 from public.athlete_team_joins()
   where athlete_id = pg_temp.id('32') and team_id = pg_temp.id('a1')), true);
select pg_temp.ok('only athletes are listed',
  (select count(*) = 0 from public.athlete_team_joins() where athlete_id = pg_temp.id('11')), true);
select pg_temp.as_member('21');
select pg_temp.ok('committee with a lapsed check reads none', (select count(*) = 0 from public.athlete_team_joins()), true);
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.id('21');
select pg_temp.ok('committee with a current check reads them', (select count(*) > 0 from public.athlete_team_joins()), true);
select pg_temp.as_member('11');
select pg_temp.ok('a coach reads none here', (select count(*) = 0 from public.athlete_team_joins()), true);
select pg_temp.as_member('31');
select pg_temp.ok('an athlete reads none', (select count(*) = 0 from public.athlete_team_joins()), true);
select pg_temp.as_member('41');
select pg_temp.ok('a parent reads none', (select count(*) = 0 from public.athlete_team_joins()), true);
select pg_temp.ok('anon may call none of them',
  (select not has_function_privilege('anon', 'public.athlete_team_joins()', 'execute')
     and not has_function_privilege('anon', 'public.attendance_events_taken(text[])', 'execute')
     and not has_function_privilege('anon', 'public.attendance_roster(uuid, timestamptz)', 'execute')
     and not has_function_privilege('anon', 'public.save_attendance(uuid, uuid, text, timestamptz, jsonb, text)', 'execute')), true);
