-- Tests for 20261201300000_chat_group_mute_and_inbox.sql: chat groups in the
-- Inbox. A member mutes a group's notifications for themselves, pins up to
-- five groups to the top of their Inbox, and marks a
-- message or a group read or unread from the Inbox. Run on a database with
-- the migrations and seed-members.sql loaded. Prints one line per check.
--
-- The rules under test, each both ways:
--   - a muted group's posts send that member no notification, but still
--     arrive unread; others in the group are still told; a message (not a
--     post) still is; a parent's copy of their child's post still is;
--   - pins are the member's own, at most five, first pinned first;
--   - read and unread from the Inbox change only the member's own list, never
--     the sender's receipt or anyone else's copy; an archived copy stays
--     archived; a post a coach hid is never the one marked unread;
--   - every function needs a signed-in member, and the mute table is reached
--     only through them.
--
-- Sample Squad (a1): head coach Casey (11), assistant coach Morgan (42, also
-- Jordan's parent), manager Emery (13). Athletes Jordan (31, 14) and Kai (32,
-- adult). Sample Team (a2): coach Casey, athlete Jordan (captain here).
-- Jordan's parents Logan (41) and Morgan (42). Admins Alex (01) and Blair (02).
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
select pg_temp.ok('members can list their muted groups', has_function_privilege('authenticated', 'public.my_muted_chat_groups()', 'execute'), true);
select pg_temp.ok('members can mute a group', has_function_privilege('authenticated', 'public.set_chat_group_muted(uuid, boolean)', 'execute'), true);
select pg_temp.ok('members can mark a message read or unread', has_function_privilege('authenticated', 'public.set_message_inbox_read(uuid, boolean)', 'execute'), true);
select pg_temp.ok('members can mark a group read or unread', has_function_privilege('authenticated', 'public.set_chat_group_inbox_read(uuid, boolean)', 'execute'), true);
select pg_temp.ok('members can mark their inbox read', has_function_privilege('authenticated', 'public.mark_inbox_read()', 'execute'), true);
select pg_temp.ok('anon lists no muted groups', has_function_privilege('anon', 'public.my_muted_chat_groups()', 'execute'), false);
select pg_temp.ok('anon mutes nothing', has_function_privilege('anon', 'public.set_chat_group_muted(uuid, boolean)', 'execute'), false);
select pg_temp.ok('anon marks no message', has_function_privilege('anon', 'public.set_message_inbox_read(uuid, boolean)', 'execute'), false);
select pg_temp.ok('anon marks no group', has_function_privilege('anon', 'public.set_chat_group_inbox_read(uuid, boolean)', 'execute'), false);
select pg_temp.ok('anon marks no inbox', has_function_privilege('anon', 'public.mark_inbox_read()', 'execute'), false);
select pg_temp.ok('members can list their pinned groups', has_function_privilege('authenticated', 'public.my_pinned_chat_groups()', 'execute'), true);
select pg_temp.ok('members can pin a group', has_function_privilege('authenticated', 'public.set_chat_group_pinned(uuid, boolean)', 'execute'), true);
select pg_temp.ok('anon lists no pins', has_function_privilege('anon', 'public.my_pinned_chat_groups()', 'execute'), false);
select pg_temp.ok('anon pins nothing', has_function_privilege('anon', 'public.set_chat_group_pinned(uuid, boolean)', 'execute'), false);
select pg_temp.ok('the app can''t read the pin table', has_table_privilege('authenticated', 'public.chat_group_pinned', 'select'), false);
select pg_temp.ok('or write to it', has_table_privilege('authenticated', 'public.chat_group_pinned', 'insert'), false);
select pg_temp.ok('the app can''t read the mute table', has_table_privilege('authenticated', 'public.chat_group_muted', 'select'), false);
select pg_temp.ok('or write to it', has_table_privilege('authenticated', 'public.chat_group_muted', 'insert'), false);
select pg_temp.ok('still nobody may ask whether someone else may be told', has_function_privilege('authenticated', 'public.message_push_allowed(uuid, uuid, uuid)', 'execute'), false);

