-- Tests for 20261204100000_repeating_event_choices.sql: changing, cancelling,
-- bringing back and removing this event, this and following events, or all
-- events of a weekly repeat, for squad and team events and for calendars kept
-- in the app; and moving a calendar in keeps its weekly repeats together.
-- Signed in as the API role (authenticated) so row level security applies as
-- it does in the app. Run on a fresh database with the migrations and
-- seed-members.sql loaded. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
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
-- A day n days from the club's today, as SQL text.
create or replace function pg_temp.day(n int) returns text language sql as
$$ select quote_literal((public.club_today() + n)::text) || '::date' $$;

-- One squad or team event: its day from today, clock times, name, place,
-- note and whether it's cancelled, as "6 18:00-19:30 Training @Court 1".
create or replace function pg_temp.show(e public.calendar_events) returns text language sql as
$$ select ((e.starts_at at time zone public.club_timezone())::date - public.club_today())::text || ' '
     || to_char(e.starts_at at time zone public.club_timezone(), 'HH24:MI') || '-'
     || to_char(e.ends_at at time zone public.club_timezone(), 'HH24:MI') || ' '
     || e.title || ' @' || coalesce(e.location, '') || coalesce(' "' || e.note || '"', '')
     || case when e.staff_only then ' staff' else '' end
     || case when e.cancelled_at is not null then ' x' else '' end $$;
-- Every week of the squad's training, in order, separated by " | ".
create or replace function pg_temp.weeks() returns text language sql security definer as
$$ select coalesce(string_agg(pg_temp.show(e), ' | ' order by e.starts_at), '')
   from public.calendar_events e where e.series_id = (
     select series_id from public.calendar_events where series_id is not null order by created_at limit 1) $$;
-- The week n days from today.
create or replace function pg_temp.week(n int) returns uuid language sql security definer as
$$ select id from public.calendar_events
   where (starts_at at time zone public.club_timezone())::date = public.club_today() + n
   order by starts_at limit 1 $$;
-- change_team_event for the week n days from today, with the form as given.
create or replace function pg_temp.change(n int, scope text, title text, days int, starts text, ends text,
  place text, note text default null, repeat_until text default 'null') returns text language sql as
$$ select format(
     'select public.change_team_event(%L, %L, ''training'', %L, %s, null, false, %L, %L, %L, %L, false, %s)',
     pg_temp.week(n), scope, title, pg_temp.day(days), starts, ends, place, note, repeat_until) $$;

-- A second squad's coach, to show a coach can't touch another squad's events.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000081', 'coach.scopes@example.test', now());
update public.profiles set status = 'approved', full_name = 'Nico Other-Coach', role = 'coach',
  wwcc_number = 'WWC0081', wwcc_expires_on = public.club_today() + 400, date_of_birth = public.club_today() - interval '35 years'
where id = pg_temp.id('81');
insert into public.teams (id, name, kind, sort_order) values
  ('00000000-0000-0000-0000-0000000000b1', 'Other Squad', 'squad', 3);
insert into public.team_members (team_id, profile_id, team_role, coach_title) values
  (pg_temp.id('b1'), pg_temp.id('81'), 'coach', 'head_coach');
update public.club_settings set features = coalesce(features, '{}') || '{"teamEvents": true}' where id;

-- ---------------------------------------------------------------------------
-- A weekly training: three weeks gone, three to come
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_member('11');
select pg_temp.works('the head coach adds six weeks of training',
  format($$select public.save_team_event(null, %L, 'training', 'Training', %s, null, false, '18:00', '19:30', 'Court 1', null, false, %s)$$,
    pg_temp.id('a1'), pg_temp.day(-15), pg_temp.day(20)));
select pg_temp.eq('six weeks, one series',
  pg_temp.weeks(),
  '-15 18:00-19:30 Training @Court 1 | -8 18:00-19:30 Training @Court 1 | -1 18:00-19:30 Training @Court 1 | '
  || '6 18:00-19:30 Training @Court 1 | 13 18:00-19:30 Training @Court 1 | 20 18:00-19:30 Training @Court 1');
select pg_temp.works('and a one-off', $$select public.save_team_event(null, '00000000-0000-0000-0000-0000000000a1',
  'meeting', 'Team meeting', public.club_today() + 4, null, false, '17:00', '18:00', null, null, false, null)$$);

