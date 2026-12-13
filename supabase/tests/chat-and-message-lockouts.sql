-- Tests for 20261213400000_chat_and_message_lockouts.sql and
-- 20261213500000_lapsed_check_no_role_messages.sql: six gaps from security
-- audit run 2 (13 December 2026). Run on a database with the
-- migrations and seed-members.sql loaded. Prints one line per check.
--
-- The rules under test, each for every kind of member, both ways:
--   1. the people an admin names in a chat group pass the same test as the
--      rest: nobody stood down, and coaches and managers only while they
--      could work with children (MSG-15). A stood-down or lapsed coach named
--      there doesn't post, hide posts, see who is in it, or see its newest
--      post; a coach with a current check named there does;
--   2. being the coach in a chat group (so under 18s may post, so posts can
--      be hidden, so a place is one's own and not a parent's) needs a coach
--      who could work with children (MSG-8, MSG-14). A coach whose check
--      lapsed but who is a parent in the squad is there as a parent only;
--   3. a member an admin removed (Remove access) reads no message, chat post
--      or file, sent or received, sees no answers to their questions and
--      can't close them; given access back, they read them again (ACC-13);
--   4. a parent or guardian linked to a child under 18 gets a copy of every
--      squad, team, role and club message the child already has, naming the
--      child; never the child's own safeguarding notices; a parent not
--      linked gets nothing (CS-16);
--   5. a chat file's name is worked out by the database: safe characters,
--      ending in an extension of its kind (MSG-17);
--  10. a coach, manager or physio whose check lapsed reads no message that
--      reached them through that role, and gets no notification of one; club
--      messages, parents' copies and their child's squad posts still reach
--      them; renewing the check brings the rest back (WWC-2).
--
-- Sample Squad (a1): head coach Casey (11), assistant coaches Drew (12,
-- lapsed check) and Morgan (42, also Jordan's parent), manager Emery (13),
-- physio Finley (14), athletes Jordan (31, 14 years old) and Kai (32, adult).
-- Sample Team (a2): coach Casey, athlete Jordan. Jordan's parents are Logan
-- (41) and Morgan (42). Admin Alex (01).
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', case when n = '' then '' else '00000000-0000-0000-0000-0000000000' || n end, false) $$;
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text, pattern text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then
     return case when sqlerrm like pattern then 'PASS ' else 'FAIL ' end || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.eq(label text, actual text, expected text) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual, 'null') || ')' $$;

create temp table ids (label text primary key, id uuid, path text);
grant select, insert on ids to authenticated;
create or replace function pg_temp.x(label text) returns uuid language sql as
$$ select id from ids where ids.label = $1 $$;
create or replace function pg_temp.grp(g uuid) returns public.chat_groups language sql security definer as
$$ select g from public.chat_groups g where g.id = $1 $$;
create or replace function pg_temp.people(g uuid) returns text language sql security definer as
$$ select coalesce(string_agg(right(x::text, 2), ',' order by x), '') from public.chat_group_people(pg_temp.grp($1)) x $$;
create or replace function pg_temp.kg(k text, team text) returns uuid language sql security definer as
$$ select id from public.chat_groups where kind = k and team_id = pg_temp.id($2) $$;
create or replace function pg_temp.post(label text, g uuid, body text) returns text language plpgsql as
$$ begin insert into ids (label, id) values (label, public.post_to_chat_group(g, body)); return 'posted';
   exception when others then return 'refused: ' || sqlerrm; end $$;
create or replace function pg_temp.reads(label text) returns boolean language sql as
$$ select exists (select 1 from public.messages where id = pg_temp.x($1)) $$;
create or replace function pg_temp.in_list(g uuid) returns boolean language sql as
$$ select exists (select 1 from public.my_chat_groups() where id = $1) $$;
create or replace function pg_temp.copy_names(label text, who text) returns text language sql security definer as
$$ select array_to_string(for_child_names, '/') from public.message_recipients
   where message_id = pg_temp.x($1) and profile_id = pg_temp.id($2) $$;
