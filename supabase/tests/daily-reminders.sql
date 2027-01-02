-- Tests for the daily reminder in 20270102200000_notification_kinds.sql
-- (docs/specs/notifications.md, PUSH-13): the check-in and daily actions still
-- to do, in the morning, the afternoon or both. Run on a fresh database with
-- the migrations and seed-members.sql loaded. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', case when n = '' then '' else '00000000-0000-0000-0000-0000000000' || n end, false) $$;
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.eq(label text, actual text, expected text) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (allowed)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;

create table net.sent (id serial, body jsonb);
create or replace function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb,
  headers jsonb default '{}'::jsonb, timeout_milliseconds int default 1000)
returns bigint language sql as $$ insert into net.sent (body) values (body) returning id::bigint $$;
-- Runs the job at a club time today and says who was sent what, by member number.
create or replace function pg_temp.at(clock time) returns text language plpgsql as $$
declare v text;
begin
  delete from net.sent where true;
  perform public.send_daily_reminder_pushes((public.club_today() + clock) at time zone public.club_timezone());
  select string_agg(right(t.profile_id::text, 2) || ' ' || (m ->> 'title') || '. ' || (m ->> 'body') || ' ' || (m -> 'data' ->> 'href'), ' | ' order by t.profile_id)
    into v from net.sent s, jsonb_array_elements(s.body) m join public.push_tokens t on t.token = m ->> 'to';
  return coalesce(v, 'nobody');
end $$;
-- As if it were a new day for everyone.
create or replace function pg_temp.new_day() returns void language sql as
$$ update public.push_settings set reminders_looked_at = null where true $$;

-- Jordan (31, a child with a verified parent) has done today's check-in; Kai
-- (32) hasn't. Casey (11) is a coach, with no check-in.
insert into public.push_tokens (token, profile_id, platform, club_code)
  select 'ExponentPushToken[' || n || ']', pg_temp.id(n), 'ios', 'THUNDER' from unnest(array['11', '31', '32', '41']) n;
update public.club_settings set features = coalesce(features, '{}'::jsonb) || '{"dailyStreaks": true}' where id;

select pg_temp.eq('members choose their own time', has_function_privilege('authenticated', 'public.set_daily_reminders(text)', 'execute')::text, 'true');
select pg_temp.eq('signed-out visitors can''t', has_function_privilege('anon', 'public.set_daily_reminders(text)', 'execute')::text, 'false');
select pg_temp.eq('nor can a member run the job', has_function_privilege('authenticated', 'public.send_daily_reminder_pushes(timestamptz)', 'execute')::text, 'false');

select pg_temp.as_member('32');
select pg_temp.eq('morning until changed', public.my_daily_reminders(), 'morning');
select pg_temp.fails('midnight isn''t a choice', $$select public.set_daily_reminders('midnight')$$);
select pg_temp.fails('nor is nothing', $$select public.set_daily_reminders(null)$$);
select pg_temp.as_member('');

select pg_temp.eq('nothing at 6:55 am', pg_temp.at('06:55'), 'nobody');
select pg_temp.eq('at 7 am only Kai, whose check-in is still to do', left(pg_temp.at('07:00'), 26), '32 Do your daily check-in.');
select pg_temp.eq('once', pg_temp.at('07:05'), 'nobody');
select pg_temp.eq('and not again in the afternoon', pg_temp.at('16:00'), 'nobody');

-- Daily actions.
select pg_temp.new_day();
select pg_temp.as_member('31');
create temp table a as select public.save_daily_action(null, 'Secret stretch', array[1,2,3,4,5,6,7]) as id;
select pg_temp.as_member('11');
select public.save_daily_action(null, 'Walk', array[1,2,3,4,5,6,7]), public.save_daily_action(null, 'Read', array[1,2,3,4,5,6,7]);
-- A rest day today, so never counted.
select public.save_daily_action(null, 'Rest', array[extract(isodow from public.club_today() + 1)::int]);
select pg_temp.as_member('32');
select public.save_daily_action(null, 'Juggle', array[1,2,3,4,5,6,7]);
select public.set_daily_reminders('both');
select pg_temp.as_member('11');
select public.set_daily_reminders('afternoon');
select pg_temp.as_member('');
select pg_temp.eq('morning: Jordan and Kai, counted and never named', pg_temp.at('07:00'),
  '31 1 daily action for today. Open Today to tick it off / | 32 Do your daily check-in. And 1 daily action for today /');
select pg_temp.eq('nothing at midday', pg_temp.at('12:30'), 'nobody');
select pg_temp.eq('afternoon: Casey, and Kai who chose both', pg_temp.at('16:00'),
  '11 2 daily actions for today. Open Today to tick them off / | 32 Do your daily check-in. And 1 daily action for today /');
select pg_temp.eq('once', pg_temp.at('16:05'), 'nobody');

-- Done already: never sent.
select pg_temp.new_day();
select pg_temp.as_member('31');
select public.tick_daily_action((select id from a), true);
select public.set_daily_reminders('both');
select pg_temp.as_member('');
select pg_temp.eq('ticked off before 7 am: Jordan isn''t told', (pg_temp.at('07:00') like '%31 %')::text, 'false');
insert into public.check_ins (athlete_id, day, sleep, soreness, stress, mood) values (pg_temp.id('32'), public.club_today(), 4, 4, 4, 4);
select pg_temp.eq('Kai''s afternoon one leaves out the check-in done since', split_part(pg_temp.at('16:00'), ' | ', 2),
  '32 1 daily action for today. Open Today to tick it off /');

-- Won't do: never sent.
select pg_temp.new_day();
select pg_temp.as_member('31');
select public.tick_daily_action((select id from a), false);
select public.skip_daily_action((select id from a), true);
select pg_temp.as_member('');
select pg_temp.eq('one they said they won''t do isn''t sent', (pg_temp.at('07:00') like '%31 %')::text, 'false');

-- Nothing is set off there and then.
select pg_temp.new_day();
select pg_temp.as_member('31');
select public.skip_daily_action((select id from a), false);
select public.pause_daily_action((select id from a), true);
select pg_temp.as_member('');
select pg_temp.eq('a paused action isn''t sent', (pg_temp.at('07:00') like '%31 %')::text, 'false');
select pg_temp.as_member('31');
select public.pause_daily_action((select id from a), false);
select pg_temp.as_member('');
select pg_temp.eq('carried on at 9 am, it waits for the next time', pg_temp.at('09:00'), 'nobody');

-- The switch, and the club's.
select pg_temp.new_day();
select pg_temp.as_member('32');
select public.set_notification_kind('check_ins', false);
select pg_temp.as_member('');
select pg_temp.eq('Check-ins and streaks off: Kai isn''t told', (pg_temp.at('07:00') like '%32 %')::text, 'false');
select pg_temp.new_day();
update public.club_settings set features = features || '{"dailyStreaks": false}' where id;
select pg_temp.eq('Daily streaks off in the club: no actions are sent', pg_temp.at('07:00'), 'nobody');
update public.club_settings set features = features || '{"dailyStreaks": true}' where id;
-- A child whose parent is no longer linked is locked out.
select pg_temp.new_day();
delete from public.guardianships where athlete_id = pg_temp.id('31');
select pg_temp.eq('a locked child isn''t told', (pg_temp.at('07:00') like '%31 %')::text, 'false');
select pg_temp.new_day();
select pg_temp.eq('nothing in the quiet hours', pg_temp.at('20:30'), 'nobody');
