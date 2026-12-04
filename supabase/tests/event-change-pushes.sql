-- Tests for 20261204200000_event_change_pushes.sql: one push notification,
-- 15 minutes after the last change, when upcoming squad, team or calendar
-- events are cancelled, put back on, taken off the calendar, or move to
-- another day, time or place. Run on a database with the migrations and
-- seed-members.sql loaded. Prints one line per check.
--
-- The rules under test, each both ways:
--   - a cancel, a put-back-on, a removal and a new day, time or place of an
--     upcoming event are noted; a new name or note, a new event, a
--     suggestion and an event that has started are not;
--   - nothing is sent until 15 minutes pass with no more changes to that
--     squad, team or calendar, or an hour after its first change;
--   - several events changed at once go in one notification; cancelled and
--     put back on within the wait sends nothing;
--   - it goes to the people who see the event (coaches and managers only,
--     for a "coaches and managers only" one; the calendar's audience), never
--     to the person who made the change, an admin who only sees it as an
--     admin, another squad, or a member who turned it off;
--   - quiet hours hold it for 7 am, nothing older than 13 hours is sent, and
--     an event that has started by then is left out;
--   - no event's name or note is ever in a notification.
--
-- Sample Squad (a1): head coach Casey (11), assistant coach Morgan (42, also
-- Jordan's parent), lapsed coach Drew (12), manager Emery (13), physio
-- Finley (14). Athletes Jordan (31, 14) and Kai (32, adult). Jordan's
-- parents Logan (41) and Morgan (42). Admins Alex (01) and Blair (02).
-- Committee Indy (23). Another squad's coach Nico (81).
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', case when n = '' then '' else '00000000-0000-0000-0000-0000000000' || n end, false) $$;
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.eq(label text, actual text, expected text) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text, pattern text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then
     return case when sqlerrm like pattern then 'PASS ' else 'FAIL ' end || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
-- A day n days from the club's today, as SQL text.
create or replace function pg_temp.day(n int) returns text language sql as
$$ select quote_literal((public.club_today() + n)::text) || '::date' $$;

-- Keep what would go to Expo, instead of sending it.
create table net.sent (id serial, body jsonb);
create table net.ever_sent (id serial, body jsonb);
create or replace function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb,
  headers jsonb default '{}'::jsonb, timeout_milliseconds int default 1000)
returns bigint language sql as $$
  insert into net.ever_sent (body) values (body);
  insert into net.sent (body) values (body) returning id::bigint $$;
-- The phones sent to by the last run, by member number.
create or replace function pg_temp.phones() returns text language sql as
$$ select coalesce(string_agg(substring(m ->> 'to' from '\[(..)\]'), ',' order by m ->> 'to'), '')
   from net.sent s, jsonb_array_elements(s.body) m $$;
-- What one member's phone got, as "title|body|href".
create or replace function pg_temp.got(n text) returns text language sql as
$$ select (m ->> 'title') || '|' || (m ->> 'body') || '|' || (m -> 'data' ->> 'href')
   from net.sent s, jsonb_array_elements(s.body) m where m ->> 'to' = 'ExponentPushToken[' || n || ']' $$;
-- Everything the last run sent, as text.
create or replace function pg_temp.sent() returns text language sql as
$$ select coalesce(string_agg(m::text, E'\n'), '') from net.sent s, jsonb_array_elements(s.body) m $$;

-- 10 am and 9 pm today, club time. The job runs "at" one of these; the
-- changes waiting are made to look as old as each check needs.
create temp table t as select
  (date_trunc('day', now() at time zone public.club_timezone()) + interval '10 hours') at time zone public.club_timezone() as morning,
  (date_trunc('day', now() at time zone public.club_timezone()) + interval '21 hours') at time zone public.club_timezone() as night;
create or replace function pg_temp.morning() returns timestamptz language sql as $$ select morning from t $$;
create or replace function pg_temp.night() returns timestamptz language sql as $$ select night from t $$;
-- Makes every change waiting look n minutes old at 10 am.
create or replace function pg_temp.age(n int) returns void language sql as
$$ update public.event_change_notices set created_at = pg_temp.morning() - make_interval(mins => n) where handled_at is null $$;
create or replace function pg_temp.run(p_at timestamptz default null) returns int language plpgsql as
$$ begin truncate net.sent; return public.send_event_change_pushes(coalesce(p_at, pg_temp.morning())); end $$;
create or replace function pg_temp.waiting() returns int language sql as
$$ select count(*)::int from public.event_change_notices where handled_at is null $$;

-- The squad's event n days from today (the first, if more than one).
create or replace function pg_temp.week(n int) returns uuid language sql as
$$ select id from public.calendar_events
   where team_id = '00000000-0000-0000-0000-0000000000a1'
     and (starts_at at time zone public.club_timezone())::date = public.club_today() + n
   order by starts_at limit 1 $$;
-- How a notification says the squad's event n days from today.
create or replace function pg_temp.when_(n int) returns text language sql as
$$ select public.event_push_when(starts_at, all_day) from public.calendar_events where id = pg_temp.week(n) $$;

-- A second squad's coach.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000081', 'coach.pushes@example.test', now());
update public.profiles set status = 'approved', full_name = 'Nico Other-Coach', role = 'coach',
  wwcc_number = 'WWC0081', wwcc_expires_on = public.club_today() + 400, date_of_birth = public.club_today() - interval '35 years'