-- ---------------------------------------------------------------------------
-- Who may: the squad's coaches and managers and admins, nobody else
-- ---------------------------------------------------------------------------
select pg_temp.as_member('31');
select pg_temp.fails('an athlete can''t change the following weeks',
  pg_temp.change(6, 'following', 'Mine now', 6, '18:00', '19:30', 'Court 1'));
select pg_temp.fails('nor cancel them', format($$select public.cancel_team_events(%L, 'all')$$, pg_temp.week(6)));
select pg_temp.fails('nor bring them back', format($$select public.restore_team_events(%L, 'all')$$, pg_temp.week(6)));
select pg_temp.fails('nor remove them', format($$select public.remove_team_events(%L, 'all')$$, pg_temp.week(6)));
select pg_temp.as_member('14');
select pg_temp.fails('nor can the squad''s physio',
  pg_temp.change(6, 'all', 'Physio''s', 6, '18:00', '19:30', 'Court 1'));
select pg_temp.as_member('23');
select pg_temp.fails('nor a committee member', format($$select public.cancel_team_events(%L, 'all')$$, pg_temp.week(6)));
select pg_temp.as_member('81');
select pg_temp.fails('nor another squad''s coach',
  pg_temp.change(6, 'all', 'Theirs', 6, '18:00', '19:30', 'Court 1'));
select pg_temp.fails('who can''t remove them either', format($$select public.remove_team_events(%L, 'following')$$, pg_temp.week(6)));
reset role;
select pg_temp.eq('so nothing changed', pg_temp.weeks(),
  '-15 18:00-19:30 Training @Court 1 | -8 18:00-19:30 Training @Court 1 | -1 18:00-19:30 Training @Court 1 | '
  || '6 18:00-19:30 Training @Court 1 | 13 18:00-19:30 Training @Court 1 | 20 18:00-19:30 Training @Court 1');
set role authenticated;

select pg_temp.as_member('11');
select pg_temp.fails('the choice must be this, following or all',
  pg_temp.change(6, 'some', 'Training', 6, '18:00', '19:30', 'Court 1'));
select pg_temp.fails('an event that doesn''t repeat has no following events',
  format($$select public.cancel_team_events(%L, 'following')$$, pg_temp.week(4)));
select pg_temp.eq('but "this event" works on it', (select public.change_team_event(pg_temp.week(4), 'one', 'meeting',
  'Team meeting', public.club_today() + 4, null, false, '17:30', '18:30', null, null, false, null))::text, '1');
select pg_temp.fails('the form is checked as when adding',
  pg_temp.change(6, 'following', ' ', 6, '18:00', '19:30', 'Court 1'));

-- ---------------------------------------------------------------------------
-- This event
-- ---------------------------------------------------------------------------
select pg_temp.eq('"this event" changes one week',
  (select public.change_team_event(pg_temp.week(13), 'one', 'training', 'Gym session', public.club_today() + 13, null,
    false, '18:00', '19:30', 'Gym', null, false, null))::text, '1');
select pg_temp.eq('cancelling "this event" cancels one week',
  (select public.cancel_team_events(pg_temp.week(20), 'one'))::text, '1');
reset role;
select pg_temp.eq('and the rest stay as they were', pg_temp.weeks(),
  '-15 18:00-19:30 Training @Court 1 | -8 18:00-19:30 Training @Court 1 | -1 18:00-19:30 Training @Court 1 | '
  || '6 18:00-19:30 Training @Court 1 | 13 18:00-19:30 Gym session @Gym | 20 18:00-19:30 Training @Court 1 x');
set role authenticated;

-- ---------------------------------------------------------------------------
-- This and following: only what changed is copied
-- ---------------------------------------------------------------------------
select pg_temp.as_member('12');
select pg_temp.fails('an assistant coach whose check lapsed can''t',
  pg_temp.change(6, 'following', 'Training', 6, '18:30', '20:00', 'Court 1', 'Bring water'));
select pg_temp.as_member('42');
select pg_temp.eq('the other assistant coach moves the times and adds a note from next week on',
  (select public.change_team_event(pg_temp.week(6), 'following', 'training', 'Training', public.club_today() + 6, null,
    false, '18:30', '20:00', 'Court 1', 'Bring water', false, null))::text, '3');
