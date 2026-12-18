-- Tests for 20261210200000_chat_group_icons.sql and
-- 20261211100000_chat_group_icons_read_only.sql: an icon and a colour for a
-- chat group.
-- Run on a database with the migrations and seed-members.sql loaded. Prints
-- one line per check.
--
-- The rules under test, for every kind of member, both ways:
--   - only an admin sets or takes away a group's icon: a coach, manager,
--     physio, committee member, athlete (adult or under 18) and parent are
--     each refused, as is anyone signed out;
--   - the icon is one of the set list, never other text or an emoji; the
--     colour is one of the twelve calendar colours; a solid circle needs one;
--   - a member is told the icons of the groups they can see, and no others;
--     an admin is told every group's;
--   - setting an icon changes nothing else about the group.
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
select pg_temp.ok('members can ask for their groups'' icons', has_function_privilege('authenticated', 'public.my_chat_group_icons()', 'execute'), true);
select pg_temp.ok('the app can call the admin''s icon function', has_function_privilege('authenticated', 'public.admin_set_chat_group_icon(uuid, text, text)', 'execute'), true);
select pg_temp.ok('anon asks for no icons', has_function_privilege('anon', 'public.my_chat_group_icons()', 'execute'), false);
select pg_temp.ok('anon sets no icon', has_function_privilege('anon', 'public.admin_set_chat_group_icon(uuid, text, text)', 'execute'), false);

-- With chat groups off
select pg_temp.as_member('01');
select pg_temp.fails('with chat groups off, an icon is refused', $$select public.admin_set_chat_group_icon(gen_random_uuid(), 'star', null)$$, '%turned off%');
select pg_temp.as_member('');
update public.club_settings set features = coalesce(features, '{}') || '{"chatGroups": true}' where id;
select pg_temp.as_member('11');
select count(*) >= 0 from public.my_chat_groups();
select pg_temp.ok('no group has an icon to start with', exists (select 1 from public.my_chat_group_icons()), false);

-- Only admins, for every kind of member
select pg_temp.as_member('');
select pg_temp.fails('signed out can''t set an icon', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'star', null)$$, '%Only admins%');
select pg_temp.as_member('11');
select pg_temp.fails('a head coach in the group can''t', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'star', null)$$, '%Only admins%');
select pg_temp.as_member('13');
select pg_temp.fails('a manager in the group can''t', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'star', null)$$, '%Only admins%');
select pg_temp.as_member('14');
select pg_temp.fails('a physio can''t', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'star', null)$$, '%Only admins%');
select pg_temp.as_member('21');
select pg_temp.fails('a committee member can''t', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'star', null)$$, '%Only admins%');
select pg_temp.as_member('32');
select pg_temp.fails('an adult athlete can''t', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'star', null)$$, '%Only admins%');
select pg_temp.as_member('31');
select pg_temp.fails('an athlete under 18 can''t', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'star', null)$$, '%Only admins%');
select pg_temp.as_member('41');
select pg_temp.fails('a parent can''t', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'star', null)$$, '%Only admins%');
select pg_temp.as_member('');
select pg_temp.ok('nothing was set by any of them', exists (select 1 from public.chat_groups where icon is not null or colour is not null), false);

-- An admin, from the set list only
select pg_temp.as_member('01');
select pg_temp.fails('a group that isn''t there is refused', $$select public.admin_set_chat_group_icon(gen_random_uuid(), 'star', null)$$, '%doesn''t exist%');
select pg_temp.fails('an emoji is refused', $$select public.admin_set_chat_group_icon(pg_temp.staff(), '🏐', null)$$, '%from the list%');
select pg_temp.fails('an icon off the list is refused', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'beer', null)$$, '%from the list%');
select pg_temp.fails('two from the list are refused', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'star flag', null)$$, '%from the list%');
select pg_temp.works('an admin sets the squad staff group''s icon', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'star', null)$$);
select pg_temp.as_member('02');
select pg_temp.works('another admin sets the managers group''s icon', $$select public.admin_set_chat_group_icon(pg_temp.managers(), 'clipboard', null)$$);
select pg_temp.as_member('');
select pg_temp.eq('the icon is kept on the group', (select icon from public.chat_groups where id = pg_temp.staff()), 'star');
select pg_temp.ok('nothing else about the group changed', (select closed_at is null and deleted_at is null and kind = 'team_staff' from public.chat_groups where id = pg_temp.staff()), true);
select pg_temp.ok('the table refuses anything off the list too', (select not exists (select 1 from public.chat_groups where icon is not null and icon not in ('star', 'clipboard'))), true);