-- ---------------------------------------------------------------------------
-- Setting up: phones, chat groups on, and the sample data's own messages sent
-- ---------------------------------------------------------------------------
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.as_member(n), public.register_push_device('ExponentPushToken[' || n || ']', 'ios', 'THUNDER')
from unnest(array['01', '11', '13', '31', '32', '41', '42']) n;
select pg_temp.as_member('');

select pg_temp.as_member('13');
select pg_temp.fails('with chat groups off, a mute is refused', $$select public.set_chat_group_muted(gen_random_uuid(), true)$$, '%turned off%');
select pg_temp.as_member('');
update public.club_settings set features = coalesce(features, '{}') || '{"chatGroups": true}' where id;
insert into public.team_captains (team_id, profile_id, captain_role) values (pg_temp.id('a2'), pg_temp.id('31'), 'captain');
select pg_temp.as_member('11');
select count(*) >= 0 from public.my_chat_groups();
select pg_temp.as_member('');

-- ---------------------------------------------------------------------------
-- Mute
-- ---------------------------------------------------------------------------
select pg_temp.as_member('');
select pg_temp.fails('signed out can''t mute', $$select public.set_chat_group_muted(pg_temp.group_id('team_staff', 'a1'), true)$$, '%Sign in%');
select pg_temp.as_member('13');
select pg_temp.fails('a group that isn''t there is refused', $$select public.set_chat_group_muted(gen_random_uuid(), true)$$, '%doesn''t exist%');
select pg_temp.fails('a missing choice is refused', $$select public.set_chat_group_muted(pg_temp.group_id('team_staff', 'a1'), null)$$, '%muted or not%');
select pg_temp.ok('nothing muted to start with', exists (select 1 from public.my_muted_chat_groups()), false);
select pg_temp.works('Emery mutes the squad staff group', $$select public.set_chat_group_muted(pg_temp.group_id('team_staff', 'a1'), true)$$);
select pg_temp.works('muting twice is fine', $$select public.set_chat_group_muted(pg_temp.group_id('team_staff', 'a1'), true)$$);
select pg_temp.eq('Emery sees it muted', (select string_agg(group_id::text, ',') from public.my_muted_chat_groups()), pg_temp.group_id('team_staff', 'a1')::text);
select pg_temp.as_member('42');
select pg_temp.ok('Morgan, in the same group, sees nothing muted', exists (select 1 from public.my_muted_chat_groups()), false);

select pg_temp.as_member('11');
insert into saved values ('muted post', public.post_to_chat_group(pg_temp.group_id('team_staff', 'a1'), 'Bibs are in the shed'));
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.ok('Emery muted the group: not told', pg_temp.got('ExponentPushToken[13]') is null, true);
select pg_temp.ok('Morgan, who didn''t, is', pg_temp.got('ExponentPushToken[42]') is not null, true);
select pg_temp.as_member('13');
select pg_temp.ok('the post still reaches Emery, unread', (select unread_count > 0 from public.my_chat_groups() where id = pg_temp.group_id('team_staff', 'a1')), true);
select pg_temp.ok('and the group isn''t archived', (select hidden from public.my_chat_groups() where id = pg_temp.group_id('team_staff', 'a1')), false);
select pg_temp.as_member('');

-- A muted group stops only its own posts: a message to the squad still comes.
select pg_temp.as_member('11');
select public.send_group_message('Squad message', 'group', null, pg_temp.id('a1'));
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.ok('Emery is still told about a message to the squad', pg_temp.got('ExponentPushToken[13]') is not null, true);

