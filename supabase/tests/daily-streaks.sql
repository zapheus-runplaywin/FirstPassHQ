-- Tests for 20270102100000_daily_streaks.sql and 20270103100000_daily_action_skips.sql: daily actions on a member's own
-- to-do list, and the streak they build. Run on a database with the migrations
-- and seed-members.sql loaded. Prints one line per check.
--
-- The rules under test:
--   - off until an admin turns Daily streaks on; off hides and deletes nothing;
--   - only approved members have them, children included, and only the member
--     reads, changes, ticks, pauses or deletes their own: not an admin, their
--     coach or their parent;
--   - rest days never count against a streak and today isn't missed yet;
--   - one missed day in 7 is forgiven, a second starts again, best is kept;
--   - a day the member says they won't do it is a rest day, not a miss;
--   - a pause holds the streak, and new days don't change earlier ones.
--
-- Casey (11) coach, Jordan (31, 14 years old), Kai (32, adult athlete),
-- Logan (41, Jordan's parent), Alex (01) admin.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', case when n = '' then '' else '00000000-0000-0000-0000-0000000000' || n end, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.eq(label text, actual text, expected text) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, q text, want text) returns text language plpgsql as
$$ begin execute q; return 'FAIL ' || label || ' (was allowed)';
   exception when others then
     return case when sqlerrm like want then 'PASS ' else 'FAIL ' end || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.features(patch jsonb) returns void language sql security definer as
$$ update public.club_settings set features = coalesce(features, '{}') || patch where id $$;
-- An action's id by name, whoever owns it.
create or replace function pg_temp.a(t text) returns uuid language sql security definer as
$$ select id from public.daily_actions where title = t $$;
-- What the signed-in member sees of an action: "streak/best", with "due",
-- "done", "wont" and "paused" when they are true.
create or replace function pg_temp.seen(t text) returns text language sql as
$$ select streak || '/' || best || case when due_today then ' due' else '' end
     || case when done_today then ' done' else '' end || case when skipped_today then ' wont' else '' end || case when paused then ' paused' else '' end
   from public.my_daily_actions() where title = t $$;
-- An every-day action for Kai whose history is written out as one letter a
-- day ending yesterday: x ticked, - missed, w won't do.
create or replace function pg_temp.history(t text, h text) returns void language plpgsql security definer as
$$ declare v uuid; begin
     insert into public.daily_actions (profile_id, title, days, counted_from)
     values ('00000000-0000-0000-0000-000000000032', t, '{1,2,3,4,5,6,7}', public.club_today() - length(h)) returning id into v;
     insert into public.daily_action_ticks (action_id, day)
     select v, public.club_today() - length(h) + i - 1 from generate_series(1, length(h)) i where substr(h, i, 1) = 'x';
     insert into public.daily_action_skips (action_id, day)
     select v, public.club_today() - length(h) + i - 1 from generate_series(1, length(h)) i where substr(h, i, 1) = 'w';
   end $$;
-- Moves everything about an action back in time, as if days had passed.
create or replace function pg_temp.days_pass(t text, n integer) returns void language plpgsql security definer as
$$ begin
     update public.daily_action_ticks set day = day - 1000 - n where action_id = pg_temp.a(t);
     update public.daily_action_ticks set day = day + 1000 where action_id = pg_temp.a(t);
     update public.daily_action_skips set day = day - 1000 - n where action_id = pg_temp.a(t);
     update public.daily_action_skips set day = day + 1000 where action_id = pg_temp.a(t);
     update public.daily_actions set counted_from = counted_from - n, carried_miss = carried_miss - n,
       paused_on = paused_on - n where title = t;
   end $$;