where id = pg_temp.id('81');
insert into public.teams (id, name, kind, sort_order) values
  ('00000000-0000-0000-0000-0000000000b1', 'Other Squad', 'squad', 3);
insert into public.team_members (team_id, profile_id, team_role, coach_title) values
  (pg_temp.id('b1'), pg_temp.id('81'), 'coach', 'head_coach');
update public.club_settings set features = coalesce(features, '{}') || '{"teamEvents": true}' where id;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members cannot run the send job', has_function_privilege('authenticated', 'public.send_event_change_pushes(timestamptz)', 'execute'), false);
select pg_temp.ok('anon cannot run the send job', has_function_privilege('anon', 'public.send_event_change_pushes(timestamptz)', 'execute'), false);
select pg_temp.ok('members cannot ask whether someone else may be told', has_function_privilege('authenticated', 'public.event_change_push_allowed(uuid, uuid, uuid, boolean)', 'execute'), false);
select pg_temp.ok('members cannot call the squad event trigger function', has_function_privilege('authenticated', 'public.note_team_event_change()', 'execute'), false);
select pg_temp.ok('nor the calendar one', has_function_privilege('authenticated', 'public.note_hq_event_change()', 'execute'), false);
select pg_temp.ok('members cannot read the changes waiting', has_table_privilege('authenticated', 'public.event_change_notices', 'select'), false);
select pg_temp.ok('nor add one', has_table_privilege('authenticated', 'public.event_change_notices', 'insert'), false);
select pg_temp.ok('anon cannot read them either', has_table_privilege('anon', 'public.event_change_notices', 'select'), false);
select pg_temp.ok('members read their own switch', has_function_privilege('authenticated', 'public.my_event_notifications()', 'execute'), true);
select pg_temp.ok('members change their own switch', has_function_privilege('authenticated', 'public.set_event_notifications(boolean)', 'execute'), true);
select pg_temp.ok('anon reads no switch', has_function_privilege('anon', 'public.my_event_notifications()', 'execute'), false);
select pg_temp.ok('anon changes no switch', has_function_privilege('anon', 'public.set_event_notifications(boolean)', 'execute'), false);