create or replace function pg_temp.has_copy(label text, who text) returns boolean language sql security definer as
$$ select exists (select 1 from public.message_recipients where message_id = pg_temp.x($1) and profile_id = pg_temp.id($2)) $$;

grant select, insert, delete on storage.objects to authenticated;
update public.club_settings set features = coalesce(features, '{}') || '{"chatGroups": true}' where id;

select pg_temp.ok('members can check their own account', has_function_privilege('authenticated', 'public.has_open_account()', 'execute'), true);
select pg_temp.ok('signed-out visitors can''t', has_function_privilege('anon', 'public.has_open_account()', 'execute'), false);
select pg_temp.ok('members can''t call the file name rule themselves', has_function_privilege('authenticated', 'public.chat_file_display_name(text, text)', 'execute'), false);

-- The squad's automatic groups exist once a member opens their groups.
select pg_temp.as_member('11');
set role authenticated;
select count(*) >= 0 from public.my_chat_groups();
reset role;

-- ---------------------------------------------------------------------------
-- 1. People named in an admin's group
-- ---------------------------------------------------------------------------

-- "Tour planning" names Alex (admin), Casey (coach, current check), Drew
-- (coach, lapsed check), Emery (manager, current check), Kai and Jordan.
select pg_temp.as_member('01');
set role authenticated;
insert into ids (label, id) select 'tour', public.admin_save_chat_group(null, 'Tour planning', '{}'::public.app_role[], '{}'::uuid[],
  array[pg_temp.id('01'), pg_temp.id('11'), pg_temp.id('12'), pg_temp.id('13'), pg_temp.id('31'), pg_temp.id('32')]);
reset role;
select pg_temp.eq('named people: the lapsed coach Drew isn''t in it, the rest are', pg_temp.people(pg_temp.x('tour')), '01,11,13,31,32');

select pg_temp.as_member('32');
set role authenticated;
select pg_temp.eq('Kai, an adult named there, posts', pg_temp.post('kai tour', pg_temp.x('tour'), 'Bus leaves at 6'), 'posted');
reset role;

select pg_temp.as_member('11');
set role authenticated;
select pg_temp.ok('Casey, a named coach with a current check, sees the group', pg_temp.in_list(pg_temp.x('tour')), true);
select pg_temp.ok('Casey can hide posts there', (select can_remove from public.my_chat_groups() where id = pg_temp.x('tour')), true);
select pg_temp.eq('Casey posts there', pg_temp.post('casey tour', pg_temp.x('tour'), 'Bring your passports'), 'posted');
reset role;

select pg_temp.as_member('12');
set role authenticated;
select pg_temp.ok('Drew, named but with a lapsed check, doesn''t see the group', pg_temp.in_list(pg_temp.x('tour')), false);
select pg_temp.fails('Drew can''t post there', $s$ select public.post_to_chat_group(pg_temp.x('tour'), 'hi') $s$, '%not in this group%');
select pg_temp.fails('Drew can''t hide Kai''s post', $s$ select public.remove_chat_post(pg_temp.x('kai tour')) $s$, '%');
select pg_temp.ok('Drew doesn''t read the group''s posts', exists (select 1 from public.chat_group_posts(pg_temp.x('tour'))), false);
reset role;

-- The club stands Casey down.
select pg_temp.as_member('01');
set role authenticated;
select public.admin_stand_down(pg_temp.id('11'), 'allegation', 'under investigation') is null;
reset role;
select pg_temp.eq('named people after Casey is stood down', pg_temp.people(pg_temp.x('tour')), '01,13,31,32');

select pg_temp.as_member('11');
set role authenticated;
select pg_temp.ok('stood-down Casey no longer sees the group or its newest post', pg_temp.in_list(pg_temp.x('tour')), false);
select pg_temp.fails('stood-down Casey can''t post to it', $s$ select public.post_to_chat_group(pg_temp.x('tour'), 'still your coach') $s$, '%not in this group%');
select pg_temp.fails('stood-down Casey can''t hide Kai''s post', $s$ select public.remove_chat_post(pg_temp.x('kai tour')) $s$, '%');
select pg_temp.ok('stood-down Casey doesn''t see who is in it', exists (select 1 from public.chat_group_members(pg_temp.x('tour'))), false);
reset role;
select pg_temp.ok('Kai''s post was not hidden', (select removed_at is null from public.messages where id = pg_temp.x('kai tour')), true);