reset role;
select pg_temp.eq('the gym week keeps its name and place, the cancelled week stays cancelled, past weeks are untouched',
  pg_temp.weeks(),
  '-15 18:00-19:30 Training @Court 1 | -8 18:00-19:30 Training @Court 1 | -1 18:00-19:30 Training @Court 1 | '
  || '6 18:30-20:00 Training @Court 1 "Bring water" | 13 18:30-20:00 Gym session @Gym "Bring water" | '
  || '20 18:30-20:00 Training @Court 1 "Bring water" x');
select pg_temp.ok('changes are signed', (select bool_and(updated_by = pg_temp.id('42')) from public.calendar_events
  where id in (pg_temp.week(6), pg_temp.week(13), pg_temp.week(20))), true);
set role authenticated;

-- ---------------------------------------------------------------------------
-- All events: weeks that have started stay; moving the day moves them all
-- ---------------------------------------------------------------------------
select pg_temp.as_member('13');
select pg_temp.eq('the manager moves every week two days later, opened from the gym week',
  (select public.change_team_event(pg_temp.week(13), 'all', 'training', 'Gym session', public.club_today() + 15, null,
    false, '18:30', '20:00', 'Gym', 'Bring water', false, null))::text, '3');
reset role;
select pg_temp.eq('each week moves two days and keeps its own name and place; past weeks don''t move',
  pg_temp.weeks(),
  '-15 18:00-19:30 Training @Court 1 | -8 18:00-19:30 Training @Court 1 | -1 18:00-19:30 Training @Court 1 | '
  || '8 18:30-20:00 Training @Court 1 "Bring water" | 15 18:30-20:00 Gym session @Gym "Bring water" | '
  || '22 18:30-20:00 Training @Court 1 "Bring water" x');
set role authenticated;

select pg_temp.as_member('11');
select pg_temp.eq('"all events" opened from a past week changes that week and the weeks to come',
  (select public.change_team_event(pg_temp.week(-8), 'all', 'training', 'Training', public.club_today() - 8, null,
    false, '18:00', '19:30', 'Court 2', null, false, null))::text, '4');
reset role;
select pg_temp.eq('the other past weeks keep Court 1', pg_temp.weeks(),
  '-15 18:00-19:30 Training @Court 1 | -8 18:00-19:30 Training @Court 2 | -1 18:00-19:30 Training @Court 1 | '
  || '8 18:30-20:00 Training @Court 2 "Bring water" | 15 18:30-20:00 Gym session @Court 2 "Bring water" | '
  || '22 18:30-20:00 Training @Court 2 "Bring water" x');
set role authenticated;

-- ---------------------------------------------------------------------------
-- The last week
-- ---------------------------------------------------------------------------
select pg_temp.fails('the last week can''t be before the opened one',
  pg_temp.change(8, 'following', 'Training', 8, '18:30', '20:00', 'Court 2', 'Bring water', pg_temp.day(1)));
select pg_temp.fails('nor more than a year on',
  pg_temp.change(8, 'following', 'Training', 8, '18:30', '20:00', 'Court 2', 'Bring water', pg_temp.day(8 + 364)));
select pg_temp.eq('running two weeks longer adds two weeks like the opened one',
  (select public.change_team_event(pg_temp.week(8), 'following', 'training', 'Training', public.club_today() + 8, null,
    false, '18:30', '20:00', 'Court 2', 'Bring water', false, public.club_today() + 36))::text, '5');
reset role;
select pg_temp.eq('so it runs to day 36', pg_temp.weeks(),
  '-15 18:00-19:30 Training @Court 1 | -8 18:00-19:30 Training @Court 2 | -1 18:00-19:30 Training @Court 1 | '
  || '8 18:30-20:00 Training @Court 2 "Bring water" | 15 18:30-20:00 Gym session @Court 2 "Bring water" | '
  || '22 18:30-20:00 Training @Court 2 "Bring water" x | 29 18:30-20:00 Training @Court 2 "Bring water" | '
  || '36 18:30-20:00 Training @Court 2 "Bring water"');
