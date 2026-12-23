-- Tests for 20261224100000_birthday_pushes.sql: a happy birthday notification
-- at 9 am club time (PUSH-10). Run on a fresh database with the migrations and
-- seed-members.sql loaded. Prints one line per check.
--
-- The rules under test, each for every kind of member, both ways:
--   - nobody is sent anything until an admin turns on Celebration cards, or
--     outside the pilot when it is pilot-only;
--   - the member and a child's verified parents or guardians, and nobody else;
--   - from 9 am until midday, on the day, once;
--   - it never names a child, or gives a date or an age;
--   - someone who turned every kind of notification off gets none.
--
-- Jordan (31, 14) and Alex (01) have their birthday today. Logan (41) is
-- Jordan's parent, Morgan (42) a coach and Jordan's guardian.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.is(label text, actual text, expected text) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual, 'null') || ')' $$;

-- Keep what would go to Expo, instead of sending it.
create table net.sent (id serial, body jsonb);
create or replace function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb,
  headers jsonb default '{}'::jsonb, timeout_milliseconds int default 1000)
returns bigint language sql as $$ insert into net.sent (body) values (body) returning id::bigint $$;
create or replace function pg_temp.messages() returns setof jsonb language sql as
$$ select m from net.sent s, jsonb_array_elements(s.body) m $$;

-- Today at a club time, whatever the time is now.
create or replace function pg_temp.at(t time) returns timestamptz language sql as
$$ select (public.club_today() + t) at time zone public.club_timezone() $$;
-- Runs the job as if nobody had been told today, and says who it told.
create or replace function pg_temp.told_at(t time) returns text language plpgsql as
$$ begin
  delete from net.sent where id > 0;
  perform public.send_birthday_pushes(pg_temp.at(t));
  return (select coalesce(string_agg(right(k.profile_id::text, 2), ',' order by k.profile_id::text), '')
    from pg_temp.messages() m join public.push_tokens k on k.token = m->>'to');
end $$;
create or replace function pg_temp.told(t time) returns text language plpgsql as
$$ begin
  update public.push_settings set birthday_sent_on = null where birthday_sent_on is not null;
  return pg_temp.told_at(t);
end $$;
create or replace function pg_temp.features(patch jsonb) returns void language sql as
$$ update public.club_settings set features = coalesce(features, '{}') || patch where id $$;
create or replace function pg_temp.born(n text, years int, days int default 0) returns void language sql as
$$ update public.profiles set date_of_birth = (public.club_today() - make_interval(years => years) + make_interval(days => days))::date where id = pg_temp.id(n) $$;

-- Everyone has a phone. Nobody else was born today.
update public.profiles set date_of_birth = date_of_birth + 40
  where to_char(date_of_birth, 'MM-DD') in (to_char(public.club_today(), 'MM-DD'), '02-29');
insert into public.push_tokens (token, profile_id, platform, club_code)
  select 'ExponentPushToken[' || right(id::text, 2) || ']', id, 'ios', 'THUNDER' from public.profiles;
update public.club_settings set club_name = 'Thunder Netball' where id;
-- On 29 February only a leap year has a birthday today.
select pg_temp.born('31', case when to_char(public.club_today(), 'MM-DD') = '02-29' then 16 else 14 end);
select pg_temp.born('01', 40);

select pg_temp.ok('members cannot run the birthday job', has_function_privilege('authenticated', 'public.send_birthday_pushes(timestamptz)', 'execute'), false);
select pg_temp.ok('anon cannot run the birthday job', has_function_privilege('anon', 'public.send_birthday_pushes(timestamptz)', 'execute'), false);

select pg_temp.is('off by default: nobody is told', pg_temp.told('09:00'), '');
select pg_temp.features('{"celebrations": true}');

select pg_temp.is('at 9 am: Alex, Jordan and Jordan''s verified parent and guardian, nobody else', pg_temp.told('09:00'), '01,31,41,42');
select pg_temp.is('5 minutes later, nobody is told twice', pg_temp.told_at('09:05'), '');
select pg_temp.is('nothing before 9 am', pg_temp.told('08:59'), '');
select pg_temp.is('it catches up if the job was stopped', pg_temp.told('11:55'), '01,31,41,42');
select pg_temp.is('but not from midday', pg_temp.told('12:00'), '');
select pg_temp.is('nor at night', pg_temp.told('21:00'), '');