select pg_temp.as_member('31');
set role authenticated;
select pg_temp.ok('Jordan (14) still reads Casey''s earlier post', pg_temp.reads('casey tour'), true);
reset role;

-- A stood-down member named in a group is out of it whatever their role;
-- Kai, an adult athlete, comes back when the stand-down ends.
update public.profiles set stood_down_at = now() where id = pg_temp.id('32');
select pg_temp.eq('a stood-down athlete named there is out', pg_temp.people(pg_temp.x('tour')), '01,13,31');
update public.profiles set stood_down_at = null where id = pg_temp.id('32');
select pg_temp.eq('and back once the stand-down ends', pg_temp.people(pg_temp.x('tour')), '01,13,31,32');

-- A named manager whose check lapses is out; renewed, back in.
update public.profiles set wwcc_expires_on = public.club_today() - 1 where id = pg_temp.id('13');
select pg_temp.eq('a named manager whose check lapsed is out', pg_temp.people(pg_temp.x('tour')), '01,31,32');
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.id('13');
select pg_temp.eq('and back once it is renewed', pg_temp.people(pg_temp.x('tour')), '01,13,31,32');

-- An admin in the group hides posts; an adult athlete doesn't.
select pg_temp.ok('Alex, the admin, can hide posts in it',
  public.chat_can_remove(pg_temp.grp(pg_temp.x('tour')), pg_temp.id('01')), true);
select pg_temp.ok('Kai, an athlete, can''t',
  public.chat_can_remove(pg_temp.grp(pg_temp.x('tour')), pg_temp.id('32')), false);

-- Casey's stand-down ends (their squad places stay gone, as the stand-down
-- left them). Put them back for the rest of the tests.
update public.profiles set stood_down_at = null where id = pg_temp.id('11');
insert into public.team_members (team_id, profile_id, team_role) values
  (pg_temp.id('a1'), pg_temp.id('11'), 'coach'), (pg_temp.id('a2'), pg_temp.id('11'), 'coach')
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- 2. A coach who is also a parent in the squad, check lapsed
-- ---------------------------------------------------------------------------

select pg_temp.as_member('01');
set role authenticated;
select public.admin_set_team_chat_group(pg_temp.id('a1'), true, true) is null;
-- An admin's group of Sample Squad's parents and guardians: Morgan is in it
-- as Jordan's parent.
insert into ids (label, id) select 'parents', public.admin_save_chat_group(null, 'Squad parents', '{}'::public.app_role[], array[pg_temp.id('a1')], '{}'::uuid[],
  '{guardian}'::public.app_role[], '{}'::text[], '{}'::text[]);
reset role;
insert into ids (label, id) values ('squad', pg_temp.kg('team_all', 'a1'));

select pg_temp.as_member('32');
set role authenticated;
select pg_temp.eq('Kai posts in the whole squad group', pg_temp.post('kai squad', pg_temp.x('squad'), 'See you Saturday'), 'posted');
reset role;

-- Casey leaves the squad. With a current check, Morgan is its coach there.
delete from public.team_members where team_id = pg_temp.id('a1') and profile_id = pg_temp.id('11');
select pg_temp.ok('Morgan, current check: the squad group is coach-led with Casey gone',
  public.chat_group_coach_led(pg_temp.grp(pg_temp.x('squad'))), true);
select pg_temp.ok('Morgan, current check: posts as a coach', public.chat_can_post(pg_temp.grp(pg_temp.x('squad')), pg_temp.id('42')), true);
select pg_temp.ok('Morgan, current check: can hide posts', public.chat_can_remove(pg_temp.grp(pg_temp.x('squad')), pg_temp.id('42')), true);
select pg_temp.ok('Morgan, current check: a coach in the parents'' group hides posts', public.chat_can_remove(pg_temp.grp(pg_temp.x('parents')), pg_temp.id('42')), true);