set role authenticated;
select pg_temp.eq('ending it sooner removes the weeks after the new last one',
  (select public.change_team_event(pg_temp.week(8), 'following', 'training', 'Training', public.club_today() + 8, null,
    false, '18:30', '20:00', 'Court 2', 'Bring water', false, public.club_today() + 15))::text, '8');
reset role;
select pg_temp.eq('so it ends on day 15', pg_temp.weeks(),
  '-15 18:00-19:30 Training @Court 1 | -8 18:00-19:30 Training @Court 2 | -1 18:00-19:30 Training @Court 1 | '
  || '8 18:30-20:00 Training @Court 2 "Bring water" | 15 18:30-20:00 Gym session @Court 2 "Bring water"');
set role authenticated;
select pg_temp.eq('"this event" leaves the last week alone',
  (select public.change_team_event(pg_temp.week(8), 'one', 'training', 'Training', public.club_today() + 8, null,
    false, '18:30', '20:00', 'Court 2', 'Bring water', false, public.club_today() + 1))::text, '1');
reset role;
select pg_temp.ok('still two weeks to come', (select count(*) = 2 from public.calendar_events
  where series_id is not null and starts_at > now()), true);
set role authenticated;

-- ---------------------------------------------------------------------------
-- Cancel, bring back and remove
-- ---------------------------------------------------------------------------
select pg_temp.eq('cancelling a past week on its own', (select public.cancel_team_events(pg_temp.week(-8), 'one'))::text, '1');
select pg_temp.eq('cancelling this and following from next week cancels two',
  (select public.cancel_team_events(pg_temp.week(8), 'following'))::text, '2');
select pg_temp.eq('bringing back all events brings back the weeks to come',
  (select public.restore_team_events(pg_temp.week(15), 'all'))::text, '2');
reset role;
select pg_temp.ok('the past week stays cancelled', (select cancelled_at is not null from public.calendar_events
  where id = pg_temp.week(-8)), true);
set role authenticated;
select pg_temp.fails('a week that has started can''t be removed',
  format($$select public.remove_team_events(%L, 'all')$$, pg_temp.week(-1)));
select pg_temp.eq('removing all events opened from the last week removes the weeks to come',
  (select public.remove_team_events(pg_temp.week(15), 'all'))::text, '2');
reset role;
select pg_temp.eq('and leaves the weeks that happened', pg_temp.weeks(),
  '-15 18:00-19:30 Training @Court 1 | -8 18:00-19:30 Training @Court 2 x | -1 18:00-19:30 Training @Court 1');
set role authenticated;

select pg_temp.as_member('01');
select pg_temp.works('an admin can change any squad''s weeks',
  format($$select public.cancel_team_events(%L, 'following')$$, pg_temp.week(-15)));
reset role;
select pg_temp.eq('cancelling following from a past week leaves the other past weeks alone', pg_temp.weeks(),
  '-15 18:00-19:30 Training @Court 1 x | -8 18:00-19:30 Training @Court 2 x | -1 18:00-19:30 Training @Court 1');

-- ---------------------------------------------------------------------------
-- Calendars kept in the app
-- ---------------------------------------------------------------------------
create or replace function pg_temp.cal(n text) returns uuid language sql as
$$ select id from public.calendars where name = n $$;
create or replace function pg_temp.hq(title text) returns text language sql security definer as
$$ select coalesce(string_agg(
     ((e.starts_at at time zone public.club_timezone())::date - public.club_today())::text || ' ' || e.title
       || ' @' || coalesce(e.location, '') || ' ' || e.status
       || case when e.cancelled_at is not null then ' x' else '' end, ' | ' order by e.starts_at), '')
   from public.hq_calendar_events e where e.series_id = (
     select series_id from public.hq_calendar_events where title = hq.title and series_id is not null limit 1)
   or e.series_id = (select series_id from public.hq_calendar_events where location = hq.title and series_id is not null limit 1) $$;
create or replace function pg_temp.hq_week(title text, n int) returns uuid language sql security definer as
$$ select id from public.hq_calendar_events
   where (title = hq_week.title or location = hq_week.title)
     and (starts_at at time zone public.club_timezone())::date = public.club_today() + n $$;