create or replace function pg_temp.dow(n integer) returns integer language sql as
$$ select extract(isodow from public.club_today() + n)::integer $$;

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('anon can call none of it', bool_or(has_function_privilege('anon', f, 'execute')), false)
from unnest(array['public.my_daily_actions()', 'public.save_daily_action(uuid, text, integer[])',
  'public.tick_daily_action(uuid, boolean)', 'public.skip_daily_action(uuid, boolean)', 'public.pause_daily_action(uuid, boolean)', 'public.delete_daily_action(uuid)']) f;
select pg_temp.ok('the inner functions aren''t for the app to call', bool_or(has_function_privilege('authenticated', f, 'execute')), false)
from unnest(array['public.daily_action_streak(public.daily_actions, date)', 'public.has_daily_streaks()', 'public.own_daily_action(uuid)']) f;
select pg_temp.ok('members can''t reach the tables', bool_or(has_table_privilege('authenticated', t, 'select,insert,update,delete')), false)
from unnest(array['public.daily_actions', 'public.daily_action_ticks', 'public.daily_action_skips']) t;

set role authenticated;
-- ---------------------------------------------------------------------------
-- The switch
-- ---------------------------------------------------------------------------
select pg_temp.as_member('32');
select pg_temp.fails('with the switch never set, Kai can''t add one', $$select public.save_daily_action(null, 'Stretch', '{1}')$$, '%turned on%');
select pg_temp.features('{"dailyStreaks": true}');

-- ---------------------------------------------------------------------------
-- Adding
-- ---------------------------------------------------------------------------
select pg_temp.ok('Kai adds one', public.save_daily_action(null, '  Stretch ', '{7,1,2,3,4,5,6,6,9}') is not null, true);
select pg_temp.eq('its name is trimmed and its days put in order', (select title || array_to_string(days, '') from public.my_daily_actions()), 'Stretch1234567');
select pg_temp.fails('a blank name is refused', $$select public.save_daily_action(null, '  ', '{1}')$$, 'Say what%');
select pg_temp.fails('no days is refused', $$select public.save_daily_action(null, 'Nap', '{}')$$, 'Pick at least%');
select pg_temp.fails('only made-up days is refused', $$select public.save_daily_action(null, 'Nap', '{0,8}')$$, 'Pick at least%');
select pg_temp.eq('a new one is due with no streak', pg_temp.seen('Stretch'), '0/0 due');
select public.tick_daily_action(pg_temp.a('Stretch'), true);
select public.tick_daily_action(pg_temp.a('Stretch'), true);
select pg_temp.eq('ticked twice counts once', pg_temp.seen('Stretch'), '1/1 due done');
select public.tick_daily_action(pg_temp.a('Stretch'), false);
select pg_temp.eq('Undo takes today back', pg_temp.seen('Stretch'), '0/0 due');
select public.tick_daily_action(pg_temp.a('Stretch'), true);

-- ---------------------------------------------------------------------------
-- Nobody else
-- ---------------------------------------------------------------------------
select pg_temp.as_member('31');
select pg_temp.ok('Jordan (14) adds one', public.save_daily_action(null, 'Jordan shoots', '{1,2,3,4,5,6,7}') is not null, true);
select pg_temp.eq('Jordan sees only their own', (select string_agg(title, ',') from public.my_daily_actions()), 'Jordan shoots');
select pg_temp.as_member(n), pg_temp.eq(who || ' sees none of Jordan''s', (select count(*)::text from public.my_daily_actions()), '0')
from (values ('01', 'an admin'), ('11', 'a coach'), ('41', 'Jordan''s parent')) v(n, who);
select pg_temp.as_member(n), pg_temp.fails(who || ' can''t ' || what, q, '%has been deleted')
from (values ('01', 'an admin'), ('11', 'a coach'), ('41', 'Jordan''s parent'), ('32', 'a teammate')) v(n, who),
  (values ('rename it', $$select public.save_daily_action(pg_temp.a('Jordan shoots'), 'Hacked', '{1}')$$),
    ('tick it', $$select public.tick_daily_action(pg_temp.a('Jordan shoots'), true)$$),
    ('say it won''t be done', $$select public.skip_daily_action(pg_temp.a('Jordan shoots'), true)$$),
    ('pause it', $$select public.pause_daily_action(pg_temp.a('Jordan shoots'), true)$$),
    ('delete it', $$select public.delete_daily_action(pg_temp.a('Jordan shoots'))$$)) w(what, q);