-- Morgan's check lapses: no coach who could work with children is left in it.
update public.profiles set wwcc_expires_on = public.club_today() - 1 where id = pg_temp.id('42');
select pg_temp.ok('Morgan, lapsed: the squad group is no longer coach-led', public.chat_group_coach_led(pg_temp.grp(pg_temp.x('squad'))), false);
select pg_temp.ok('Morgan, lapsed: still in it as Jordan''s parent', pg_temp.people(pg_temp.x('squad')) like '%42%', true);
select pg_temp.ok('Morgan, lapsed: there as a parent, not in their own right',
  public.chat_group_in_own_role(pg_temp.grp(pg_temp.x('squad')), pg_temp.id('42')), false);
select pg_temp.ok('Morgan, lapsed: can''t hide posts in the parents'' group', public.chat_can_remove(pg_temp.grp(pg_temp.x('parents')), pg_temp.id('42')), false);

select pg_temp.as_member('42');
set role authenticated;
select pg_temp.ok('Morgan, lapsed: reads only', (select can_post from public.my_chat_groups() where id = pg_temp.x('squad')), false);
select pg_temp.ok('Morgan, lapsed: can''t hide posts', (select can_remove from public.my_chat_groups() where id = pg_temp.x('squad')), false);
select pg_temp.fails('Morgan, lapsed, can''t post', $s$ select public.post_to_chat_group(pg_temp.x('squad'), 'extra session Sunday') $s$, '%');
select pg_temp.fails('Morgan, lapsed, can''t hide Kai''s post', $s$ select public.remove_chat_post(pg_temp.x('kai squad')) $s$, '%');
select pg_temp.ok('Morgan, lapsed, still reads the squad''s posts as a parent', exists (select 1 from public.chat_group_posts(pg_temp.x('squad')) where id = pg_temp.x('kai squad')), true);
reset role;
select pg_temp.ok('Kai''s post was not hidden', (select removed_at is null from public.messages where id = pg_temp.x('kai squad')), true);

select pg_temp.as_member('31');
set role authenticated;
select pg_temp.fails('Jordan (14) can''t post with no cleared coach in the group', $s$ select public.post_to_chat_group(pg_temp.x('squad'), 'ok') $s$, '%');
reset role;

-- Morgan renews their check: a coach again, and Jordan may post.
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.id('42');
select pg_temp.as_member('31');
set role authenticated;
select pg_temp.eq('Jordan (14) posts once Morgan''s check is current', pg_temp.post('jordan squad', pg_temp.x('squad'), 'ok'), 'posted');
reset role;
select pg_temp.as_member('42');
set role authenticated;
select pg_temp.eq('Morgan, renewed, posts', pg_temp.post('morgan squad', pg_temp.x('squad'), 'Training moved'), 'posted');
reset role;

insert into public.team_members (team_id, profile_id, team_role) values (pg_temp.id('a1'), pg_temp.id('11'), 'coach')
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- 3. Remove access shuts the inbox
-- ---------------------------------------------------------------------------

select pg_temp.as_member('01');
set role authenticated;
select public.admin_set_chat_files(true, null) is null;
reset role;
insert into ids (label, id) values ('staff', pg_temp.kg('team_staff', 'a1'));

select pg_temp.as_member('11');
set role authenticated;
insert into ids (label, id) values ('squad msg', public.send_group_message('Training at 5', 'group', null, pg_temp.id('a1')));
insert into ids (label, id) values ('q', public.send_group_question('Can you make Saturday?', 'group', array['Yes', 'No'], false, null, pg_temp.id('a1')));
select pg_temp.eq('Casey posts in the staff group', pg_temp.post('staff post', pg_temp.x('staff'), 'Staff meeting Monday'), 'posted');
insert into storage.objects (bucket_id, name, metadata) values ('chat-files',
  pg_temp.x('staff') || '/' || pg_temp.id('11') || '/' || gen_random_uuid() || '/plan.pdf', '{"size": 1000, "mimetype": "application/pdf"}');