-- ---------------------------------------------------------------------------
-- The switch
-- ---------------------------------------------------------------------------
select pg_temp.as_member('32');
select pg_temp.ok('on until changed', public.my_event_notifications(), true);
select pg_temp.works('Kai turns event notifications off', $$select public.set_event_notifications(false)$$);
select pg_temp.ok('off', public.my_event_notifications(), false);
select pg_temp.eq('his other switches stay on', (select todos || ',' || messages || ',' || chat from public.my_notification_settings()), 'true,true,true');
select pg_temp.works('and back on', $$select public.set_event_notifications(true)$$);
select pg_temp.ok('on again', public.my_event_notifications(), true);
select pg_temp.fails('a missing choice is refused', $$select public.set_event_notifications(null)$$, '%on or off%');
select pg_temp.as_member('');
select pg_temp.fails('signed out can''t change it', $$select public.set_event_notifications(false)$$, '%Sign in%');
select pg_temp.ok('signed out reads no switch', public.my_event_notifications() is null, true);

-- Phones for everyone.
select pg_temp.as_member(n), public.register_push_device('ExponentPushToken[' || n || ']', 'ios', 'THUNDER')
from unnest(array['01', '02', '11', '12', '13', '14', '23', '31', '32', '41', '42', '81']) n;

-- ---------------------------------------------------------------------------
-- New events: no news
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.works('the head coach adds weekly "Secret Plan" training, two weeks gone and three to come',
  format($$select public.save_team_event(null, %L, 'training', 'Secret Plan', %s, null, false, '18:00', '19:30', 'Court 1', 'Bring the hidden note', false, %s)$$,
    pg_temp.id('a1'), pg_temp.day(-8), pg_temp.day(20)));
select pg_temp.works('and a one-off meeting', format($$select public.save_team_event(null, %L,
  'meeting', 'Team meeting', %s, null, false, '17:00', '18:00', null, null, false, null)$$, pg_temp.id('a1'), pg_temp.day(4)));
select pg_temp.eq('adding events notes nothing', pg_temp.waiting()::text, '0');

select pg_temp.works('a new name and note for every week',
  format($$select public.change_team_event(%L, 'all', 'training', 'Secret Plan B', %s, null, false, '18:00', '19:30', 'Court 1', 'Another hidden note', false, null)$$,
    pg_temp.week(6), pg_temp.day(6)));
select pg_temp.eq('a new name or note notes nothing', pg_temp.waiting()::text, '0');

select pg_temp.works('a new time for last week''s training, already over',
  format($$select public.change_team_event(%L, 'one', 'training', 'Secret Plan B', %s, null, false, '18:30', '19:30', 'Court 1', null, false, null)$$,
    pg_temp.week(-1), pg_temp.day(-1)));
select pg_temp.eq('an event that has started is no news', pg_temp.waiting()::text, '0');

-- ---------------------------------------------------------------------------
-- One cancelled
-- ---------------------------------------------------------------------------
select pg_temp.works('the head coach cancels next week''s training', format($$select public.cancel_team_events(%L, 'one')$$, pg_temp.week(6)));
select pg_temp.eq('one change waits', pg_temp.waiting()::text, '1');
select pg_temp.age(5);
select pg_temp.ok('5 minutes on, nothing is sent', pg_temp.run() = 0 and pg_temp.phones() = '', true);
select pg_temp.eq('it still waits', pg_temp.waiting()::text, '1');
select pg_temp.age(16);
select pg_temp.ok('16 minutes on, it''s sent', pg_temp.run() > 0, true);
select pg_temp.eq('to the squad''s members and Jordan''s parents: not the head coach who cancelled it, the lapsed coach, the admins, the committee or another squad',
  pg_temp.phones(), (select string_agg(n, ',' order by n) from unnest(array['13', '14', '31', '32', '41', '42']) n));
select pg_temp.eq('what it says',
  pg_temp.got('32'), 'Sample Squad: training cancelled|' || pg_temp.when_(6) || ' is off.|/event/team-event:' || pg_temp.week(6));
select pg_temp.ok('the day and time read like "Tue 9 Dec at 6:00 pm"',
  pg_temp.when_(6) ~ '^[A-Z][a-z]{2} [0-9]{1,2} [A-Z][a-z]{2} at 6:00 pm$', true);