select pg_temp.as_member('31');
select pg_temp.eq('Jordan''s is untouched', pg_temp.seen('Jordan shoots'), '0/0 due');
reset role;
create temp table held as select status from public.profiles where id = '00000000-0000-0000-0000-000000000031';
update public.profiles set status = 'pending' where id = '00000000-0000-0000-0000-000000000031';
set role authenticated;
select pg_temp.eq('someone not approved sees none', (select count(*)::text from public.my_daily_actions()), '0');
select pg_temp.fails('someone not approved can''t add one', $$select public.save_daily_action(null, 'X', '{1}')$$, '%turned on%');
reset role;
update public.profiles set status = (select status from held) where id = '00000000-0000-0000-0000-000000000031';
set role authenticated;

-- ---------------------------------------------------------------------------
-- The streak
-- ---------------------------------------------------------------------------
select pg_temp.as_member('32');
select pg_temp.history('H ' || h, h) from unnest(array['xxx', 'xxx-', 'xxx-xx', 'xx-x-', 'x--', 'xx-xxxxxx-', 'xx-xxxxx-x', '---xx', 'xxxxx--x']) h;
select pg_temp.eq(label, pg_temp.seen('H ' || h), want) from (values
  ('three days, today still to do', 'xxx', '3/3 due'),
  ('one missed day is forgiven', 'xxx-', '3/3 due'),
  ('and the count carries on after it', 'xxx-xx', '5/5 due'),
  ('a second miss within 7 days starts again', 'xx-x-', '0/3 due'),
  ('two missed in a row starts again', 'x--', '0/1 due'),
  ('misses 7 days apart are both forgiven', 'xx-xxxxxx-', '8/8 due'),
  ('misses 6 days apart are not', 'xx-xxxxx-x', '1/7 due'),
  ('misses before the first tick cost nothing', '---xx', '2/2 due'),
  ('the best is kept after starting again', 'xxxxx--x', '1/5 due')) v(label, h, want);

-- Rest days: done only on the weekdays 3 days ago and today.
reset role;
insert into public.daily_actions (profile_id, title, days, counted_from)
values ('00000000-0000-0000-0000-000000000032', 'Gym', array[pg_temp.dow(0), pg_temp.dow(-3)]::smallint[], public.club_today() - 7);
insert into public.daily_action_ticks select pg_temp.a('Gym'), public.club_today() - d from unnest(array[7, 3]) d;
-- Only once a week: a missed week is forgiven, two in a row aren't.
insert into public.daily_actions (profile_id, title, days, counted_from)
select '00000000-0000-0000-0000-000000000032', t, array[pg_temp.dow(0)]::smallint[], public.club_today() - 21 from unnest(array['Weekly one', 'Weekly two']) t;
insert into public.daily_action_ticks values (pg_temp.a('Weekly one'), public.club_today() - 21), (pg_temp.a('Weekly one'), public.club_today() - 14),
  (pg_temp.a('Weekly two'), public.club_today() - 21);
-- A rest day today.
insert into public.daily_actions (profile_id, title, days) values ('00000000-0000-0000-0000-000000000032', 'Tomorrow', array[pg_temp.dow(1)]::smallint[]);
set role authenticated;
select pg_temp.eq('rest days never break it', pg_temp.seen('Gym'), '2/2 due');
select pg_temp.eq('once a week: one missed week is forgiven', pg_temp.seen('Weekly one'), '2/2 due');
select pg_temp.eq('once a week: two missed in a row start again', pg_temp.seen('Weekly two'), '0/1 due');
select pg_temp.eq('on a rest day it isn''t due', pg_temp.seen('Tomorrow'), '0/0');
select pg_temp.fails('and can''t be ticked', $$select public.tick_daily_action(pg_temp.a('Tomorrow'), true)$$, '%rest day%');