reset role;
insert into ids (label, path) select 'plan file', name from storage.objects where bucket_id = 'chat-files' and name like '%/plan.pdf';
select pg_temp.as_member('11');
set role authenticated;
insert into ids (label, id) values ('file post', public.post_chat_files(pg_temp.x('staff'), 'The plan',
  jsonb_build_array(jsonb_build_object('path', (select path from ids where label = 'plan file'), 'name', 'plan.pdf'))));
reset role;
select pg_temp.as_member('13');
set role authenticated;
insert into ids (label, id) values ('emery msg', public.send_group_message('Kit order is in', 'group', null, pg_temp.id('a1')));
reset role;
select pg_temp.as_member('32');
set role authenticated;
select public.answer_message_question(pg_temp.x('q'), 0) is null;
reset role;

-- Before: Emery, the manager, reads it all.
select pg_temp.as_member('13');
set role authenticated;
select pg_temp.ok('Emery reads the squad message', pg_temp.reads('squad msg'), true);
select pg_temp.ok('Emery reads the staff group post', exists (select 1 from public.chat_group_posts(pg_temp.x('staff')) where id = pg_temp.x('staff post')), true);
select pg_temp.ok('Emery sees the file', exists (select 1 from public.chat_post_files(array[pg_temp.x('file post')])), true);
select pg_temp.ok('Emery sees their own sent message', exists (select 1 from public.my_sent_messages() where id = pg_temp.x('emery msg')), true);
reset role;

-- The admin removes Emery's access.
select pg_temp.as_member('01');
set role authenticated;
select public.admin_save_member(pg_temp.id('13'), 'manager', 'rejected', '[]'::jsonb, false, '{}', 'other') is null;
reset role;

select pg_temp.as_member('13');
set role authenticated;
select pg_temp.ok('removed Emery reads no message', exists (select 1 from public.messages), false);
select pg_temp.ok('removed Emery has no receipts', exists (select 1 from public.message_recipients), false);
select pg_temp.ok('removed Emery reads no group post', exists (select 1 from public.chat_group_posts(pg_temp.x('staff'))), false);
select pg_temp.ok('removed Emery sees no file', exists (select 1 from public.chat_post_files(array[pg_temp.x('file post')])), false);
select pg_temp.ok('removed Emery opens no stored file', exists (select 1 from storage.objects where bucket_id = 'chat-files'), false);
select pg_temp.ok('removed Emery sees no sent message', exists (select 1 from public.my_sent_messages()), false);
select pg_temp.ok('removed Emery has no groups', exists (select 1 from public.my_chat_groups()), false);
reset role;
select pg_temp.ok('removed Emery: their message is not theirs to manage', public.is_own_sent_message(pg_temp.x('emery msg')), false);

-- Kai, still a member, reads the same things.
select pg_temp.as_member('32');
set role authenticated;
select pg_temp.ok('Kai still reads the squad message', pg_temp.reads('squad msg'), true);
select pg_temp.ok('Kai still reads Emery''s message', pg_temp.reads('emery msg'), true);
reset role;

-- Casey, before and after removal: who answered their question.
select pg_temp.as_member('11');
set role authenticated;
select pg_temp.ok('Casey sees who read the question', exists (select 1 from public.message_receipts(pg_temp.x('q'))), true);
select pg_temp.ok('Casey sees the answers', public.message_question(pg_temp.x('q')) is not null, true);
reset role;
select pg_temp.as_member('01');
set role authenticated;
select public.admin_save_member(pg_temp.id('11'), 'coach', 'rejected', '[]'::jsonb, false, '{}', 'other') is null;
reset role;
select pg_temp.as_member('11');
set role authenticated;
select pg_temp.ok('removed Casey sees nobody on the receipts', exists (select 1 from public.message_receipts(pg_temp.x('q'))), false);
select pg_temp.ok('removed Casey reads their own question no more', pg_temp.reads('q'), false);
select pg_temp.ok('removed Casey sees no answers',
  coalesce((select public.message_question(pg_temp.x('q')) ->> 'answers'), '') ~ 'Kai', false);