-- Muting their own copy of a group never stops a parent's copy of their child's post.
select pg_temp.as_member('41');
select pg_temp.works('Logan mutes his child''s team group, though he isn''t in it', $$select public.set_chat_group_muted(pg_temp.group_id('team_captains', 'a2'), true)$$);
select pg_temp.as_member('31');
select pg_temp.works('Jordan mutes the team group', $$select public.set_chat_group_muted(pg_temp.group_id('team_captains', 'a2'), true)$$);
select pg_temp.as_member('11');
select public.post_to_chat_group(pg_temp.group_id('team_captains', 'a2'), 'Kick-off moved');
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.ok('Jordan muted it: not told', pg_temp.got('ExponentPushToken[31]') is null, true);
select pg_temp.ok('a parent''s copy is still told: Logan', pg_temp.got('ExponentPushToken[41]') is not null, true);
select pg_temp.ok('and Morgan', pg_temp.got('ExponentPushToken[42]') is not null, true);
select pg_temp.as_member('31');
select pg_temp.ok('Jordan still has the post to read', (select unread_count > 0 from public.my_chat_groups() where id = pg_temp.group_id('team_captains', 'a2')), true);

-- Unmuting.
select pg_temp.as_member('13');
select pg_temp.works('Emery unmutes', $$select public.set_chat_group_muted(pg_temp.group_id('team_staff', 'a1'), false)$$);
select pg_temp.ok('nothing muted now', exists (select 1 from public.my_muted_chat_groups()), false);
select pg_temp.as_member('11');
select public.post_to_chat_group(pg_temp.group_id('team_staff', 'a1'), 'After unmuting');
select pg_temp.as_member('');
select pg_temp.run(pg_temp.morning()) is not null;
select pg_temp.ok('Emery is told again', pg_temp.got('ExponentPushToken[13]') is not null, true);

-- Muting changes nobody else's rows and no stored post.
select pg_temp.eq('only the muters have rows', (select string_agg(right(profile_id::text, 2), ',' order by profile_id) from public.chat_group_muted), '31,41');

-- ---------------------------------------------------------------------------
-- Pin
-- ---------------------------------------------------------------------------
select pg_temp.as_member('');
select pg_temp.fails('signed out can''t pin', $$select public.set_chat_group_pinned(pg_temp.group_id('team_staff', 'a1'), true)$$, '%Sign in%');
select pg_temp.as_member('11');
select pg_temp.fails('a group that isn''t there is refused', $$select public.set_chat_group_pinned(gen_random_uuid(), true)$$, '%doesn''t exist%');
select pg_temp.fails('a missing choice is refused', $$select public.set_chat_group_pinned(pg_temp.group_id('team_staff', 'a1'), null)$$, '%pinned or not%');
select pg_temp.ok('nothing pinned to start with', exists (select 1 from public.my_pinned_chat_groups()), false);
select pg_temp.works('Casey pins the squad staff group', $$select public.set_chat_group_pinned(pg_temp.group_id('team_staff', 'a1'), true)$$);
select pg_temp.works('pinning twice is fine', $$select public.set_chat_group_pinned(pg_temp.group_id('team_staff', 'a1'), true)$$);
select pg_temp.as_member('');
update public.chat_group_pinned set pinned_at = now() - interval '1 hour';
select pg_temp.as_member('11');
select pg_temp.works('and two more', $$select public.set_chat_group_pinned(pg_temp.group_id('team_captains', 'a2'), true)$$);
select pg_temp.works('a third', $$select public.set_chat_group_pinned(pg_temp.group_id('team_staff', 'a2'), true)$$);
select pg_temp.eq('first pinned first', (select group_id::text from public.my_pinned_chat_groups() limit 1), pg_temp.group_id('team_staff', 'a1')::text);
-- Up to five (Matt, 10 December 2026); it was three.
select pg_temp.works('a fourth', $$select public.set_chat_group_pinned((select id from public.chat_groups where kind = 'managers'), true)$$);
select pg_temp.works('a fifth', $$select public.set_chat_group_pinned((select g.id from public.chat_groups g where g.id not in (select group_id from public.my_pinned_chat_groups()) order by g.id limit 1), true)$$);
select pg_temp.eq('five pinned', (select count(*)::text from public.my_pinned_chat_groups()), '5');
select pg_temp.fails('a sixth is refused', $$select public.set_chat_group_pinned((select g.id from public.chat_groups g where g.id not in (select group_id from public.my_pinned_chat_groups()) order by g.id limit 1), true)$$, '%up to 5%');
select pg_temp.eq('still five', (select count(*)::text from public.my_pinned_chat_groups()), '5');
select pg_temp.works('pinning one already pinned is still fine at five', $$select public.set_chat_group_pinned(pg_temp.group_id('team_staff', 'a1'), true)$$);
select pg_temp.as_member('13');
select pg_temp.ok('Emery, in the same group, sees nothing pinned', exists (select 1 from public.my_pinned_chat_groups()), false);
select pg_temp.as_member('11');
select pg_temp.works('Casey unpins one', $$select public.set_chat_group_pinned(pg_temp.group_id('team_captains', 'a2'), false)$$);
select pg_temp.eq('four left', (select count(*)::text from public.my_pinned_chat_groups()), '4');
select pg_temp.as_member('');
select pg_temp.eq('pins are Casey''s alone', (select string_agg(distinct right(profile_id::text, 2), ',') from public.chat_group_pinned), '11');