-- ---------------------------------------------------------------------------
-- Won't do
-- ---------------------------------------------------------------------------
select pg_temp.history('W ' || h, h) from unnest(array['xxx', 'xxxw', 'xxxwwwwwwwwww', 'xx-w-', 'xx-wx', 'x-wwwwwwwx-']) h;
select pg_temp.eq(label, pg_temp.seen('W ' || h), want) from (values
  ('a day they said they won''t do isn''t a miss', 'xxxw', '3/3 due'),
  ('however many there are', 'xxxwwwwwwwwww', '3/3 due'),
  ('it doesn''t forgive a second miss either side of it', 'xx-w-', '0/2 due'),
  ('the count carries on after it', 'xx-wx', '3/3 due'),
  ('and it doesn''t use up the forgiven day', 'x-wwwwwwwx-', '2/2 due')) v(label, h, want);
select public.skip_daily_action(pg_temp.a('W xxx'), true);
select public.skip_daily_action(pg_temp.a('W xxx'), true);
select pg_temp.eq('won''t do takes it off today and keeps the streak', pg_temp.seen('W xxx'), '3/3 wont');
select public.skip_daily_action(pg_temp.a('W xxx'), false);
select pg_temp.eq('Undo puts it back', pg_temp.seen('W xxx'), '3/3 due');
select public.skip_daily_action(pg_temp.a('W xxx'), true);
select public.tick_daily_action(pg_temp.a('W xxx'), true);
select pg_temp.eq('ticking it off after all takes its place', pg_temp.seen('W xxx'), '4/4 due done');
select pg_temp.fails('one already done can''t be marked won''t do', $$select public.skip_daily_action(pg_temp.a('W xxx'), true)$$, '%already ticked%');
select public.tick_daily_action(pg_temp.a('W xxx'), false);
select public.skip_daily_action(pg_temp.a('W xxx'), true);
select pg_temp.days_pass('W xxx', 1);
select pg_temp.eq('it comes back the next day', pg_temp.seen('W xxx'), '3/3 due');
select pg_temp.fails('nothing to say on a rest day', $$select public.skip_daily_action(pg_temp.a('Tomorrow'), true)$$, '%rest day%');
select public.pause_daily_action(pg_temp.a('W xxxw'), true);
select pg_temp.fails('nor while it''s paused', $$select public.skip_daily_action(pg_temp.a('W xxxw'), true)$$, '%paused%');
select public.delete_daily_action(pg_temp.a('W ' || h)) from unnest(array['xxx', 'xxxw', 'xxxwwwwwwwwww', 'xx-w-', 'xx-wx', 'x-wwwwwwwx-']) h;

-- ---------------------------------------------------------------------------
-- Pausing
-- ---------------------------------------------------------------------------
select public.tick_daily_action(pg_temp.a('H xxx'), true);
select public.pause_daily_action(pg_temp.a('H xxx'), true);
select public.pause_daily_action(pg_temp.a('H xxx-xx'), true);
select pg_temp.eq('paused holds the streak, today''s tick too', pg_temp.seen('H xxx'), '4/4 done paused');
select pg_temp.fails('a paused one can''t be ticked', $$select public.tick_daily_action(pg_temp.a('H xxx-xx'), true)$$, '%paused%');
select public.pause_daily_action(pg_temp.a('H xxx'), false);
select pg_temp.eq('carried on the same day changes nothing', pg_temp.seen('H xxx'), '4/4 due done');
select public.pause_daily_action(pg_temp.a('H xxx'), true);
select pg_temp.days_pass(t, 30) from unnest(array['H xxx', 'H xxx-xx']) t;
select pg_temp.eq('a month later it is still held', pg_temp.seen('H xxx'), '4/4 paused');
select public.pause_daily_action(pg_temp.a(t), false) from unnest(array['H xxx', 'H xxx-xx']) t;
select pg_temp.eq('carrying on keeps it', pg_temp.seen('H xxx'), '4/4 due');
select pg_temp.eq('the day it was paused unticked isn''t missed', pg_temp.seen('H xxx-xx'), '5/5 due');
select public.tick_daily_action(pg_temp.a('H xxx'), true);
select pg_temp.eq('and it goes on counting', pg_temp.seen('H xxx'), '5/5 due done');

