-- Tests for 20261130100000_message_push_notifications.sql: push notifications
-- for new messages and chat group posts, the Messages and Chat group switches,
-- and the to-dos member_todos gained (message access, second admin, suggested
-- and declined events, selection rounds). Run on a database with the
-- migrations and seed-members.sql loaded. Prints one line per check.
--
-- The rules under test, each both ways:
--   - every recipient gets a notification for a new message, and a parent or
--     guardian gets one for their copy of their child's message, naming the
--     child; the sender gets none;
--   - nothing between 8 pm and 7 am: it waits for 7 am; nothing older than
--     13 hours, so a stopped job never sends a backlog;
--   - nothing for a copy already read or archived, a post a coach removed, a
--     post by someone the member blocked (except a parent's copy), a group
--     the member hid, or a child's group posts while no verified parent is
--     linked;
--   - each switch stops only its own kind;
--   - several at once go in one notification; each copy is sent once;
--   - no message's words ever go in a notification;
--   - a notice HQ sends by itself says HQ notification, while a message a
--     person sent says who it's from (20261214300000).
--
-- Sample Squad (a1): head coach Casey (11), assistant coach Morgan (42, also
-- Jordan's parent), manager Emery (13). Athletes Jordan (31, 14) and Kai (32,
-- adult). Sample Team (a2): coach Casey, athlete Jordan. Jordan's parents
-- Logan (41) and Morgan (42). Admins Alex (01) and Blair (02).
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

-- Keep what would go to Expo, instead of sending it.
create table net.sent (id serial, body jsonb);
create or replace function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb,
  headers jsonb default '{}'::jsonb, timeout_milliseconds int default 1000)
returns bigint language sql as $$ insert into net.sent (body) values (body) returning id::bigint $$;
-- Each phone sent to by the last run, as "token=title|body|href", in token order.
create or replace function pg_temp.sent() returns text language sql as
$$ select coalesce(string_agg((m ->> 'to') || '=' || (m ->> 'title') || '|' || (m ->> 'body') || '|' || (m -> 'data' ->> 'href'), E'\n' order by m ->> 'to'), '')
   from net.sent s, jsonb_array_elements(s.body) m $$;
-- The phones sent to by the last run.
create or replace function pg_temp.phones() returns text language sql as
$$ select coalesce(string_agg(m ->> 'to', ',' order by m ->> 'to'), '')
   from net.sent s, jsonb_array_elements(s.body) m $$;
-- What one phone got.
create or replace function pg_temp.got(phone text) returns text language sql as
$$ select (m ->> 'title') || '|' || (m ->> 'body') from net.sent s, jsonb_array_elements(s.body) m where m ->> 'to' = phone $$;
create or replace function pg_temp.run(p_at timestamptz) returns int language plpgsql as
$$ begin truncate net.sent; return public.send_message_pushes(p_at); end $$;

-- 10 am and 9 pm today, club time.
create temp table t as select
  (date_trunc('day', now() at time zone 'Australia/Perth') + interval '10 hours') at time zone 'Australia/Perth' as morning,
  (date_trunc('day', now() at time zone 'Australia/Perth') + interval '21 hours') at time zone 'Australia/Perth' as night;
grant select on t to public;
create or replace function pg_temp.morning() returns timestamptz language sql as $$ select morning from t $$;
create or replace function pg_temp.night() returns timestamptz language sql as $$ select night from t $$;

create temp table saved (label text primary key, id uuid);
grant select, insert on saved to public;
create or replace function pg_temp.s(label text) returns uuid language sql as $$ select id from saved where saved.label = $1 $$;
create or replace function pg_temp.group_id(p_kind text, p_team text) returns uuid language sql as
$$ select id from public.chat_groups where kind = p_kind and team_id = pg_temp.id(p_team) $$;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members cannot run the message send job', has_function_privilege('authenticated', 'public.send_message_pushes(timestamptz)', 'execute'), false);
select pg_temp.ok('anon cannot run the message send job', has_function_privilege('anon', 'public.send_message_pushes(timestamptz)', 'execute'), false);
select pg_temp.ok('members cannot ask whether someone else may be told', has_function_privilege('authenticated', 'public.message_push_allowed(uuid, uuid, uuid)', 'execute'), false);
select pg_temp.ok('members read their own switches', has_function_privilege('authenticated', 'public.my_notification_settings()', 'execute'), true);
select pg_temp.ok('members change their own switches', has_function_privilege('authenticated', 'public.set_message_notifications(text, boolean)', 'execute'), true);
select pg_temp.ok('anon reads no switches', has_function_privilege('anon', 'public.my_notification_settings()', 'execute'), false);
select pg_temp.ok('anon changes no switches', has_function_privilege('anon', 'public.set_message_notifications(text, boolean)', 'execute'), false);
select pg_temp.ok('members still can''t work out someone else''s to-dos', has_function_privilege('authenticated', 'public.member_todos(uuid, timestamptz)', 'execute'), false);
select pg_temp.ok('nor call the older list', has_function_privilege('authenticated', 'public.member_todos_before_events(uuid, timestamptz)', 'execute'), false);
select pg_temp.ok('a copy made from now on waits for its notification',
  (select column_default = 'true' from information_schema.columns where table_name = 'message_recipients' and column_name = 'push_due'), true);