select pg_temp.ok('it opens in the club it came from, on the calendar channel',
  (select bool_and(m -> 'data' ->> 'club' = 'THUNDER' and m ->> 'channelId' = 'calendar' and m -> 'data' ->> 'kind' = 'events')
   from net.sent s, jsonb_array_elements(s.body) m), true);
select pg_temp.ok('nothing waits now', pg_temp.waiting() = 0, true);
select pg_temp.ok('a second run sends nothing more', pg_temp.run() = 0 and pg_temp.phones() = '', true);

-- Put back on: news too.
select pg_temp.works('the head coach puts it back on', format($$select public.restore_team_events(%L, 'one')$$, pg_temp.week(6)));
select pg_temp.age(16);
select pg_temp.ok('sent', pg_temp.run() > 0, true);
select pg_temp.eq('it''s on again', pg_temp.got('31'), 'Sample Squad: training back on|' || pg_temp.when_(6) || ' is on again.|/event/team-event:' || pg_temp.week(6));

-- Cancelled and put back on within the wait: no news.
select pg_temp.works('cancelled by mistake', format($$select public.cancel_team_events(%L, 'one')$$, pg_temp.week(13)));
select pg_temp.works('and put straight back on', format($$select public.restore_team_events(%L, 'one')$$, pg_temp.week(13)));
select pg_temp.age(16);
select pg_temp.ok('nothing is sent', pg_temp.run() = 0 and pg_temp.phones() = '', true);
select pg_temp.ok('and nothing waits', pg_temp.waiting() = 0, true);

-- ---------------------------------------------------------------------------
-- Several at once: one notification
-- ---------------------------------------------------------------------------
select pg_temp.works('every week moves to 6:30 pm',
  format($$select public.change_team_event(%L, 'all', 'training', 'Secret Plan B', %s, null, false, '18:30', '20:00', 'Court 1', null, false, null)$$,
    pg_temp.week(6), pg_temp.day(6)));
select pg_temp.eq('three upcoming weeks noted, not the ones gone', pg_temp.waiting()::text, '3');
select pg_temp.age(10);
select pg_temp.ok('10 minutes on, nothing yet', pg_temp.run() = 0, true);
select pg_temp.as_member('13');
select pg_temp.works('the manager cancels the meeting, 10 minutes later', format($$select public.cancel_team_events(%L, 'one')$$, pg_temp.week(4)));
-- The meeting was cancelled just now: the squad's newest change is 0 minutes old.
update public.event_change_notices set created_at = pg_temp.morning() where handled_at is null and team_event_id = pg_temp.week(4);
select pg_temp.ok('the squad''s wait starts again', pg_temp.run() = 0 and pg_temp.waiting() = 4, true);
select pg_temp.age(16);
select pg_temp.ok('16 minutes after the last change, it''s sent', pg_temp.run() > 0, true);
select pg_temp.eq('one notification each, saying it all',
  pg_temp.got('32'), 'Sample Squad: 4 events changed|From ' || pg_temp.when_(4) || ': 1 cancelled and 3 with a new day, time or place.|/calendar');
select pg_temp.eq('the head coach is told of the manager''s cancel',
  pg_temp.got('11'), 'Sample Squad: meeting cancelled|' || pg_temp.when_(4) || ' is off.|/event/team-event:' || pg_temp.week(4));
select pg_temp.eq('and the manager of the head coach''s new times',
  pg_temp.got('13'), 'Sample Squad: 3 events changed|From ' || pg_temp.when_(6) || ': 3 with a new day, time or place.|/calendar');
select pg_temp.ok('one notification per phone', (select count(*) = count(distinct m ->> 'to') from net.sent s, jsonb_array_elements(s.body) m), true);

-- Steady changes can't hold it back for more than an hour.
select pg_temp.as_member('11');
select pg_temp.works('a new place for one week', format($$select public.change_team_event(%L, 'one', 'training', 'Secret Plan B', %s, null, false, '18:30', '20:00', 'Court 2', null, false, null)$$,
  pg_temp.week(13), pg_temp.day(13)));