-- Who is told
select pg_temp.as_member('11');
select pg_temp.eq('Casey, in the staff group, sees its icon', (select icon from public.my_chat_group_icons() where group_id = pg_temp.staff()), 'star');
select pg_temp.ok('Casey isn''t a manager: not told the managers group''s icon', exists (select 1 from public.my_chat_group_icons() where group_id = pg_temp.managers()), false);
select pg_temp.as_member('13');
select pg_temp.eq('Emery, also in the staff group, sees its icon', (select icon from public.my_chat_group_icons() where group_id = pg_temp.staff()), 'star');
select pg_temp.ok('Emery isn''t told the icon of a group they can''t see (a managers group of one shows to nobody)', exists (select 1 from public.my_chat_group_icons() i where i.group_id not in (select id from public.my_chat_groups())), false);
select pg_temp.as_member('01');
select pg_temp.eq('an admin, who chooses them, is told every group''s', (select string_agg(icon, ',' order by icon) from public.my_chat_group_icons()), 'clipboard,star');
select pg_temp.as_member('32');
select pg_temp.ok('Kai, an athlete in neither, is told nothing', exists (select 1 from public.my_chat_group_icons()), false);
select pg_temp.as_member('31');
select pg_temp.ok('Jordan, under 18 and in neither, is told nothing', exists (select 1 from public.my_chat_group_icons()), false);
select pg_temp.as_member('41');
select pg_temp.ok('Logan, a parent, is told nothing', exists (select 1 from public.my_chat_group_icons()), false);
select pg_temp.as_member('21');
select pg_temp.ok('Gale, on the committee, is told nothing', exists (select 1 from public.my_chat_group_icons()), false);
select pg_temp.as_member('');
select pg_temp.ok('signed out, nothing', exists (select 1 from public.my_chat_group_icons()), false);

-- The app's call runs in a read-only transaction, because the function is
-- marked stable: it must not write, and must not call anything that does.
select pg_temp.as_member('11');
begin transaction read only;
select pg_temp.works('a member''s icons load in a read-only transaction', $$select count(*) from public.my_chat_group_icons()$$);
select pg_temp.eq('and Casey still sees the staff group''s there', (select icon from public.my_chat_group_icons() where group_id = pg_temp.staff()), 'star');
rollback;
select pg_temp.as_member('01');
begin transaction read only;
select pg_temp.works('an admin''s icons load in a read-only transaction', $$select count(*) from public.my_chat_group_icons()$$);
rollback;

-- With every group given a colour, each kind of member is told the looks of
-- exactly the groups my_chat_groups() gives them: the two rules stay the same.
select pg_temp.as_member('01');
create temp table before_all as select id, icon, colour from public.chat_groups;
grant select on before_all to public;
select count(public.admin_set_chat_group_icon(g.id, g.icon, 'lime')) >= 0 from public.chat_groups g where g.deleted_at is null;
create or replace function pg_temp.same_groups(n text) returns text language plpgsql as $f$
begin
  perform pg_temp.as_member(n);
  return pg_temp.ok('member ' || n || ' is told the looks of their own groups, no more and no fewer',
    (select coalesce(array_agg(group_id order by group_id), '{}') from public.my_chat_group_icons())
    = (select coalesce(array_agg(id order by id), '{}') from public.my_chat_groups()), true);
end $f$;
select pg_temp.same_groups(n) from unnest(array['11', '12', '13', '14', '21', '22', '23', '31', '32', '41', '42']) n;
select pg_temp.as_member('11');
select pg_temp.ok('and that is some groups, not none, for Casey', (select count(*) from public.my_chat_group_icons()) >= 2, true);
select pg_temp.as_member('');
select pg_temp.ok('signed out, still nothing', exists (select 1 from public.my_chat_group_icons()), false);
select pg_temp.as_member('01');
select count(public.admin_set_chat_group_icon(b.id, b.icon, b.colour)) >= 0 from before_all b;

-- A block colour, alone or with an icon
select pg_temp.as_member('11');
select pg_temp.fails('a coach can''t set a colour either', $$select public.admin_set_chat_group_icon(pg_temp.staff(), null, 'blue')$$, '%Only admins%');
select pg_temp.as_member('01');
select pg_temp.fails('a colour off the list is refused', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'star', '#ff0000')$$, '%from the list%');
select pg_temp.eq('and the icon it came with is not changed', (select icon from public.chat_groups where id = pg_temp.staff()), 'star');
select pg_temp.works('an admin gives the group a colour with its icon', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'star', 'teal')$$);
select pg_temp.as_member('11');
select pg_temp.eq('Casey sees both', (select icon || ' ' || colour from public.my_chat_group_icons() where group_id = pg_temp.staff()), 'star teal');
select pg_temp.as_member('01');
select pg_temp.fails('a solid circle with no colour is refused', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'solid', null)$$, '%colour for the solid circle%');
select pg_temp.works('a colour on the default group icon', $$select public.admin_set_chat_group_icon(pg_temp.staff(), null, 'pink')$$);
select pg_temp.ok('kept with no icon of its own', (select icon is null and colour = 'pink' from public.chat_groups where id = pg_temp.staff()), true);
select pg_temp.eq('the colours are the twelve calendar colours', (select string_agg(c, ',' order by c) from unnest(array['yellow','blue','green','pink','orange','violet','light_blue','dark_blue','red','lime','teal','magenta']) c where pg_temp.works('x', format('select public.admin_set_chat_group_icon(pg_temp.staff(), null, %L)', c)) like 'PASS%'), 'blue,dark_blue,green,light_blue,lime,magenta,orange,pink,red,teal,violet,yellow');
select pg_temp.works('a solid circle of block colour', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'solid', 'dark_blue')$$);
select pg_temp.as_member('11');
select pg_temp.ok('Casey sees the solid circle and its colour', (select icon = 'solid' and colour = 'dark_blue' from public.my_chat_group_icons() where group_id = pg_temp.staff()), true);
select pg_temp.as_member('32');
select pg_temp.ok('Kai, not in the group, still isn''t told', exists (select 1 from public.my_chat_group_icons()), false);