select pg_temp.ok('the send job is there', (select count(*) = 1 from pg_proc where proname = 'send_message_pushes'), true);

-- ---------------------------------------------------------------------------
-- The switches
-- ---------------------------------------------------------------------------
select pg_temp.as_member('32');
select pg_temp.eq('all three on until changed', (select todos || ',' || messages || ',' || chat from public.my_notification_settings()), 'true,true,true');
select pg_temp.works('Kai turns message notifications off', $$select public.set_message_notifications('messages', false)$$);
select pg_temp.eq('only messages are off', (select todos || ',' || messages || ',' || chat from public.my_notification_settings()), 'true,false,true');
select pg_temp.works('and chat group notifications', $$select public.set_message_notifications('chat', false)$$);
select pg_temp.works('then messages back on', $$select public.set_message_notifications('messages', true)$$);
select pg_temp.eq('chat stays off', (select todos || ',' || messages || ',' || chat from public.my_notification_settings()), 'true,true,false');
select pg_temp.works('and chat back on', $$select public.set_message_notifications('chat', true)$$);
select pg_temp.fails('an unknown kind is refused', $$select public.set_message_notifications('todos', false)$$, '%messages or chat%');
select pg_temp.fails('a missing choice is refused', $$select public.set_message_notifications('chat', null)$$, '%on or off%');
select pg_temp.as_member('');
select pg_temp.fails('signed out can''t change a switch', $$select public.set_message_notifications('chat', false)$$, '%Sign in%');
select pg_temp.ok('signed out reads no switches', exists (select 1 from public.my_notification_settings()), false);

-- ---------------------------------------------------------------------------
-- Phones. The sample data's own messages go first, before anyone has a phone.
-- ---------------------------------------------------------------------------
select pg_temp.ok('the sample messages go to nobody (no phones yet)', pg_temp.run(pg_temp.morning()) = 0, true);
select pg_temp.ok('and are done with', exists (select 1 from public.message_recipients where push_due), false);

select pg_temp.as_member(n), public.register_push_device('ExponentPushToken[' || n || ']', 'ios', 'THUNDER')
from unnest(array['01', '11', '13', '31', '32', '41', '42']) n;
select pg_temp.as_member('');
update public.club_settings set features = coalesce(features, '{}') || '{"chatGroups": true}' where id;

-- ---------------------------------------------------------------------------
-- A message to the club
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
insert into saved values ('club', public.send_group_message('Training moves to the north oval tonight', 'club'));
select pg_temp.as_member('');
select pg_temp.ok('at 9 pm nothing is sent', pg_temp.run(pg_temp.night()) = 0 and pg_temp.phones() = '', true);
select pg_temp.ok('the copies still wait', exists (select 1 from public.message_recipients where message_id = pg_temp.s('club') and push_due), true);
select pg_temp.ok('at 10 am everyone with a phone is told', pg_temp.run(pg_temp.morning()) > 0, true);
select pg_temp.eq('everyone but Alex, who sent it',
  pg_temp.phones(), 'ExponentPushToken[11],ExponentPushToken[13],ExponentPushToken[31],ExponentPushToken[32],ExponentPushToken[41],ExponentPushToken[42]');
select pg_temp.eq('who it''s from, and none of its words', pg_temp.got('ExponentPushToken[32]'), 'Message from Alex Admin|Open it in Messages');
select pg_temp.ok('no notification has the message''s words', position('north oval' in pg_temp.sent()) = 0, true);
select pg_temp.ok('it opens the message, in the club it came from',
  (select bool_and(m -> 'data' ->> 'href' = '/messages/' || pg_temp.s('club') and m -> 'data' ->> 'club' = 'THUNDER' and m ->> 'channelId' = 'messages')
   from net.sent s, jsonb_array_elements(s.body) m), true);