select pg_temp.fails('removed Casey can''t close the question', $s$ select public.close_message_question(pg_temp.x('q')) $s$, '%');
reset role;
select pg_temp.ok('the question is still open', (select question_closed_at is null from public.messages where id = pg_temp.x('q')), true);

-- Given access back, Emery reads them again: nothing was deleted.
select pg_temp.as_member('01');
set role authenticated;
select public.admin_save_member(pg_temp.id('13'), 'manager', 'approved', '[]'::jsonb, false, '{}', null) is null;
select public.admin_save_member(pg_temp.id('11'), 'coach', 'approved', '[]'::jsonb, false, '{}', null) is null;
reset role;
-- Removing access took their squad and team places; put them back.
insert into public.team_members (team_id, profile_id, team_role) values
  (pg_temp.id('a1'), pg_temp.id('11'), 'coach'), (pg_temp.id('a2'), pg_temp.id('11'), 'coach'),
  (pg_temp.id('a1'), pg_temp.id('13'), 'manager')
on conflict do nothing;
select pg_temp.as_member('13');
set role authenticated;
select pg_temp.ok('Emery, back, reads the squad message again', pg_temp.reads('squad msg'), true);
select pg_temp.ok('Emery, back, sees their sent message again', exists (select 1 from public.my_sent_messages() where id = pg_temp.x('emery msg')), true);
reset role;

-- ---------------------------------------------------------------------------
-- 4. A parent linked late gets the child's earlier messages
-- ---------------------------------------------------------------------------

-- Jordan's parents are unlinked: Jordan is locked until one is linked again.
delete from public.guardianships where athlete_id = pg_temp.id('31');
select pg_temp.as_member('11');
set role authenticated;
insert into ids (label, id) values ('team while locked', public.send_group_message('Just between us, Jordan', 'group', null, pg_temp.id('a2')));
reset role;
select pg_temp.as_member('01');
set role authenticated;
insert into ids (label, id) values ('club while locked', public.send_group_message('Club BBQ Sunday', 'club', null, null));
insert into ids (label, id) values ('athletes while locked', public.send_group_message('Athletes: fitness testing', 'role', 'athlete', null));
reset role;
-- A safeguarding notice to Jordan themselves.
insert into public.messages (sender_id, sender_name, body, audience, audience_label)
values (null, 'Club safeguarding', 'A notice for Jordan', 'notice', 'Jordan') returning id \gset notice_
insert into ids (label, id) values ('notice', :'notice_id');
insert into public.message_recipients (message_id, profile_id) values (pg_temp.x('notice'), pg_temp.id('31'));
select pg_temp.ok('no parent has a copy while none is linked', pg_temp.has_copy('team while locked', '41'), false);

-- An admin links Logan.
select pg_temp.as_member('01');
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('41'), pg_temp.id('31'));
select pg_temp.eq('Logan gets the team message, naming Jordan', pg_temp.copy_names('team while locked', '41'), 'Jordan Junior');
select pg_temp.eq('Logan gets the message to athletes, naming Jordan', pg_temp.copy_names('athletes while locked', '41'), 'Jordan Junior');
select pg_temp.eq('Logan keeps his own copy of the club message, naming no child', coalesce(pg_temp.copy_names('club while locked', '41'), '(own)'), '(own)');
select pg_temp.ok('Jordan had the club message', pg_temp.has_copy('club while locked', '31'), true);
select pg_temp.ok('Logan doesn''t get Jordan''s own safeguarding notice', pg_temp.has_copy('notice', '41'), false);
select pg_temp.ok('Morgan, not linked yet, has no copy of the team message', pg_temp.has_copy('team while locked', '42'), false);
select pg_temp.ok('Logan has the earlier squad question too', pg_temp.has_copy('q', '41'), true);