select pg_temp.age(61);
select pg_temp.works('another change, just now', format($$select public.cancel_team_events(%L, 'one')$$, pg_temp.week(20)));
update public.event_change_notices set created_at = pg_temp.morning() where handled_at is null and team_event_id = pg_temp.week(20);
select pg_temp.ok('an hour after the first change it goes anyway', pg_temp.run() > 0, true);
select pg_temp.eq('with both',
  pg_temp.got('32'), 'Sample Squad: 2 events changed|From ' || pg_temp.when_(13) || ': 1 cancelled and 1 with a new day, time or place.|/calendar');

-- One with a new place only.
select pg_temp.works('another new place', format($$select public.change_team_event(%L, 'one', 'training', 'Secret Plan B', %s, null, false, '18:30', '20:00', 'Court 3', null, false, null)$$,
  pg_temp.week(13), pg_temp.day(13)));
select pg_temp.age(16);
select pg_temp.ok('sent', pg_temp.run() > 0, true);
select pg_temp.eq('a new place, the same time',
  pg_temp.got('41'), 'Sample Squad: training changed|' || pg_temp.when_(13) || ' has a new place. Open it for the details.|/event/team-event:' || pg_temp.week(13));

-- A new day.
select pg_temp.works('a new day', format($$select public.change_team_event(%L, 'one', 'training', 'Secret Plan B', %s, null, false, '18:30', '20:00', 'Court 3', null, false, null)$$,
  pg_temp.week(13), pg_temp.day(14)));
select pg_temp.age(16);
select pg_temp.ok('sent', pg_temp.run() > 0, true);
select pg_temp.eq('says the new day and time',
  pg_temp.got('41'), 'Sample Squad: training changed|Now ' || pg_temp.when_(14) || '. Open it for the details.|/event/team-event:' || pg_temp.week(14));

-- Removed.
select pg_temp.works('a one-off added by mistake', format($$select public.save_team_event(null, %L,
  'game', 'Practice match', %s, null, false, '09:00', '11:00', null, null, false, null)$$, pg_temp.id('a1'), pg_temp.day(9)));
select pg_temp.works('is removed', format($$select public.remove_team_events(%L, 'one')$$, pg_temp.week(9)));
select pg_temp.age(16);
select pg_temp.ok('sent', pg_temp.run() > 0, true);
select pg_temp.ok('it was taken off the calendar, and opens the calendar',
  pg_temp.got('32') ~ '^Sample Squad: game removed\|[A-Z][a-z]{2} [0-9]{1,2} [A-Z][a-z]{2} at 9:00 am was taken off the calendar\.\|/calendar$', true);
select pg_temp.works('a cancelled week is removed', format($$select public.remove_team_events(%L, 'one')$$, pg_temp.week(20)));
select pg_temp.eq('families were told when it was cancelled: no news', pg_temp.waiting()::text, '0');

-- Moved to another squad (copy_or_move_events): worded "moved to", not "taken off".
select pg_temp.works('a one-off game', format($$select public.save_team_event(null, %L,
  'game', 'Practice match', %s, null, false, '09:00', '11:00', null, null, false, null)$$, pg_temp.id('a1'), pg_temp.day(10)));
create temp table moved_when as select pg_temp.when_(10) as w10;
select pg_temp.as_member('01');
select pg_temp.works('an admin moves it to the other squad',
  format($$select public.copy_or_move_events(%L, false, 'one', true, %L, null)$$, pg_temp.week(10), pg_temp.id('b1')));
select pg_temp.as_member('11');
select pg_temp.age(16);
select pg_temp.ok('sent', pg_temp.run() > 0, true);
select pg_temp.eq('the squad hears where it went, and it opens the calendar',
  pg_temp.got('32'), 'Sample Squad: game moved|' || (select w10 from moved_when) || ' was moved to Other Squad.|/calendar');