set role authenticated;
select pg_temp.as_member('01');
select pg_temp.works('an admin adds a club calendar in the app',
  $$select public.admin_save_hq_calendar(null, 'Club', 'yellow', true, null, null, null, true)$$);
select pg_temp.works('and a weekly meeting on it',
  format($$select public.save_hq_event(null, %L, 'meeting', 'Committee night', %s, null, false, '19:00', '20:00', 'Clubrooms', null, %s)$$,
    pg_temp.cal('Club'), pg_temp.day(-1), pg_temp.day(20)));

select pg_temp.as_member('11');
select pg_temp.fails('a coach can''t change the club calendar''s weeks',
  format($$select public.change_hq_event(%L, 'all', 'meeting', 'Coaches night', %s, null, false, '19:00', '20:00', 'Clubrooms', null, null)$$,
    pg_temp.hq_week('Committee night', 6), pg_temp.day(6)));
select pg_temp.fails('nor cancel them', format($$select public.cancel_hq_events(%L, 'all')$$, pg_temp.hq_week('Committee night', 6)));
select pg_temp.fails('nor bring them back', format($$select public.restore_hq_events(%L, 'all')$$, pg_temp.hq_week('Committee night', 6)));
select pg_temp.fails('nor remove them', format($$select public.remove_hq_events(%L, 'all')$$, pg_temp.hq_week('Committee night', 6)));

select pg_temp.as_member('01');
select pg_temp.eq('an admin renames this and following weeks',
  (select public.change_hq_event(pg_temp.hq_week('Committee night', 6), 'following', 'meeting', 'Board meeting',
    public.club_today() + 6, null, false, '19:00', '20:00', 'Clubrooms', null, null))::text, '3');
reset role;
select pg_temp.eq('the week gone keeps its name', pg_temp.hq('Clubrooms'),
  '-1 Committee night @Clubrooms on | 6 Board meeting @Clubrooms on | 13 Board meeting @Clubrooms on | 20 Board meeting @Clubrooms on');
set role authenticated;
select pg_temp.eq('cancelling all events cancels the weeks to come',
  (select public.cancel_hq_events(pg_temp.hq_week('Clubrooms', 13), 'all'))::text, '3');
select pg_temp.eq('bringing back this and following from day 13',
  (select public.restore_hq_events(pg_temp.hq_week('Clubrooms', 13), 'following'))::text, '2');
select pg_temp.eq('removing this and following from day 20',
  (select public.remove_hq_events(pg_temp.hq_week('Clubrooms', 20), 'following'))::text, '1');
reset role;
select pg_temp.eq('so', pg_temp.hq('Clubrooms'),
  '-1 Committee night @Clubrooms on | 6 Board meeting @Clubrooms on x | 13 Board meeting @Clubrooms on');
set role authenticated;

-- A coach's weekly suggestion.
select pg_temp.as_member('11');
select pg_temp.works('a coach suggests three weeks of a bake sale',
  format($$select public.save_hq_event(null, %L, 'social', 'Bake sale', %s, null, false, '09:00', '12:00', 'Canteen', null, %s)$$,
    pg_temp.cal('Club'), pg_temp.day(3), pg_temp.day(17)));
select pg_temp.eq('and changes the place for all of them while they wait',
  (select public.change_hq_event(pg_temp.hq_week('Bake sale', 3), 'all', 'social', 'Bake sale',
    public.club_today() + 3, null, false, '09:00', '12:00', 'Hall', null, null))::text, '3');
select pg_temp.as_member('42');
select pg_temp.fails('another coach can''t change them',
  format($$select public.change_hq_event(%L, 'all', 'social', 'Cake sale', %s, null, false, '09:00', '12:00', 'Hall', null, null)$$,
    pg_temp.hq_week('Bake sale', 3), pg_temp.day(3)));
select pg_temp.fails('nor remove them', format($$select public.remove_hq_events(%L, 'all')$$, pg_temp.hq_week('Bake sale', 3)));
reset role;
select pg_temp.eq('still waiting, in the hall', pg_temp.hq('Bake sale'),
  '3 Bake sale @Hall suggested | 10 Bake sale @Hall suggested | 17 Bake sale @Hall suggested');