select pg_temp.ok('a second run sends nothing more', pg_temp.run(pg_temp.morning()) = 0 and pg_temp.phones() = '', true);

-- ---------------------------------------------------------------------------
-- A message to a squad with a member under 18: parents are told about their copy
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
insert into saved values ('squad', public.send_group_message('Bring water bottles', 'group', null, pg_temp.id('a1')));
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.eq('Jordan, under 18, is told about their own message', pg_temp.got('ExponentPushToken[31]'), 'Message from Casey Coach|Open it in Messages');
select pg_temp.eq('Logan is told about the copy, naming Jordan', pg_temp.got('ExponentPushToken[41]'), 'Message from Casey Coach|Your copy of a message to Jordan Junior');
select pg_temp.ok('Casey, who sent it, isn''t told', pg_temp.got('ExponentPushToken[11]') is null, true);
select pg_temp.ok('Alex, outside the squad, isn''t told', pg_temp.got('ExponentPushToken[01]') is null, true);

-- A notice HQ sends by itself (20261214300000_hq_notification_pushes.sql):
-- an HQ notification, never "Message from" as if a person broadcast it
-- (Matt, 13 December 2026). Sent the way the guardian triggers send them.
with m as (
  insert into public.messages (sender_id, sender_name, body, audience, audience_label)
  values (null, 'Club safeguarding', 'Logan Parent is now linked to Jordan Junior as a parent or guardian.',
    'notice', 'Parents and guardians of Jordan Junior')
  returning id
), r as (
  insert into public.message_recipients (message_id, profile_id)
  select m.id, pg_temp.id(n) from m, unnest(array['01', '41']) n
  returning message_id
)
insert into saved select distinct 'notice', message_id from r;
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.eq('an admin''s notice says HQ notification, not who broadcast it',
  pg_temp.got('ExponentPushToken[01]'), 'HQ notification|From Club safeguarding. Open it in Messages');
select pg_temp.eq('so does the parent''s', pg_temp.got('ExponentPushToken[41]'), 'HQ notification|From Club safeguarding. Open it in Messages');
select pg_temp.ok('it opens the notice', (select bool_and(m -> 'data' ->> 'href' = '/messages/' || pg_temp.s('notice'))
   from net.sent s, jsonb_array_elements(s.body) m), true);
select pg_temp.ok('none of its words', position('now linked' in pg_temp.sent()) = 0, true);
select pg_temp.ok('nobody else is told', pg_temp.phones() = 'ExponentPushToken[01],ExponentPushToken[41]', true);

-- A copy read or archived before the job runs.
select pg_temp.as_member('11');
insert into saved values ('read first', public.send_group_message('Kit check Thursday', 'group', null, pg_temp.id('a1')));
select pg_temp.as_member('32');
select public.mark_message_read(pg_temp.s('read first'));
select pg_temp.as_member('13');
select public.archive_message(pg_temp.s('read first'));
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.ok('Kai read it already: not told', pg_temp.got('ExponentPushToken[32]') is null, true);
select pg_temp.ok('Emery archived it: not told', pg_temp.got('ExponentPushToken[13]') is null, true);
select pg_temp.ok('Jordan hasn''t opened it: told', pg_temp.got('ExponentPushToken[31]') is not null, true);

-- The Messages switch.
select pg_temp.as_member('32');
select public.set_message_notifications('messages', false);
select pg_temp.as_member('11');
insert into saved values ('switch', public.send_group_message('Pool session Friday', 'group', null, pg_temp.id('a1')));
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.ok('with Messages off, Kai isn''t told', pg_temp.got('ExponentPushToken[32]') is null, true);
select pg_temp.ok('and it isn''t saved up for later', exists (select 1 from public.message_recipients where message_id = pg_temp.s('switch') and push_due), false);
select pg_temp.ok('Jordan still is', pg_temp.got('ExponentPushToken[31]') is not null, true);
select pg_temp.as_member('32');
select public.set_message_notifications('messages', true);