-- ---------------------------------------------------------------------------
-- Read and unread from the Inbox, with nobody's receipt changing
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
insert into saved values ('inbox', public.send_group_message('Kit check Thursday', 'group', null, pg_temp.id('a1')));
select pg_temp.as_member('');
select pg_temp.as_member('32');
select pg_temp.fails('a missing choice is refused', $$select public.set_message_inbox_read(pg_temp.s('inbox'), null)$$, '%read or unread%');
select pg_temp.works('Kai marks it read from the Inbox', $$select public.set_message_inbox_read(pg_temp.s('inbox'), true)$$);
select pg_temp.as_member('');
select pg_temp.ok('it shows read for Kai', (select not unread from public.message_recipients where message_id = pg_temp.s('inbox') and profile_id = pg_temp.id('32')), true);
select pg_temp.ok('but Casey isn''t told Kai read it', (select read_at is null from public.message_recipients where message_id = pg_temp.s('inbox') and profile_id = pg_temp.id('32')), true);
select pg_temp.ok('nobody else''s copy changes', (select bool_and(unread) from public.message_recipients where message_id = pg_temp.s('inbox') and profile_id <> pg_temp.id('32')), true);
select pg_temp.as_member('32');
select pg_temp.works('and unread again', $$select public.set_message_inbox_read(pg_temp.s('inbox'), false)$$);
select pg_temp.as_member('');
select pg_temp.ok('it shows unread for Kai', (select unread from public.message_recipients where message_id = pg_temp.s('inbox') and profile_id = pg_temp.id('32')), true);
select pg_temp.as_member('13');
select public.archive_message(pg_temp.s('inbox'));
select public.set_message_inbox_read(pg_temp.s('inbox'), false);
select pg_temp.as_member('');
select pg_temp.ok('marking an archived copy unread leaves it archived', (select archived_at is not null from public.message_recipients where message_id = pg_temp.s('inbox') and profile_id = pg_temp.id('13')), true);
select pg_temp.as_member('01');
select public.set_message_inbox_read(pg_temp.s('inbox'), true);
select pg_temp.as_member('');
select pg_temp.ok('someone with no copy changes nothing', (select count(*) = 0 from public.message_recipients where message_id = pg_temp.s('inbox') and inbox_state = 'read'), true);
select pg_temp.as_member('');
select pg_temp.fails('signed out marks nothing', $$select public.set_message_inbox_read(pg_temp.s('inbox'), true)$$, '%Sign in%');