select pg_temp.as_member('41');
set role authenticated;
select pg_temp.ok('Logan reads the team message', pg_temp.reads('team while locked'), true);
reset role;
select pg_temp.as_member('31');
set role authenticated;
select pg_temp.ok('Jordan, unlocked, reads it too', pg_temp.reads('team while locked'), true);
reset role;

-- Linking Morgan as well: Morgan, a coach of Sample Squad, already has the
-- squad message in their own right and keeps no child named on it.
select pg_temp.as_member('01');
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('42'), pg_temp.id('31'));
select pg_temp.eq('Morgan gets the team message, naming Jordan', pg_temp.copy_names('team while locked', '42'), 'Jordan Junior');
select pg_temp.eq('Morgan''s own copy of the squad message names no child', coalesce(pg_temp.copy_names('squad msg', '42'), '(own)'), '(own)');
select pg_temp.ok('nobody is copied the same message twice',
  not exists (select message_id, profile_id from public.message_recipients group by 1, 2 having count(*) > 1), true);

-- An adult athlete's new guardian gets nothing.
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('41'), pg_temp.id('32'));
select pg_temp.ok('a guardian linked to adult Kai gets no copy naming Kai',
  exists (select 1 from public.message_recipients where profile_id = pg_temp.id('41') and pg_temp.id('32') = any (for_children)), false);
delete from public.guardianships where athlete_id = pg_temp.id('32');

-- ---------------------------------------------------------------------------
-- 5. A chat file's name
-- ---------------------------------------------------------------------------