-- Changing it and taking it away
select pg_temp.as_member('01');
select pg_temp.works('an admin changes it', $$select public.admin_set_chat_group_icon(pg_temp.staff(), 'flag', null)$$);
select pg_temp.as_member('11');
select pg_temp.eq('Casey sees the new one', (select icon from public.my_chat_group_icons() where group_id = pg_temp.staff()), 'flag');
select pg_temp.as_member('01');
select pg_temp.works('an admin takes it away', $$select public.admin_set_chat_group_icon(pg_temp.staff(), null, null)$$);
select pg_temp.works('an empty choice takes one away too', $$select public.admin_set_chat_group_icon(pg_temp.managers(), ' ', null)$$);
select pg_temp.as_member('');
select pg_temp.ok('back to the default for both', exists (select 1 from public.chat_groups where icon is not null or colour is not null), false);

-- One group admins set up, for its page (20261218100000): admins only, with
-- its look, the same row admin_chat_groups gives, and nothing for an
-- automatic or deleted group.
select pg_temp.ok('the app can ask for one admin group', has_function_privilege('authenticated', 'public.admin_chat_group(uuid)', 'execute'), true);
select pg_temp.ok('anon can''t', has_function_privilege('anon', 'public.admin_chat_group(uuid)', 'execute'), false);
select pg_temp.as_member('01');
create temp table selectors as
  select public.admin_save_chat_group(null, 'Selectors', '{}', '{}', array[pg_temp.id('01'), pg_temp.id('11')], '{}', '{}', '{}') as id;
grant select on selectors to public;
select pg_temp.works('an admin gives it a look', $$select public.admin_set_chat_group_icon((select id from selectors), 'target', 'violet')$$);
select pg_temp.eq('an admin gets the group with its look', (select name || ' ' || icon || ' ' || colour from public.admin_chat_group((select id from selectors))), 'Selectors target violet');
select pg_temp.ok('the same row admin_chat_groups gives for it',
  (select row(id, name, roles, team_ids, people, member_count, under_18_count, post_count, created_by_name, created_at, closed_at, club_roles, posts, coach_titles)::text
     from public.admin_chat_group((select id from selectors)))
  = (select row(id, name, roles, team_ids, people, member_count, under_18_count, post_count, created_by_name, created_at, closed_at, club_roles, posts, coach_titles)::text
     from public.admin_chat_groups() where id = (select id from selectors)), true);
select pg_temp.as_member('02');
select pg_temp.ok('Blair, the other admin, gets it too', (select count(*) = 1 from public.admin_chat_group((select id from selectors))), true);
select pg_temp.as_member('01');
select pg_temp.ok('an automatic group is not one admins set up', exists (select 1 from public.admin_chat_group(pg_temp.staff())), false);
select pg_temp.ok('a group that doesn''t exist gives nothing', exists (select 1 from public.admin_chat_group(gen_random_uuid())), false);
create or replace function pg_temp.told_admin_group(n text) returns text language plpgsql as $f$
begin
  perform pg_temp.as_member(n);
  return pg_temp.ok('member ' || n || ' who isn''t an admin is told nothing of it', exists (select 1 from public.admin_chat_group((select id from selectors))), false);
end $f$;
-- Casey (11) is in the group; the head coach, manager, physio, committee,
-- athletes and parent are all refused, as is anyone signed out.
select pg_temp.told_admin_group(n) from unnest(array['11', '13', '14', '21', '31', '32', '41', '']) n;
select pg_temp.as_member('01');
select pg_temp.works('an admin deletes it', $$select public.admin_delete_chat_group((select id from selectors))$$);
select pg_temp.ok('a deleted group gives nothing', exists (select 1 from public.admin_chat_group((select id from selectors))), false);
begin transaction read only;
select pg_temp.works('one admin group loads in a read-only transaction', $$select count(*) from public.admin_chat_group(gen_random_uuid())$$);
rollback;

-- The faster looks tell each member the same as before (20261218100000).
\ir setup/same-chat-groups.sql
select pg_temp.as_member('');