-- Several at once go in one notification.
select pg_temp.as_member('11');
select public.send_group_message('One', 'group', null, pg_temp.id('a1'));
select public.send_group_message('Two', 'group', null, pg_temp.id('a1'));
select pg_temp.as_member('01');
select public.send_group_message('Three', 'club');
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.eq('Kai gets one notification for three messages', pg_temp.got('ExponentPushToken[32]'), '3 new messages|From Casey Coach and Alex Admin');
select pg_temp.ok('which opens Messages', (select m -> 'data' ->> 'href' = '/messages' from net.sent s, jsonb_array_elements(s.body) m where m ->> 'to' = 'ExponentPushToken[32]'), true);
select pg_temp.ok('one notification per phone', (select count(*) = count(distinct m ->> 'to') from net.sent s, jsonb_array_elements(s.body) m), true);

-- Too old to be news.
select pg_temp.as_member('01');
insert into saved values ('old', public.send_group_message('Old news', 'club'));
select pg_temp.as_member('');
update public.message_recipients set created_at = pg_temp.morning() - interval '14 hours' where message_id = pg_temp.s('old');
select pg_temp.ok('a message waiting more than 13 hours is never sent', pg_temp.run(pg_temp.morning()) = 0 and pg_temp.phones() = '', true);
select pg_temp.ok('and stops waiting', exists (select 1 from public.message_recipients where message_id = pg_temp.s('old') and push_due), false);

-- A member with no phone.
select pg_temp.as_member('01');
insert into saved values ('no phone', public.send_group_message('Committee papers are out', 'role', 'committee'));
select pg_temp.as_member('');
select pg_temp.ok('the committee has no phones: nothing sent', pg_temp.run(pg_temp.morning()) = 0, true);
select pg_temp.ok('their copies are done with', exists (select 1 from public.message_recipients where message_id = pg_temp.s('no phone') and push_due), false);

-- ---------------------------------------------------------------------------
-- Chat group posts
-- ---------------------------------------------------------------------------
insert into public.team_captains (team_id, profile_id, captain_role) values (pg_temp.id('a2'), pg_temp.id('31'), 'captain');
select pg_temp.as_member('11');
select count(*) >= 0 from public.my_chat_groups();
insert into saved values ('staff post', public.post_to_chat_group(pg_temp.group_id('team_staff', 'a1'), 'Bibs are in the shed'));
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.eq('Emery is told, by the group''s name', pg_temp.got('ExponentPushToken[13]'), 'Sample Squad coaches and managers|New post from Casey Coach');
select pg_temp.ok('Morgan too', pg_temp.got('ExponentPushToken[42]') is not null, true);
select pg_temp.ok('nobody outside the group', pg_temp.got('ExponentPushToken[32]') is null and pg_temp.got('ExponentPushToken[01]') is null, true);
select pg_temp.ok('it opens the group', (select m -> 'data' ->> 'href' = '/messages/group/' || pg_temp.group_id('team_staff', 'a1')
  from net.sent s, jsonb_array_elements(s.body) m where m ->> 'to' = 'ExponentPushToken[13]'), true);
select pg_temp.ok('no post''s words go in a notification', position('Bibs' in pg_temp.sent()) = 0, true);

-- A post to Jordan's team group: Jordan is told, and both parents about their copy.
select pg_temp.as_member('11');
insert into saved values ('captains', public.post_to_chat_group(pg_temp.group_id('team_captains', 'a2'), 'Warm-up at 5:30'));
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.eq('Jordan is told about the post', pg_temp.got('ExponentPushToken[31]'), 'Sample Team coaches and captains|New post from Casey Coach');
select pg_temp.eq('Logan about his copy, naming Jordan', pg_temp.got('ExponentPushToken[41]'), 'Message from Casey Coach|Your copy of a message to Jordan Junior');
select pg_temp.eq('Morgan about hers too', pg_temp.got('ExponentPushToken[42]'), 'Message from Casey Coach|Your copy of a message to Jordan Junior');

-- The Chat groups switch stops posts only.
select pg_temp.as_member('13');
select public.set_message_notifications('chat', false);
select pg_temp.as_member('11');
select public.post_to_chat_group(pg_temp.group_id('team_staff', 'a1'), 'Cones too');
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.ok('with Chat groups off, Emery isn''t told about a post', pg_temp.got('ExponentPushToken[13]') is null, true);
select pg_temp.ok('Morgan, with it on, is', pg_temp.got('ExponentPushToken[42]') is not null, true);
select pg_temp.as_member('11');
select public.send_group_message('Message not post', 'group', null, pg_temp.id('a1'));
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.ok('but still is about a message', pg_temp.got('ExponentPushToken[13]') is not null, true);
select pg_temp.as_member('13');
select public.set_message_notifications('chat', true);

