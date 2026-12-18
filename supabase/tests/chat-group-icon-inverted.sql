-- Tests for 20261218200000_chat_group_icon_inverted.sql: Invert colours for
-- a chat group's circle (the circle filled with its colour, the icon cut out).
-- Run on a database with the migrations and seed-members.sql loaded. Prints
-- one line per check.
--
-- The rules under test, for every kind of member, both ways:
--   - only an admin switches it on or off: a coach, manager, physio,
--     committee member, athlete (adult or under 18) and parent are each
--     refused, as is anyone signed out;
--   - every group starts not inverted, and switching it changes nothing else;
--   - a member is told it only for groups they can see; an admin for every
--     group; it comes with the open group too (my_chat_group);
--   - an old solid circle is kept as it was.
--
-- Sample Squad (a1): head coach Casey (11), manager Emery (13), physio Finley
-- (14), athletes Jordan (31, under 18) and Kai (32, adult). Jordan's parent
-- Logan (41). Committee Gale (21). Admins Alex (01) and Blair (02).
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
create or replace function pg_temp.staff() returns uuid language sql as
$$ select id from public.chat_groups where kind = 'team_staff' and team_id = pg_temp.id('a1') $$;
create or replace function pg_temp.managers() returns uuid language sql as
$$ select id from public.chat_groups where kind = 'managers' $$;

-- Who may call what
select pg_temp.ok('the app can call the admin''s invert function', has_function_privilege('authenticated', 'public.admin_set_chat_group_inverted(uuid, boolean)', 'execute'), true);
select pg_temp.ok('anon can''t invert', has_function_privilege('anon', 'public.admin_set_chat_group_inverted(uuid, boolean)', 'execute'), false);
select pg_temp.ok('members can still ask for their groups'' icons', has_function_privilege('authenticated', 'public.my_chat_group_icons()', 'execute'), true);
select pg_temp.ok('anon asks for no icons', has_function_privilege('anon', 'public.my_chat_group_icons()', 'execute'), false);
select pg_temp.ok('members can still open one group', has_function_privilege('authenticated', 'public.my_chat_group(uuid)', 'execute'), true);
select pg_temp.ok('anon opens no group', has_function_privilege('anon', 'public.my_chat_group(uuid)', 'execute'), false);
select pg_temp.ok('every group starts not inverted', exists (select 1 from public.chat_groups where icon_inverted), false);

-- With chat groups off
select pg_temp.as_member('01');
select pg_temp.fails('with chat groups off, inverting is refused', $$select public.admin_set_chat_group_inverted(gen_random_uuid(), true)$$, '%turned off%');
select pg_temp.as_member('');
update public.club_settings set features = coalesce(features, '{}') || '{"chatGroups": true}' where id;
select pg_temp.as_member('11');
select count(*) >= 0 from public.my_chat_groups();

-- Only admins, for every kind of member
select pg_temp.as_member('');
select pg_temp.fails('signed out can''t invert', $$select public.admin_set_chat_group_inverted(pg_temp.staff(), true)$$, '%Only admins%');
select pg_temp.as_member('11');
select pg_temp.fails('a head coach in the group can''t invert', $$select public.admin_set_chat_group_inverted(pg_temp.staff(), true)$$, '%Only admins%');
select pg_temp.as_member('13');
select pg_temp.fails('a manager in the group can''t invert', $$select public.admin_set_chat_group_inverted(pg_temp.staff(), true)$$, '%Only admins%');
select pg_temp.as_member('14');
select pg_temp.fails('a physio can''t invert', $$select public.admin_set_chat_group_inverted(pg_temp.staff(), true)$$, '%Only admins%');
select pg_temp.as_member('21');
select pg_temp.fails('a committee member can''t invert', $$select public.admin_set_chat_group_inverted(pg_temp.staff(), true)$$, '%Only admins%');
select pg_temp.as_member('32');
select pg_temp.fails('an adult athlete can''t invert', $$select public.admin_set_chat_group_inverted(pg_temp.staff(), true)$$, '%Only admins%');
select pg_temp.as_member('31');
select pg_temp.fails('an athlete under 18 can''t invert', $$select public.admin_set_chat_group_inverted(pg_temp.staff(), true)$$, '%Only admins%');
select pg_temp.as_member('41');
select pg_temp.fails('a parent can''t invert', $$select public.admin_set_chat_group_inverted(pg_temp.staff(), true)$$, '%Only admins%');
select pg_temp.as_member('');
select pg_temp.ok('none of them inverted anything', exists (select 1 from public.chat_groups where icon_inverted), false);