select pg_temp.is('told again at 9 am, for the words', pg_temp.told('09:00'), '01,31,41,42');
select pg_temp.is('the member''s says happy birthday from the club',
  (select m->>'title' || ' ' || (m->>'body') from pg_temp.messages() m where m->>'to' = 'ExponentPushToken[31]'),
  'Happy birthday! Have a great day, from everyone at Thunder Netball.');
select pg_temp.is('a parent''s says it''s a birthday in the family',
  (select m->>'title' || ' ' || (m->>'body') from pg_temp.messages() m where m->>'to' = 'ExponentPushToken[41]'),
  'A birthday in your family today Happy birthday from everyone at Thunder Netball.');
select pg_temp.ok('no notification names a child, or gives a date or an age',
  (select bool_or(m::text ilike '%jordan%' or (m->>'title') || (m->>'body') ~ '[0-9]') from pg_temp.messages() m), false);
select pg_temp.is('a tap opens Today in the club it came from',
  (select string_agg(distinct m->>'data', '|') from pg_temp.messages() m),
  '{"club": "THUNDER", "href": "/", "kind": "birthday"}');

-- Who isn't told.
update public.profiles set verified_at = null where id = pg_temp.id('41');
select pg_temp.is('an unverified parent isn''t told', pg_temp.told('09:00'), '01,31,42');
update public.profiles set verified_at = now() where id = pg_temp.id('41');

update public.profiles set status = 'rejected' where id = pg_temp.id('01');
select pg_temp.is('nor someone no longer approved', pg_temp.told('09:00'), '31,41,42');
update public.profiles set status = 'approved' where id = pg_temp.id('01');

insert into public.push_settings (profile_id, todos, messages, chat, events)
  values (pg_temp.id('01'), false, false, false, false)
  on conflict (profile_id) do update set todos = false, messages = false, chat = false, events = false;
select pg_temp.is('nor someone who turned every notification off', pg_temp.told('09:00'), '31,41,42');
update public.push_settings set messages = true where profile_id = pg_temp.id('01');
select pg_temp.is('one kind left on is enough', pg_temp.told('09:00'), '01,31,41,42');
select pg_temp.is('and their switches are left as they were',
  (select concat_ws(',', todos, messages, chat, events) from public.push_settings where profile_id = pg_temp.id('01')), 'f,t,f,f');
select pg_temp.ok('someone told who never set a switch keeps them all on',
  (select todos and messages and chat and events from public.push_settings where profile_id = pg_temp.id('31')), true);

-- One each.
select pg_temp.born('41', 45);
select pg_temp.is('a parent born the same day as their child is told', pg_temp.told('09:00'), '01,31,41,42');
select pg_temp.is('once, about their own',
  (select string_agg(m->>'title', '|') from pg_temp.messages() m where m->>'to' = 'ExponentPushToken[41]'), 'Happy birthday!');
select pg_temp.born('41', 45, 60);

-- An adult child, and the days either side.
select pg_temp.born('31', 20);
update public.profiles set under_17 = false where id = pg_temp.id('31');
select pg_temp.is('an adult''s parents aren''t told', pg_temp.told('09:00'), '01,31');
select pg_temp.born('31', 20, 1);
select pg_temp.born('01', 40, -1);
select pg_temp.is('nobody the day before or the day after', pg_temp.told('09:00'), '');

-- 29 February, with the club's day set for these checks only.
begin;
create or replace function public.club_today() returns date language sql stable set search_path = '' as
$$ select current_setting('test.today')::date $$;
select set_config('test.today', '2027-03-01', true);
update public.profiles set date_of_birth = '2000-02-29' where id = pg_temp.id('01');
update public.profiles set date_of_birth = '1990-07-07' where id <> pg_temp.id('01');
select pg_temp.is('born on 29 February: 1 March in 2027', pg_temp.told('09:00'), '01');
select set_config('test.today', '2028-02-29', true);
select pg_temp.is('29 February in 2028', pg_temp.told('09:00'), '01');
select set_config('test.today', '2028-03-01', true);
select pg_temp.is('and not 1 March in 2028', pg_temp.told('09:00'), '');
rollback;

-- Pilot teams only.
select pg_temp.born('01', 40);
select pg_temp.born('31', 20);
update public.club_settings set pilot_features = coalesce(pilot_features, '{}') || '{"celebrations": true}' where id;
select pg_temp.is('pilot teams only: Alex, an admin, is told, not Jordan outside the pilot', pg_temp.told('09:00'), '01');
update public.teams set pilot = true where id in (select team_id from public.team_members where profile_id = pg_temp.id('31'));
select pg_temp.is('and Jordan is once their team is in it', pg_temp.told('09:00'), '01,31');