select pg_temp.eq('a PDF named Fixtures.exe is kept as a PDF', public.chat_file_display_name('Fixtures.exe', 'application/pdf'), 'Fixtures.exe.pdf');
select pg_temp.eq('a PDF named plan.pdf keeps its name', public.chat_file_display_name('plan.pdf', 'application/pdf'), 'plan.pdf');
select pg_temp.eq('a photo named .JPEG keeps its name', public.chat_file_display_name('Team.JPEG', 'image/jpeg'), 'Team.JPEG');
select pg_temp.eq('a text file named roster.html ends .txt', public.chat_file_display_name('roster.html', 'text/plain'), 'roster.html.txt');
select pg_temp.eq('unsafe characters become _', public.chat_file_display_name('<script>x</script>.pdf', 'application/pdf'), '_script_x_script_.pdf');
select pg_temp.eq('a hidden right-to-left mark can''t disguise the kind', public.chat_file_display_name(E'invoice‮fdp.exe', 'application/pdf'), 'invoice_fdp.exe.pdf');
select pg_temp.eq('an empty name becomes file', public.chat_file_display_name('', 'application/pdf'), 'file.pdf');
select pg_temp.ok('a long name is cut to about 100 characters', length(public.chat_file_display_name(repeat('a', 300) || '.docx',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document')) <= 100, true);

-- Sent through the app's call, a name that doesn't match is fixed, one that
-- does is kept.
select pg_temp.as_member('11');
set role authenticated;
insert into storage.objects (bucket_id, name, metadata) values
  ('chat-files', pg_temp.x('staff') || '/' || pg_temp.id('11') || '/' || gen_random_uuid() || '/fixtures.pdf', '{"size": 1000, "mimetype": "application/pdf"}'),
  ('chat-files', pg_temp.x('staff') || '/' || pg_temp.id('11') || '/' || gen_random_uuid() || '/draw.pdf', '{"size": 1000, "mimetype": "application/pdf"}');
reset role;
insert into ids (label, path) select 'fixtures file', name from storage.objects where bucket_id = 'chat-files' and name like '%/fixtures.pdf';
insert into ids (label, path) select 'draw file', name from storage.objects where bucket_id = 'chat-files' and name like '%/draw.pdf';
select pg_temp.as_member('11');
set role authenticated;
insert into ids (label, id) values ('exe post', public.post_chat_files(pg_temp.x('staff'), 'Fixtures',
  jsonb_build_array(jsonb_build_object('path', (select path from ids where label = 'fixtures file'), 'name', 'Fixtures.exe'))));
insert into ids (label, id) values ('draw post', public.post_chat_files(pg_temp.x('staff'), 'Draw',
  jsonb_build_array(jsonb_build_object('path', (select path from ids where label = 'draw file'), 'name', 'Draw 2027.pdf'))));
reset role;
select pg_temp.as_member('13');
set role authenticated;
select pg_temp.eq('Emery is given the file as Fixtures.exe.pdf', (select name from public.chat_post_files(array[pg_temp.x('exe post')])), 'Fixtures.exe.pdf');
select pg_temp.eq('a matching name is kept', (select name from public.chat_post_files(array[pg_temp.x('draw post')])), 'Draw 2027.pdf');
reset role;

-- ---------------------------------------------------------------------------
-- 10. A role paused for a lapsed check gives no messages
-- ---------------------------------------------------------------------------

select pg_temp.as_member('01');
set role authenticated;
insert into ids (label, id) values
  ('to coaches', public.send_group_message('Coaches meeting', 'role', 'coach', null)),
  ('to squad', public.send_group_message('Squad training moved', 'group', null, pg_temp.id('a1'))),
  ('to team', public.send_group_message('Team photo', 'group', null, pg_temp.id('a2'))),
  ('to club', public.send_group_message('Club dinner', 'club', null, null));
reset role;
select pg_temp.ok('Drew, a coach with a lapsed check, was sent the coaches message', pg_temp.has_copy('to coaches', '12'), true);

select pg_temp.as_member('12');
set role authenticated;
select pg_temp.ok('Drew, lapsed, doesn''t read the coaches message', pg_temp.reads('to coaches'), false);
select pg_temp.ok('Drew, lapsed, doesn''t read the squad message', pg_temp.reads('to squad'), false);
select pg_temp.ok('Drew, lapsed, still reads the club message', pg_temp.reads('to club'), true);
reset role;
select pg_temp.ok('Drew, lapsed, gets no notification of the coaches message',
  public.message_push_allowed(pg_temp.x('to coaches'), pg_temp.id('12'), null), false);
select pg_temp.ok('Drew, lapsed, is notified of the club message',
  public.message_push_allowed(pg_temp.x('to club'), pg_temp.id('12'), null), true);

select pg_temp.as_member('11');
set role authenticated;
select pg_temp.ok('Casey, a coach with a current check, reads the coaches message', pg_temp.reads('to coaches'), true);
select pg_temp.ok('Casey reads the squad message', pg_temp.reads('to squad'), true);
reset role;
select pg_temp.ok('Casey is notified of the coaches message',
  public.message_push_allowed(pg_temp.x('to coaches'), pg_temp.id('11'), null), true);

-- Morgan, a coach and Jordan's parent, lapses: the coach messages go, the
-- parent's copies stay.
update public.profiles set wwcc_expires_on = public.club_today() - 1 where id = pg_temp.id('42');
select pg_temp.as_member('42');
set role authenticated;
select pg_temp.ok('Morgan, lapsed, doesn''t read the coaches message', pg_temp.reads('to coaches'), false);
select pg_temp.ok('Morgan, lapsed, still reads the squad message (Jordan is in it)', pg_temp.reads('to squad'), true);
select pg_temp.ok('Morgan, lapsed, still reads their copy of the team message', pg_temp.reads('to team'), true);
select pg_temp.ok('Morgan, lapsed, still reads the whole squad group as a parent',
  exists (select 1 from public.chat_group_posts(pg_temp.x('squad')) where id = pg_temp.x('kai squad')), true);
reset role;
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.id('42');

-- Drew renews: everything comes back, nothing was deleted.
update public.profiles set wwcc_number = coalesce(wwcc_number, 'WWC0012345'), wwcc_expires_on = public.club_today() + 400
where id = pg_temp.id('12');
select pg_temp.as_member('12');
set role authenticated;
select pg_temp.ok('Drew, renewed, reads the coaches message again', pg_temp.reads('to coaches'), true);
select pg_temp.ok('Drew, renewed, reads the squad message again', pg_temp.reads('to squad'), true);
reset role;