-- ---------------------------------------------------------------------------
-- Changing it
-- ---------------------------------------------------------------------------
select public.save_daily_action(pg_temp.a('Gym'), 'Gym', '{1,2,3,4,5,6,7}');
select pg_temp.eq('new days don''t turn past rest days into misses', pg_temp.seen('Gym'), '2/2 due');
select public.save_daily_action(pg_temp.a('H xxx-'), 'H xxx-', array[pg_temp.dow(-1), pg_temp.dow(0)]);
select pg_temp.days_pass('H xxx-', 1);
select pg_temp.eq('a forgiven miss still counts after new days', pg_temp.seen('H xxx-'), '0/3 due');
select public.save_daily_action(pg_temp.a('H xxx'), 'H xxx', array[pg_temp.dow(1)]);
select pg_temp.eq('today''s tick stands when today becomes a rest day', pg_temp.seen('H xxx'), '5/5 done');
select public.tick_daily_action(pg_temp.a('H xxx'), false);
select pg_temp.eq('and can still be taken back', pg_temp.seen('H xxx'), '4/4');
select public.save_daily_action(pg_temp.a('Stretch'), 'Stretch for 10 minutes', '{1,2,3,4,5,6,7}');
select pg_temp.eq('a new name keeps the streak', pg_temp.seen('Stretch for 10 minutes'), '1/1 due done');

-- ---------------------------------------------------------------------------
-- Off again, deleting, the limit and leaving
-- ---------------------------------------------------------------------------
select pg_temp.features('{"dailyStreaks": false}');
select pg_temp.eq('switch off: Kai sees none', (select count(*)::text from public.my_daily_actions()), '0');
select pg_temp.fails('switch off: Kai can''t tick', $$select public.tick_daily_action(pg_temp.a('Gym'), true)$$, '%turned on%');
select pg_temp.features('{"dailyStreaks": true}');
select pg_temp.eq('switch on again: nothing was lost', pg_temp.seen('Stretch for 10 minutes'), '1/1 due done');
select public.delete_daily_action(pg_temp.a('Gym'));
select pg_temp.ok('Kai deletes one', pg_temp.seen('Gym') is null, true);
do $$ begin
  for i in 1 .. 20 - (select count(*) from public.my_daily_actions()) loop perform public.save_daily_action(null, 'More ' || i, '{1}'); end loop;
end $$;
select pg_temp.eq('Kai can have 20', (select count(*)::text from public.my_daily_actions()), '20');
select pg_temp.fails('but not 21', $$select public.save_daily_action(null, 'One too many', '{1}')$$, 'You have 20%');
reset role;
select pg_temp.eq('a deleted action''s won''t do days went with it', (select count(*)::text from public.daily_action_skips), '0');
select pg_temp.eq('a deleted action''s ticks went with it', (select count(*)::text from public.daily_action_ticks t where not exists (select 1 from public.daily_actions a where a.id = t.action_id)), '0');
delete from auth.users where id = '00000000-0000-0000-0000-000000000032';
select pg_temp.eq('they go when the member is deleted', (select count(*)::text from public.daily_actions where profile_id = '00000000-0000-0000-0000-000000000032'), '0');
select pg_temp.ok('streaks never join the to-do list or its notifications', bool_or(prosrc ~ 'daily_action'), false)
from pg_proc where proname in ('member_todos', 'admin_safety_todos', 'send_todo_pushes');