set role authenticated;
select pg_temp.as_member('01');
select pg_temp.eq('an admin who changes this and following accepts those weeks',
  (select public.change_hq_event(pg_temp.hq_week('Bake sale', 10), 'following', 'social', 'Bake sale',
    public.club_today() + 10, null, false, '09:00', '12:30', 'Hall', null, null))::text, '2');
reset role;
select pg_temp.eq('the first week still waits', pg_temp.hq('Bake sale'),
  '3 Bake sale @Hall suggested | 10 Bake sale @Hall on | 17 Bake sale @Hall on');
select pg_temp.ok('the accepted weeks name the admin', (select bool_and(decided_by = pg_temp.id('01'))
  from public.hq_calendar_events where title = 'Bake sale' and status = 'on'), true);
set role authenticated;
select pg_temp.as_member('11');
select pg_temp.eq('the coach takes back the week still waiting',
  (select public.remove_hq_events(pg_temp.hq_week('Bake sale', 3), 'all'))::text, '1');

-- ---------------------------------------------------------------------------
-- Moving a calendar in keeps its weekly repeats together
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.works('an admin adds a linked calendar',
  $$select public.admin_save_calendar(null, 'Outlook', 'https://outlook.example/cal.ics', 'blue', true, null, null, null)$$);
select pg_temp.works('and moves it in, with a weekly repeat, a lone repeat and a one-off',
  format('select public.admin_move_calendar_into_hq(%L, %L::jsonb)', pg_temp.cal('Outlook'), jsonb_build_array(
    jsonb_build_object('title', 'Umpiring', 'all_day', false, 'series', 'abc:3',
      'starts_at', (now() + interval '2 days')::text, 'ends_at', (now() + interval '2 days 1 hour')::text),
    jsonb_build_object('title', 'Umpiring', 'all_day', false, 'series', 'abc:3',
      'starts_at', (now() + interval '9 days')::text, 'ends_at', (now() + interval '9 days 1 hour')::text),
    jsonb_build_object('title', 'Umpiring', 'all_day', false, 'series', 'abc:3',
      'starts_at', (now() + interval '16 days')::text, 'ends_at', (now() + interval '16 days 1 hour')::text),
    jsonb_build_object('title', 'Lone', 'all_day', false, 'series', 'xyz:1',
      'starts_at', (now() + interval '3 days')::text, 'ends_at', (now() + interval '3 days 1 hour')::text),
    jsonb_build_object('title', 'Once', 'all_day', false,
      'starts_at', (now() + interval '4 days')::text, 'ends_at', (now() + interval '4 days 1 hour')::text)
  )::text));
reset role;
select pg_temp.eq('the weekly repeat is one series',
  (select count(distinct series_id)::text || ',' || count(*)::text from public.hq_calendar_events
   where calendar_id = pg_temp.cal('Outlook') and title = 'Umpiring' and series_id is not null), '1,3');
select pg_temp.ok('a lone week and a one-off stand alone', (select bool_and(series_id is null) from public.hq_calendar_events
  where calendar_id = pg_temp.cal('Outlook') and title in ('Lone', 'Once')), true);
set role authenticated;
select pg_temp.as_member('01');
select pg_temp.eq('so cancelling all events reaches every week of it',
  (select public.cancel_hq_events((select id from public.hq_calendar_events where title = 'Umpiring' order by starts_at limit 1), 'all'))::text, '3');
reset role;

-- ---------------------------------------------------------------------------
-- Clock times stay put across daylight saving
-- ---------------------------------------------------------------------------
update public.club_settings set timezone = 'Australia/Sydney' where id;
select pg_temp.eq('a week moved across the start of daylight saving keeps 6 pm',
  (select to_char((public.moved_event_times('2026-09-29 18:00+10', '2026-09-29 19:30+10', 7, false, null, null)).starts_at
     at time zone 'Australia/Sydney', 'YYYY-MM-DD HH24:MI')), '2026-10-06 18:00');
select pg_temp.eq('and new times land on the club''s clock too',
  (select to_char((public.moved_event_times('2026-09-29 18:00+10', '2026-09-29 19:30+10', 7, true,
     '2026-09-22 17:00+10', '2026-09-22 19:00+10')).ends_at at time zone 'Australia/Sydney', 'YYYY-MM-DD HH24:MI')), '2026-10-06 19:00');