-- A post a coach removed before the job ran.
select pg_temp.as_member('11');
insert into saved values ('removed', public.post_to_chat_group(pg_temp.group_id('team_captains', 'a2'), 'Wrong time, ignore'));
select public.remove_chat_post(pg_temp.s('removed'));
select pg_temp.as_member('');
select pg_temp.ok('a removed post is sent to nobody', pg_temp.run(pg_temp.morning()) = 0 and pg_temp.phones() = '', true);

-- A group the member hid.
select pg_temp.as_member('42');
select public.set_chat_group_hidden(pg_temp.group_id('team_staff', 'a1'), true);
select pg_temp.as_member('11');
select public.post_to_chat_group(pg_temp.group_id('team_staff', 'a1'), 'Hidden from Morgan');
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.ok('Morgan hid the group: not told', pg_temp.got('ExponentPushToken[42]') is null, true);
select pg_temp.ok('Emery is', pg_temp.got('ExponentPushToken[13]') is not null, true);
select pg_temp.as_member('42');
select public.set_chat_group_hidden(pg_temp.group_id('team_staff', 'a1'), false);

-- Someone the member blocked.
select pg_temp.as_member('13');
select public.block_chat_member(pg_temp.s('staff post'));
select pg_temp.as_member('11');
select public.post_to_chat_group(pg_temp.group_id('team_staff', 'a1'), 'After the block');
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.ok('Emery blocked Casey: not told about Casey''s post', pg_temp.got('ExponentPushToken[13]') is null, true);
select pg_temp.ok('Morgan is', pg_temp.got('ExponentPushToken[42]') is not null, true);

-- Jordan blocks Casey: Jordan isn't told, the parents' copies still are.
select pg_temp.as_member('31');
select public.block_chat_member(pg_temp.s('captains'));
select pg_temp.as_member('11');
select public.post_to_chat_group(pg_temp.group_id('team_captains', 'a2'), 'Kick-off moved');
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.ok('Jordan blocked Casey: not told', pg_temp.got('ExponentPushToken[31]') is null, true);
select pg_temp.ok('a block never hides a parent''s copy: Logan is told', pg_temp.got('ExponentPushToken[41]') is not null, true);
select pg_temp.as_member('31');
select public.unblock_chat_member(b.id) from public.chat_blocks b where b.blocker_id = pg_temp.id('31');

-- A child with no verified parent: their group posts are hidden, so no notification.
select pg_temp.as_member('');
update public.profiles set verified_at = null where id in (pg_temp.id('41'), pg_temp.id('42'));
select pg_temp.as_member('11');
select public.post_to_chat_group(pg_temp.group_id('team_captains', 'a2'), 'While unguarded');
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.ok('with no verified parent, Jordan isn''t told about a group post', pg_temp.got('ExponentPushToken[31]') is null, true);
update public.profiles set verified_at = now() where id in (pg_temp.id('41'), pg_temp.id('42'));

-- A member whose account isn't approved any more.
update public.profiles set status = 'pending' where id = pg_temp.id('32');
select pg_temp.as_member('01');
select public.send_group_message('After Kai left', 'club');
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.ok('a member who isn''t approved isn''t told', pg_temp.got('ExponentPushToken[32]') is null, true);
update public.profiles set status = 'approved' where id = pg_temp.id('32');

-- ---------------------------------------------------------------------------
-- To-dos member_todos now mirrors
-- ---------------------------------------------------------------------------
create or replace function pg_temp.has(n text, key_prefix text) returns boolean language sql as
$$ select exists (select 1 from public.member_todos(pg_temp.id(n)) m where m.todo_key like key_prefix || '%') $$;
create or replace function pg_temp.title(n text, key_prefix text) returns text language sql as
$$ select m.title from public.member_todos(pg_temp.id(n)) m where m.todo_key like key_prefix || '%' limit 1 $$;

-- Add a second admin.
select pg_temp.ok('with two admins, nobody is asked to add one', pg_temp.has('01', 'second-admin') or pg_temp.has('02', 'second-admin'), false);
update public.profiles set stood_down_at = now() where id = pg_temp.id('02');
select pg_temp.ok('with Blair stood down, Alex is asked to add a second admin', pg_temp.has('01', 'second-admin'), true);
select pg_temp.ok('a coach isn''t', pg_temp.has('11', 'second-admin'), false);
update public.profiles set stood_down_at = null where id = pg_temp.id('02');