select pg_temp.ok('the other squad is not told about its new event', pg_temp.got('81') is null, true);
select pg_temp.works('two more one-off games', format($$select public.save_team_event(null, %L,
  'game', 'Practice match', %s, null, false, '09:00', '11:00', null, null, false, null)$$, pg_temp.id('a1'), pg_temp.day(11)));
select pg_temp.works('and another', format($$select public.save_team_event(null, %L,
  'game', 'Practice match', %s, null, false, '09:00', '11:00', null, null, false, null)$$, pg_temp.id('a1'), pg_temp.day(12)));
update moved_when set w10 = pg_temp.when_(11);
select pg_temp.as_member('01');
select pg_temp.works('both moved', format($$select public.copy_or_move_events(%L, false, 'one', true, %L, null), public.copy_or_move_events(%L, false, 'one', true, %L, null)$$,
  pg_temp.week(11), pg_temp.id('b1'), pg_temp.week(12), pg_temp.id('b1')));
select pg_temp.as_member('11');
select pg_temp.age(16);
select pg_temp.ok('sent', pg_temp.run() > 0, true);
select pg_temp.eq('one notification for both',
  pg_temp.got('32'), 'Sample Squad: 2 events changed|From ' || (select w10 from moved_when) || ': 2 moved to Other Squad.|/calendar');

-- ---------------------------------------------------------------------------
-- Coaches and managers only
-- ---------------------------------------------------------------------------
select pg_temp.works('a coaches-only planning meeting', format($$select public.save_team_event(null, %L,
  'meeting', 'Planning', %s, null, false, '19:00', '20:00', null, null, true, null)$$, pg_temp.id('a1'), pg_temp.day(5)));
select pg_temp.works('is cancelled', format($$select public.cancel_team_events(%L, 'one')$$, pg_temp.week(5)));
select pg_temp.age(16);
select pg_temp.ok('sent', pg_temp.run() > 0, true);
select pg_temp.eq('to the other coach and the manager only', pg_temp.phones(), '13,42');

-- ---------------------------------------------------------------------------
-- The switch, quiet hours, too old, started
-- ---------------------------------------------------------------------------
select pg_temp.as_member('32');
select public.set_event_notifications(false);
select pg_temp.as_member('11');
select pg_temp.works('training cancelled again', format($$select public.cancel_team_events(%L, 'one')$$, pg_temp.week(6)));
select pg_temp.age(16);
select pg_temp.ok('at 9 pm nothing is sent', pg_temp.run(pg_temp.night()) = 0 and pg_temp.phones() = '', true);
select pg_temp.eq('it waits for 7 am', pg_temp.waiting()::text, '1');
select pg_temp.ok('sent in the morning', pg_temp.run() > 0, true);
select pg_temp.ok('not to Kai, who turned it off', pg_temp.got('32') is null, true);
select pg_temp.ok('but to Jordan', pg_temp.got('31') is not null, true);
select pg_temp.as_member('32');
select public.set_event_notifications(true);

select pg_temp.as_member('11');
select pg_temp.works('put back on', format($$select public.restore_team_events(%L, 'one')$$, pg_temp.week(6)));
select pg_temp.age(14 * 60);
select pg_temp.ok('14 hours on, it''s too old to send', pg_temp.run() = 0 and pg_temp.phones() = '', true);
select pg_temp.ok('and is done with', pg_temp.waiting() = 0, true);

select pg_temp.works('cancelled once more', format($$select public.cancel_team_events(%L, 'one')$$, pg_temp.week(6)));
select pg_temp.age(16);
select pg_temp.ok('by the time it would be sent the training has started: nothing',
  pg_temp.run((select starts_at from public.calendar_events where id = pg_temp.week(6)) + interval '1 minute') = 0 and pg_temp.phones() = '', true);
select pg_temp.works('put back on for the rest', format($$select public.restore_team_events(%L, 'one')$$, pg_temp.week(6)));
update public.event_change_notices set handled_at = now() where handled_at is null;