-- A group.
select pg_temp.as_member('11');
insert into saved values ('group a', public.post_to_chat_group(pg_temp.group_id('team_staff', 'a1'), 'First'));
insert into saved values ('group b', public.post_to_chat_group(pg_temp.group_id('team_staff', 'a1'), 'Second'));
select pg_temp.as_member('');
update public.messages set created_at = created_at + interval '1 minute' where id = pg_temp.s('group b');
select pg_temp.as_member('13');
select pg_temp.ok('Emery has unread posts', (select unread_count > 0 from public.my_chat_groups() where id = pg_temp.group_id('team_staff', 'a1')), true);
select pg_temp.works('Emery marks the group read', $$select public.set_chat_group_inbox_read(pg_temp.group_id('team_staff', 'a1'), true)$$);
select pg_temp.eq('nothing unread in it', (select unread_count::text from public.my_chat_groups() where id = pg_temp.group_id('team_staff', 'a1')), '0');
select pg_temp.as_member('');
select pg_temp.ok('Casey isn''t told Emery read them', (select bool_and(read_at is null) from public.message_recipients where message_id in (pg_temp.s('group a'), pg_temp.s('group b')) and profile_id = pg_temp.id('13')), true);
select pg_temp.ok('Morgan''s posts stay unread', (select bool_and(unread) from public.message_recipients where message_id in (pg_temp.s('group a'), pg_temp.s('group b')) and profile_id = pg_temp.id('42')), true);
select pg_temp.as_member('13');
select pg_temp.works('then marks it unread', $$select public.set_chat_group_inbox_read(pg_temp.group_id('team_staff', 'a1'), false)$$);
select pg_temp.eq('one post unread again', (select unread_count::text from public.my_chat_groups() where id = pg_temp.group_id('team_staff', 'a1')), '1');
select pg_temp.as_member('');
select pg_temp.ok('the newest one', (select unread from public.message_recipients where message_id = pg_temp.s('group b') and profile_id = pg_temp.id('13')), true);
select pg_temp.as_member('13');
select pg_temp.fails('a missing choice is refused', $$select public.set_chat_group_inbox_read(pg_temp.group_id('team_staff', 'a1'), null)$$, '%read or unread%');

-- A post a coach hid isn't the one marked unread.
select pg_temp.as_member('11');
insert into saved values ('group c', public.post_to_chat_group(pg_temp.group_id('team_staff', 'a1'), 'Wrong, hiding this'));
select public.remove_chat_post(pg_temp.s('group c'));
select pg_temp.as_member('');
update public.messages set created_at = created_at + interval '2 minutes' where id = pg_temp.s('group c');
select pg_temp.as_member('13');
select public.set_chat_group_inbox_read(pg_temp.group_id('team_staff', 'a1'), true);
select public.set_chat_group_inbox_read(pg_temp.group_id('team_staff', 'a1'), false);
select pg_temp.as_member('');
select pg_temp.ok('a hidden post is never the one marked unread', (select unread from public.message_recipients where message_id = pg_temp.s('group c') and profile_id = pg_temp.id('13')), false);
select pg_temp.ok('the newest one Emery can see is', (select unread from public.message_recipients where message_id = pg_temp.s('group b') and profile_id = pg_temp.id('13')), true);

-- Mark all read: messages and groups, receipts untouched, archived left alone.
select pg_temp.as_member('11');
insert into saved values ('all', public.send_group_message('Another one', 'group', null, pg_temp.id('a1')));
select pg_temp.as_member('13');
select public.archive_message(pg_temp.s('all'));
select public.set_message_inbox_read(pg_temp.s('all'), false);
select pg_temp.ok('Mark all read reports what it changed', public.mark_inbox_read() > 0, true);
select pg_temp.ok('no group posts left unread', (select coalesce(sum(unread_count), 0) = 0 from public.my_chat_groups()), true);
select pg_temp.as_member('');
select pg_temp.ok('no message left unread in the inbox', exists (select 1 from public.message_recipients where profile_id = pg_temp.id('13') and unread and archived_at is null), false);
select pg_temp.ok('an archived copy keeps its own mark', (select unread from public.message_recipients where message_id = pg_temp.s('all') and profile_id = pg_temp.id('13')), true);
select pg_temp.ok('no receipt was made', (select read_at is null from public.message_recipients where message_id = pg_temp.s('group b') and profile_id = pg_temp.id('13')), true);
select pg_temp.ok('nobody else''s copies change', (select bool_and(unread) from public.message_recipients where message_id = pg_temp.s('group b') and profile_id = pg_temp.id('42')), true);
select pg_temp.as_member('');
select pg_temp.ok('signed out, Mark all read changes nothing', public.mark_inbox_read() = 0, true);

-- The faster my_chat_groups and my_chat_group give the same answers here.
\ir setup/same-chat-groups.sql