-- Message access requests.
insert into public.concerns (body) values ('A concern for the tests') returning id \gset concern_
insert into public.message_access_requests (concern_id, requested_by, requested_by_name, requested_post,
  subject_id, subject_name, subject_link, from_date, to_date, reason)
values (:'concern_id', pg_temp.id('21'), 'Gale', 'child_safety_officer', pg_temp.id('32'), 'Kai', 'other',
  current_date - 7, current_date, 'Needed for the concern review');
select pg_temp.ok('an admin is asked to answer a request to read messages', pg_temp.has('01', 'message-access-decide:'), true);
select pg_temp.eq('with the app''s words', pg_temp.title('01', 'message-access-decide:'), 'Answer 1 request to read messages');
select pg_temp.ok('the member whose messages it asks for isn''t', pg_temp.has('32', 'message-access-decide:'), false);
select pg_temp.ok('nor a coach', pg_temp.has('11', 'message-access-decide:'), false);
select pg_temp.ok('nor the officer who asked', pg_temp.has('21', 'message-access-decide:'), false);

-- Suggested and declined events.
insert into public.calendars (name, in_hq) values ('Club calendar', true) returning id \gset cal_
insert into public.hq_calendar_events (calendar_id, title, starts_at, ends_at, status, created_by, created_by_name)
values (:'cal_id', 'Team dinner', now() + interval '3 days', now() + interval '3 days 2 hours', 'suggested', pg_temp.id('11'), 'Casey');
select pg_temp.ok('an admin is asked to answer a suggested event', pg_temp.has('01', 'event-suggestions:'), true);
select pg_temp.eq('with the app''s words', pg_temp.title('01', 'event-suggestions:'), 'Answer 1 suggested event');
select pg_temp.ok('the coach who suggested it isn''t', pg_temp.has('11', 'event-suggestions:'), false);
select pg_temp.ok('nor an athlete', pg_temp.has('32', 'event-suggestions:'), false);
update public.club_settings set features = features || '{"calendar": false}' where id;
select pg_temp.ok('with Calendar off, the admin isn''t asked', pg_temp.has('01', 'event-suggestions:'), false);
update public.club_settings set features = features - 'calendar' where id;
insert into public.hq_calendar_events (calendar_id, title, starts_at, ends_at, status, created_by, created_by_name, decline_reason)
values (:'cal_id', 'Beach session', now() + interval '4 days', now() + interval '4 days 2 hours', 'declined', pg_temp.id('11'), 'Casey', 'Clashes with the gala');
select pg_temp.eq('the coach reads why one wasn''t added', pg_temp.title('11', 'event-declined:'), '“Beach session” wasn’t added to the calendar');
select pg_temp.ok('nobody else does', pg_temp.has('13', 'event-declined:') or pg_temp.has('01', 'event-declined:'), false);

-- Selection round dates.
update public.club_settings set features = features || '{"selectionAssessments": true}' where id;
select pg_temp.as_member('01');
select pg_temp.works('an admin saves criteria', $$select public.admin_save_assessment_criteria(
  '{"groups": [{"key": "skills", "name": "Skills", "scale": ["Below", "Meets", "Exceeds"],
    "items": [{"key": "passing", "name": "Passing"}]}]}')$$);
select pg_temp.works('an admin opens a round', $$select public.admin_open_selection_round('00000000-0000-0000-0000-0000000000a1', 'Sample selections',
  public.club_today() - 20, public.club_today() + 40)$$);
select pg_temp.as_member('');
insert into public.selection_round_milestones (round_id, title, due_on)
select id, 'Trials', public.club_today() + 3 from public.selection_rounds where name = 'Sample selections';
select pg_temp.ok('the panel''s coach is told a date is close', pg_temp.has('11', 'selection-date:'), true);
select pg_temp.eq('with the app''s words', pg_temp.title('11', 'selection-date:'), 'Trials: Sample selections');
select pg_temp.ok('an admin is too, to mark it done', pg_temp.has('01', 'selection-date:'), true);
select pg_temp.ok('an athlete in the round isn''t', pg_temp.has('32', 'selection-date:') or pg_temp.has('31', 'selection-date:'), false);
select pg_temp.ok('nor a parent', pg_temp.has('41', 'selection-date:'), false);

-- A to-do the member has gets pushed with the others.
select pg_temp.ok('the new to-dos go out like the rest', (select count(*) > 0 from public.member_todos(pg_temp.id('01')) m where m.href = '/admin/event-suggestions'), true);