-- Squad events off for the club: nobody is told.
update public.club_settings set features = features || '{"teamEvents": false}' where id;
select pg_temp.as_member('01');
update public.calendar_events set location = 'Court 9' where id = pg_temp.week(14);
select pg_temp.age(16);
select pg_temp.ok('with squad events off, nothing is sent', pg_temp.run() = 0 and pg_temp.phones() = '', true);
update public.club_settings set features = features || '{"teamEvents": true}' where id;

-- ---------------------------------------------------------------------------
-- A calendar that lives in the app
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.works('an admin adds a calendar in the app for the committee',
  $$select public.admin_save_hq_calendar(null, 'Committee', 'pink', false, '{committee}', null, null, true)$$);
select pg_temp.works('and a monthly meeting on it',
  format($$select public.save_hq_event(null, (select id from public.calendars where name = 'Committee'), 'meeting', 'Board', %s, null, false, '19:00', '21:00', 'Clubrooms', null, null)$$, pg_temp.day(10)));
select pg_temp.works('then moves it to the library',
  format($$select public.save_hq_event((select id from public.hq_calendar_events where title = 'Board'), (select id from public.calendars where name = 'Committee'), 'meeting', 'Board', %s, null, false, '19:00', '21:00', 'Library', null, null)$$, pg_temp.day(10)));
select pg_temp.age(16);
select pg_temp.ok('sent', pg_temp.run() > 0, true);
select pg_temp.eq('to the committee it''s shown to: not the admins (one made the change), the squads or Indy''s other calendars',
  pg_temp.phones(), '23');
select pg_temp.eq('what it says',
  pg_temp.got('23'), 'Committee: meeting changed|' || (select public.event_push_when(starts_at, false) from public.hq_calendar_events where title = 'Board')
  || ' has a new place. Open it for the details.|/event/hq-event:' || (select id from public.hq_calendar_events where title = 'Board'));

select pg_temp.as_member('01');
select pg_temp.works('an admin adds a club calendar that takes suggestions',
  $$select public.admin_save_hq_calendar(null, 'Club', 'yellow', true, null, null, null, true)$$);
select pg_temp.as_member('11');
select pg_temp.works('the head coach suggests a working bee',
  format($$select public.save_hq_event(null, (select id from public.calendars where name = 'Club'), 'social', 'Working bee', %s, null, false, '08:00', '12:00', 'Clubrooms', null, null)$$, pg_temp.day(12)));
select pg_temp.works('and changes its time while it waits',
  format($$select public.save_hq_event((select id from public.hq_calendar_events where title = 'Working bee'), (select id from public.calendars where name = 'Club'), 'social', 'Working bee', %s, null, false, '09:00', '12:00', 'Clubrooms', null, null)$$, pg_temp.day(12)));
select pg_temp.eq('a suggestion is nobody else''s news', pg_temp.waiting()::text, '0');
select pg_temp.as_member('01');
select pg_temp.works('an admin accepts it', $$select public.decide_event_suggestion((select id from public.hq_calendar_events where title = 'Working bee'), true, null)$$);
select pg_temp.eq('accepting a new event is no change', pg_temp.waiting()::text, '0');
select pg_temp.works('then cancels it', $$select public.cancel_hq_events((select id from public.hq_calendar_events where title = 'Working bee'), 'one')$$);
select pg_temp.age(16);
select pg_temp.ok('sent', pg_temp.run() > 0, true);
select pg_temp.eq('to everyone the club calendar is shown to, but the admin who cancelled it',
  pg_temp.phones(), '02,11,12,13,14,23,31,32,41,42,81');

-- ---------------------------------------------------------------------------
-- Never an event's words
-- ---------------------------------------------------------------------------
select pg_temp.ok('no notification has an event''s name or note',
  (select count(*) > 10 and bool_and(position('Secret' in body::text) = 0 and position('hidden' in body::text) = 0
     and position('Working bee' in body::text) = 0 and position('Board' in body::text) = 0)
   from net.ever_sent), true);