-- An admin switches it on and off
select pg_temp.as_member('01');
select pg_temp.fails('a group that isn''t there is refused', $$select public.admin_set_chat_group_inverted(gen_random_uuid(), true)$$, '%doesn''t exist%');
select pg_temp.works('an admin gives the staff group a star in teal', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'star', 'teal')$$);
select pg_temp.works('an admin inverts the staff group', $$select public.admin_set_chat_group_inverted(pg_temp.staff(), true)$$);
select pg_temp.as_member('');
select pg_temp.ok('it is kept on the group', (select icon_inverted from public.chat_groups where id = pg_temp.staff()), true);
select pg_temp.ok('the icon and colour are unchanged', (select icon = 'star' and colour = 'teal' from public.chat_groups where id = pg_temp.staff()), true);
select pg_temp.ok('nothing else about the group changed', (select closed_at is null and deleted_at is null and kind = 'team_staff' from public.chat_groups where id = pg_temp.staff()), true);
select pg_temp.as_member('01');
select pg_temp.works('changing the icon', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'flag', 'teal')$$);
select pg_temp.as_member('');
select pg_temp.ok('keeps it inverted', (select icon_inverted and icon = 'flag' from public.chat_groups where id = pg_temp.staff()), true);

-- Who is told
select pg_temp.as_member('11');
select pg_temp.ok('Casey, in the staff group, is told it is inverted', (select inverted from public.my_chat_group_icons() where group_id = pg_temp.staff()), true);
select pg_temp.ok('and so is the open group', (select inverted and icon = 'flag' and colour = 'teal' from public.my_chat_group(pg_temp.staff())), true);
select pg_temp.as_member('13');
select pg_temp.ok('Emery, also in the staff group, is told', (select inverted from public.my_chat_group_icons() where group_id = pg_temp.staff()), true);
select pg_temp.as_member('32');
select pg_temp.ok('Kai, an athlete not in it, is told nothing', exists (select 1 from public.my_chat_group_icons()), false);
select pg_temp.ok('and can''t open it', exists (select 1 from public.my_chat_group(pg_temp.staff())), false);
select pg_temp.as_member('31');
select pg_temp.ok('Jordan, under 18 and not in it, is told nothing', exists (select 1 from public.my_chat_group_icons()), false);
select pg_temp.as_member('41');
select pg_temp.ok('Logan, a parent, is told nothing', exists (select 1 from public.my_chat_group_icons()), false);
select pg_temp.as_member('21');
select pg_temp.ok('Gale, on the committee, is told nothing', exists (select 1 from public.my_chat_group_icons()), false);
select pg_temp.as_member('');
select pg_temp.ok('signed out, nothing', exists (select 1 from public.my_chat_group_icons()), false);

-- A group that is only inverted, with no icon or colour, still has a look
select pg_temp.as_member('02');
select pg_temp.works('another admin inverts the managers group alone', $$select public.admin_set_chat_group_inverted(pg_temp.managers(), true)$$);
select pg_temp.as_member('01');
select pg_temp.ok('an admin is told every group''s, the inverted-only one too', (select inverted and icon is null and colour is null from public.my_chat_group_icons() where group_id = pg_temp.managers()), true);
select pg_temp.as_member('11');
select pg_temp.ok('Casey isn''t a manager: not told the managers group''s', exists (select 1 from public.my_chat_group_icons() where group_id = pg_temp.managers()), false);

-- Read only, as the app calls them
select pg_temp.as_member('11');
begin transaction read only;
select pg_temp.works('a member''s looks load in a read-only transaction', $$select count(*) from public.my_chat_group_icons()$$);
select pg_temp.works('the open group loads in a read-only transaction', $$select count(*) from public.my_chat_group(pg_temp.staff())$$);
rollback;

-- The admin's page of a group admins set up (admin_chat_group)
select pg_temp.as_member('01');
select pg_temp.works('an admin sets up a group', $$select public.admin_save_chat_group(null, 'Inverted selectors', array['admin']::public.app_role[], '{}', '{}')$$);
create temp table made as select id from public.chat_groups where name = 'Inverted selectors';
grant select on made to public;
select pg_temp.works('and inverts it', $$select public.admin_set_chat_group_inverted((select id from made), true)$$);
select pg_temp.ok('the admin''s page of it says it is inverted', (select inverted from public.admin_chat_group((select id from made))), true);
select pg_temp.as_member('11');
select pg_temp.ok('a coach is told nothing of that page', exists (select 1 from public.admin_chat_group((select id from made))), false);

-- Switching it off, and an old solid circle
select pg_temp.as_member('01');
select pg_temp.works('an admin switches it off', $$select public.admin_set_chat_group_inverted(pg_temp.staff(), false)$$);
select pg_temp.works('null switches it off too', $$select public.admin_set_chat_group_inverted(pg_temp.managers(), null)$$);
select pg_temp.as_member('');
select pg_temp.ok('neither is inverted now', exists (select 1 from public.chat_groups where icon_inverted and id in (pg_temp.staff(), pg_temp.managers())), false);
select pg_temp.as_member('01');
select pg_temp.works('an older app can still set a solid circle', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'solid', 'pink')$$);
select pg_temp.as_member('11');
select pg_temp.ok('and it is kept as it was, for the app to draw inverted', (select icon = 'solid' and colour = 'pink' and not inverted from public.my_chat_group_icons() where group_id = pg_temp.staff()), true);
select pg_temp.as_member('');
