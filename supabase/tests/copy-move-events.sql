-- Tests for 20261204300000_copy_move_events.sql: copying or moving an event,
-- or this and following or all events of a weekly repeat, to another squad,
-- team or calendar kept in the app. Signed in as the API role
-- (authenticated) so row level security applies as it does in the app. Run
-- on a fresh database with the migrations and seed-members.sql loaded.
-- Prints one line per check.
--
-- The rules under test, each both ways:
--   - a move needs the right to change the event where it is, and takes only
--     weeks that haven't started; an event that has started can only be
--     copied;
--   - a copy needs only to see the event; it leaves out cancelled weeks
--     except the one opened, and can include weeks gone;
--   - the destination must be a squad or team the member may change, or a
--     calendar kept in the app: admins add to it, others who may suggest
--     copy there as a suggestion and can't move there; a linked calendar is
--     never a destination;
--   - several weeks stay one series in their new home; "coaches and
--     managers only" carries over between squads and teams and is dropped on
--     a club calendar.
--
-- Sample Squad (a1): head coach Casey (11, also Sample Team's), assistant
-- coach Morgan (42), manager Emery (13). Athlete Jordan (31). Admin Alex
-- (01). Committee Indy (23). Another squad's coach Nico (81).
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
create or replace function pg_temp.fails(label text, statement text, pattern text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then
     return case when sqlerrm like pattern then 'PASS ' else 'FAIL ' end || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.day(n int) returns text language sql as
$$ select quote_literal((public.club_today() + n)::text) || '::date' $$;

-- A squad's or team's events as "day name[ staff][ x]", by day from today,
-- separated by " | ", and how many series they make.
create or replace function pg_temp.events_of(p_team text) returns text language sql security definer as
$$ select coalesce(string_agg(((e.starts_at at time zone public.club_timezone())::date - public.club_today())::text
       || ' ' || e.title || case when e.staff_only then ' staff' else '' end
       || case when e.cancelled_at is not null then ' x' else '' end, ' | ' order by e.starts_at), '')
   from public.calendar_events e where e.team_id = pg_temp.id(p_team) $$;
create or replace function pg_temp.series_of(p_team text) returns int language sql security definer as
$$ select count(distinct series_id)::int from public.calendar_events where team_id = pg_temp.id(p_team) and series_id is not null $$;
-- A club calendar's events as "day name status[ x]".
create or replace function pg_temp.on_calendar(p_name text) returns text language sql security definer as
$$ select coalesce(string_agg(((e.starts_at at time zone public.club_timezone())::date - public.club_today())::text
       || ' ' || e.title || ' ' || e.status || case when e.cancelled_at is not null then ' x' else '' end, ' | ' order by e.starts_at), '')
   from public.hq_calendar_events e join public.calendars c on c.id = e.calendar_id where c.name = p_name $$;
create or replace function pg_temp.cal(p_name text) returns uuid language sql security definer as
$$ select id from public.calendars where name = p_name $$;
-- A squad's or team's event n days from today.
create or replace function pg_temp.week(p_team text, n int) returns uuid language sql security definer as
$$ select id from public.calendar_events
   where team_id = pg_temp.id(p_team) and (starts_at at time zone public.club_timezone())::date = public.club_today() + n
   order by starts_at limit 1 $$;
create or replace function pg_temp.cal_week(p_name text, n int) returns uuid language sql security definer as
$$ select e.id from public.hq_calendar_events e join public.calendars c on c.id = e.calendar_id
   where c.name = p_name and (e.starts_at at time zone public.club_timezone())::date = public.club_today() + n
   order by e.starts_at limit 1 $$;
-- copy_or_move_events as SQL text.
create or replace function pg_temp.cm(p_id uuid, p_from_calendar boolean, p_scope text, p_move boolean, p_team uuid, p_calendar uuid) returns text language sql as
$$ select format('select public.copy_or_move_events(%L, %L, %L, %L, %L, %L)', p_id, p_from_calendar, p_scope, p_move, p_team, p_calendar) $$;
create or replace function pg_temp.n(p_sql text) returns int language plpgsql as
$$ declare v int; begin execute p_sql into v; return v; end $$;

-- A second squad, coached by Nico.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000081', 'coach.copy@example.test', now());
update public.profiles set status = 'approved', full_name = 'Nico Other-Coach', role = 'coach',
  wwcc_number = 'WWC0081', wwcc_expires_on = public.club_today() + 400, date_of_birth = public.club_today() - interval '35 years'
where id = pg_temp.id('81');
insert into public.teams (id, name, kind, sort_order) values
  ('00000000-0000-0000-0000-0000000000b1', 'Other Squad', 'squad', 3),
  ('00000000-0000-0000-0000-0000000000b2', 'Old Squad', 'squad', 4);
update public.teams set archived = true where id = pg_temp.id('b2');
insert into public.team_members (team_id, profile_id, team_role, coach_title) values
  (pg_temp.id('b1'), pg_temp.id('81'), 'coach', 'head_coach'),
  (pg_temp.id('b2'), pg_temp.id('11'), 'coach', 'head_coach');
update public.club_settings set features = coalesce(features, '{}') || '{"teamEvents": true}' where id;
-- A calendar still linked from Microsoft 365.
insert into public.calendars (name, url) values ('Outlook', 'https://example.test/club.ics');

set role authenticated;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members may copy and move', has_function_privilege('authenticated', 'public.copy_or_move_events(uuid, boolean, text, boolean, uuid, uuid)', 'execute'), true);
select pg_temp.ok('anon may not', has_function_privilege('anon', 'public.copy_or_move_events(uuid, boolean, text, boolean, uuid, uuid)', 'execute'), false);
select pg_temp.ok('members can''t call the helper', has_function_privilege('authenticated', 'public.event_scope_ids(text, uuid, text)', 'execute'), false);

-- ---------------------------------------------------------------------------
-- A weekly training: two weeks gone, three to come, one cancelled
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.works('the head coach adds five weeks of training',
  format($$select public.save_team_event(null, %L, 'training', 'Training', %s, null, false, '18:00', '19:30', 'Court 1', 'Bring water', false, %s)$$,
    pg_temp.id('a1'), pg_temp.day(-8), pg_temp.day(20)));
select pg_temp.works('and cancels the week in 13 days', format($$select public.cancel_team_events(%L, 'one')$$, pg_temp.week('a1', 13)));
select pg_temp.eq('the squad''s weeks', pg_temp.events_of('a1'), '-8 Training | -1 Training | 6 Training | 13 Training x | 20 Training');

-- ---------------------------------------------------------------------------
-- Copy
-- ---------------------------------------------------------------------------
select pg_temp.eq('the head coach copies all events to his team: past weeks too, the cancelled one left out',
  pg_temp.n(pg_temp.cm(pg_temp.week('a1', 6), false, 'all', false, pg_temp.id('a2'), null))::text, '4');
select pg_temp.eq('the team has them', pg_temp.events_of('a2'), '-8 Training | -1 Training | 6 Training | 20 Training');
select pg_temp.eq('as one weekly series of its own', pg_temp.series_of('a2')::text, '1');
select pg_temp.ok('not the squad''s series',
  (select count(*) = 0 from public.calendar_events a join public.calendar_events b on a.series_id = b.series_id
   where a.team_id = pg_temp.id('a1') and b.team_id = pg_temp.id('a2')), true);
select pg_temp.eq('with the place, times and note',
  (select location || ' ' || to_char(starts_at at time zone public.club_timezone(), 'HH24:MI') || '-'
     || to_char(ends_at at time zone public.club_timezone(), 'HH24:MI') || ' ' || note
   from public.calendar_events where id = pg_temp.week('a2', 6)), 'Court 1 18:00-19:30 Bring water');
select pg_temp.eq('added by the head coach', (select created_by_name from public.calendar_events where id = pg_temp.week('a2', 6)), 'Casey Coach');
select pg_temp.eq('the squad keeps its own', pg_temp.events_of('a1'), '-8 Training | -1 Training | 6 Training | 13 Training x | 20 Training');

select pg_temp.eq('copying the cancelled week on its own brings it across as on',
  pg_temp.n(pg_temp.cm(pg_temp.week('a1', 13), false, 'one', false, pg_temp.id('a2'), null))::text, '1');
select pg_temp.eq('on, and on its own', (select (cancelled_at is null)::text || ',' || (series_id is null)::text
  from public.calendar_events where id = pg_temp.week('a2', 13)), 'true,true');

select pg_temp.as_member('42');
select pg_temp.fails('the squad''s assistant coach can''t copy to a team he doesn''t coach',
  pg_temp.cm(pg_temp.week('a1', 6), false, 'one', false, pg_temp.id('a2'), null), '%coaches and managers can add%');
select pg_temp.as_member('31');
select pg_temp.fails('an athlete can''t copy one anywhere',
  pg_temp.cm(pg_temp.week('a1', 6), false, 'one', false, pg_temp.id('a1'), null), '%coaches and managers can add%');
select pg_temp.as_member('81');
select pg_temp.fails('another squad''s coach can''t copy an event he can''t see',
  pg_temp.cm((select id from public.calendar_events where team_id = '00000000-0000-0000-0000-0000000000a1' order by starts_at offset 2 limit 1),
    false, 'one', false, pg_temp.id('b1'), null), '%no longer on the calendar%');

-- ---------------------------------------------------------------------------
-- Move
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.fails('the head coach can''t move to a squad he doesn''t coach',
  pg_temp.cm(pg_temp.week('a1', 6), false, 'following', true, pg_temp.id('b1'), null), '%coaches and managers can add%');
select pg_temp.fails('nor to an old squad', pg_temp.cm(pg_temp.week('a1', 6), false, 'one', true, pg_temp.id('b2'), null), '%no longer there%');
select pg_temp.fails('nor move one that has started', pg_temp.cm(pg_temp.week('a1', -1), false, 'one', true, pg_temp.id('a2'), null), '%has started stays where it is%');
select pg_temp.fails('nor move one to where it is', pg_temp.cm(pg_temp.week('a1', 6), false, 'one', true, pg_temp.id('a1'), null), '%already on that calendar%');
select pg_temp.as_member('42');
select pg_temp.fails('the assistant coach can copy within the squad but not move to the team',
  pg_temp.cm(pg_temp.week('a1', 6), false, 'one', true, pg_temp.id('a2'), null), '%coaches and managers can add%');

select pg_temp.as_member('01');
select pg_temp.eq('an admin moves this and following events to the other squad: only weeks to come, the cancelled one still cancelled',
  pg_temp.n(pg_temp.cm(pg_temp.week('a1', 6), false, 'following', true, pg_temp.id('b1'), null))::text, '3');
select pg_temp.eq('the other squad has them', pg_temp.events_of('b1'), '6 Training | 13 Training x | 20 Training');
select pg_temp.eq('as one series', pg_temp.series_of('b1')::text, '1');
select pg_temp.eq('the squad keeps the weeks gone', pg_temp.events_of('a1'), '-8 Training | -1 Training');

select pg_temp.as_member('11');
select pg_temp.works('the head coach adds a coaches-only planning meeting', format($$select public.save_team_event(null, %L,
  'meeting', 'Planning', %s, null, false, '19:00', '20:00', null, null, true, null)$$, pg_temp.id('a1'), pg_temp.day(5)));
select pg_temp.eq('and moves it to his team: one event',
  pg_temp.n(pg_temp.cm(pg_temp.week('a1', 5), false, 'one', true, pg_temp.id('a2'), null))::text, '1');
select pg_temp.eq('still coaches and managers only, gone from the squad',
  pg_temp.events_of('a2') || ' / ' || pg_temp.events_of('a1'),
  '-8 Training | -1 Training | 5 Planning staff | 6 Training | 13 Training | 20 Training / -8 Training | -1 Training');
select pg_temp.fails('a one-off has no following events', pg_temp.cm(pg_temp.week('a2', 5), false, 'following', false, pg_temp.id('a1'), null), '%doesn''t repeat%');
select pg_temp.fails('a choice it doesn''t know', pg_temp.cm(pg_temp.week('a2', 5), false, 'some', false, pg_temp.id('a1'), null), '%Choose this event%');
select pg_temp.fails('one destination at a time', pg_temp.cm(pg_temp.week('a2', 5), false, 'one', false, pg_temp.id('a1'), pg_temp.cal('Outlook')), '%Choose one squad, team or calendar%');
select pg_temp.fails('and one is needed', pg_temp.cm(pg_temp.week('a2', 5), false, 'one', false, null, null), '%Choose one squad, team or calendar%');

-- ---------------------------------------------------------------------------
-- Club calendars kept in the app
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.works('an admin adds a club calendar that takes suggestions',
  $$select public.admin_save_hq_calendar(null, 'Club', 'yellow', true, null, null, null, true)$$);
select pg_temp.as_member('11');
select pg_temp.fails('a linked calendar is never a destination',
  pg_temp.cm(pg_temp.week('a2', 6), false, 'one', false, null, pg_temp.cal('Outlook')), '%kept in the app%');
select pg_temp.fails('the head coach can''t move an event onto the club calendar',
  pg_temp.cm(pg_temp.week('a2', 5), false, 'one', true, null, pg_temp.cal('Club')), '%Copy it as a suggestion%');
select pg_temp.eq('he copies it there as a suggestion',
  pg_temp.n(pg_temp.cm(pg_temp.week('a2', 5), false, 'one', false, null, pg_temp.cal('Club')))::text, '1');
select pg_temp.eq('waiting for an admin, for everyone it''s shown to once accepted', pg_temp.on_calendar('Club'), '5 Planning suggested');
select pg_temp.as_member('31');
select pg_temp.ok('the athlete doesn''t see the suggestion', (select count(*) = 0 from public.hq_calendar_events), true);

select pg_temp.as_member('01');
select pg_temp.eq('an admin moves the team''s training to come onto the club calendar',
  pg_temp.n(pg_temp.cm(pg_temp.week('a2', 6), false, 'all', true, null, pg_temp.cal('Club')))::text, '2');
select pg_temp.eq('on the calendar straight away, as one series', pg_temp.on_calendar('Club'), '5 Planning suggested | 6 Training on | 20 Training on');
select pg_temp.ok('one series', (select count(distinct series_id) = 1 and bool_and(series_id is not null) from public.hq_calendar_events where title = 'Training'), true);
select pg_temp.eq('the team keeps the weeks gone, and the one-off week it copied separately',
  pg_temp.events_of('a2'), '-8 Training | -1 Training | 5 Planning staff | 13 Training');
select pg_temp.eq('the copy of the coaches-only meeting is no longer coaches-only there: a club calendar has its own audience',
  (select count(*)::text from public.hq_calendar_events where title = 'Planning'), '1');

-- From a club calendar.
select pg_temp.as_member('11');
select pg_temp.eq('the head coach, who sees the club calendar, copies its training to his squad',
  pg_temp.n(pg_temp.cm(pg_temp.cal_week('Club', 6), true, 'all', false, pg_temp.id('a1'), null))::text, '2');
select pg_temp.eq('on the squad', pg_temp.events_of('a1'), '-8 Training | -1 Training | 6 Training | 20 Training');
select pg_temp.fails('but can''t move the club''s events', pg_temp.cm(pg_temp.cal_week('Club', 6), true, 'one', true, pg_temp.id('a1'), null), '%Only admins can move this calendar%');
select pg_temp.fails('nor copy a suggestion that isn''t on the calendar',
  pg_temp.cm((select id from public.hq_calendar_events where status = 'suggested'), true, 'one', false, pg_temp.id('a1'), null), '%no longer on the calendar%');
select pg_temp.as_member('01');
select pg_temp.eq('an admin moves the club''s following events to the other squad',
  pg_temp.n(pg_temp.cm(pg_temp.cal_week('Club', 6), true, 'following', true, pg_temp.id('b1'), null))::text, '2');
select pg_temp.eq('the club calendar keeps only the suggestion', pg_temp.on_calendar('Club'), '5 Planning suggested');
select pg_temp.eq('the other squad has two trainings a day', pg_temp.events_of('b1'), '6 Training | 6 Training | 13 Training x | 20 Training | 20 Training');

-- Switched off.
reset role;
update public.club_settings set features = features || '{"teamEvents": false}' where id;
set role authenticated;
select pg_temp.as_member('01');
select pg_temp.fails('with squad and team events off, nothing moves', pg_temp.cm(pg_temp.week('b1', 20), false, 'one', true, pg_temp.id('a1'), null), '%no longer on the calendar%');
