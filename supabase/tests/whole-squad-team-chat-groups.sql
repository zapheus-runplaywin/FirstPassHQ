-- Tests for 20261205100000_whole_squad_team_chat_groups.sql: a chat group for
-- everyone in one squad or team, which admins turn on and off one at a time.
-- Run on a database with the migrations and seed-members.sql loaded. Prints
-- one line per check.
--
-- The rules under test, each for every kind of member, both ways:
--   - only admins see the list and turn a group on or off; nothing is made
--     until they do;
--   - who is in it: the squad's or team's athletes, its coaches and managers
--     with a current check, its physios, and (unless the admin leaves them
--     out) the verified parents of its athletes under 18;
--   - parents read only, unless their child has no account, when they act
--     for the child, named "Logan Parent for Sam Small", and for a child
--     under 18 only while a coach is in the group (Matt, 5 December 2026);
--   - members under 18 post only while a coach is in it, as in the other
--     automatic groups; they never see who is in it; their parents, in the
--     group or not, read every post once;
--   - the group's coaches hide posts; members under 18 can't;
--   - the admin is told how many under 18s are in it and how many unread
--     posts its members have; turning it off hides it from everyone and
--     stops posts, keeps every post, and turning it on again brings them back;
--   - nothing is ever deleted.
--
-- Sample Squad (a1): head coach Casey (11), assistant coaches Drew (12, lapsed
-- check) and Morgan (42, also Jordan's parent), manager Emery (13), physio
-- Finley (14), athletes Jordan (31, 14 years old) and Kai (32, adult).
-- Sample Team (a2): coach Casey, athlete Jordan. Jordan's parents are Logan
-- (41) and Morgan (42). Admin Alex (01). Committee Harper (22).
-- Added here: Sam Small (35), 10, no account, in Sample Team, Logan's child.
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

create temp table posts (label text primary key, id uuid);
grant select, insert on posts to authenticated;
create or replace function pg_temp.p(label text) returns uuid language sql as
$$ select id from posts where posts.label = $1 $$;
create or replace function pg_temp.g(team text) returns uuid language sql as
$$ select id from public.chat_groups where kind = 'team_all' and team_id = pg_temp.id($1) $$;
create or replace function pg_temp.my_groups() returns text language sql as
$$ select coalesce(string_agg(name, ', ' order by name), '') from public.my_chat_groups() $$;
create temp table mine_shape as select * from public.my_chat_groups() limit 0;
create or replace function pg_temp.mine(team text) returns mine_shape language sql as
$$ select * from public.my_chat_groups() where id = pg_temp.g($1) $$;
create temp table admin_shape as select * from public.admin_team_chat_groups() limit 0;
create or replace function pg_temp.adm(team text) returns admin_shape language sql as
$$ select * from public.admin_team_chat_groups() where team_id = pg_temp.id($1) $$;
create or replace function pg_temp.people(team text) returns text language sql security definer as
$$ select coalesce(string_agg(right(x::text, 2), ',' order by x), '')
   from public.chat_group_people((select g from public.chat_groups g where g.id = pg_temp.g($1))) x $$;
create or replace function pg_temp.got(label text) returns text language sql as
$$ select coalesce(string_agg(right(profile_id::text, 2), ',' order by profile_id), '') from public.message_recipients where message_id = pg_temp.p($1) $$;
create or replace function pg_temp.copies(label text) returns text language sql as
$$ select coalesce(string_agg(right(profile_id::text, 2) || ':' || array_to_string(for_child_names, '/'), ',' order by profile_id), '')
   from public.message_recipients where message_id = pg_temp.p($1) and for_children is not null and chat_group_id is null $$;
create or replace function pg_temp.post(label text, team text, body text) returns text language plpgsql as
$$ begin insert into posts values (label, public.post_to_chat_group(pg_temp.g(team), body)); return 'posted';
   exception when others then return 'refused: ' || sqlerrm; end $$;
create or replace function pg_temp.can_read(label text, team text) returns boolean language sql as
$$ select exists (select 1 from public.chat_group_posts(pg_temp.g(team)) where id = pg_temp.p(label)) $$;

-- Sam Small, 10, has no account; Logan is their verified parent.
insert into auth.users (id, email, email_confirmed_at) values (pg_temp.id('35'), null, null);
update public.profiles set status = 'approved', role = 'athlete', full_name = 'Sam Small', no_sign_in = true,
  date_of_birth = public.club_today() - interval '10 years'
where id = pg_temp.id('35');
insert into public.team_members (team_id, profile_id, team_role) values (pg_temp.id('a2'), pg_temp.id('35'), 'athlete');
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('41'), pg_temp.id('35'));

create temp table counts_before as
select (select count(*) from public.messages) as messages, (select count(*) from public.message_recipients) as copies;
grant select on counts_before to authenticated;

update public.club_settings set features = coalesce(features, '{}') || '{"chatGroups": true}' where id;

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('anon cannot list or set squad and team groups',
  has_function_privilege('anon', 'public.admin_team_chat_groups()', 'execute')
  or has_function_privilege('anon', 'public.admin_set_team_chat_group(uuid, boolean, boolean)', 'execute'), false);
select pg_temp.ok('the inner rules aren''t for the app to call', bool_or(has_function_privilege('authenticated', f, 'execute')), false)
from unnest(array['public.chat_group_reader_only(public.chat_groups, uuid)',
  'public.chat_group_in_own_role(public.chat_groups, uuid)',
  'public.chat_group_acts_for(public.chat_groups, uuid, boolean)']) f;

select pg_temp.as_member('11');
select pg_temp.ok('Casey the coach sees no squad and team list', exists (select 1 from public.admin_team_chat_groups()), false);
select pg_temp.fails('Casey the coach can''t turn a group on',
  $$ select public.admin_set_team_chat_group(pg_temp.id('a1'), true) $$, '%Only admins%');
select pg_temp.as_member('22');
select pg_temp.fails('Harper on the committee can''t turn a group on',
  $$ select public.admin_set_team_chat_group(pg_temp.id('a1'), true) $$, '%Only admins%');
select pg_temp.as_member('41');
select pg_temp.fails('Logan the parent can''t turn a group on',
  $$ select public.admin_set_team_chat_group(pg_temp.id('a2'), true) $$, '%Only admins%');
select pg_temp.as_member('31');
select pg_temp.fails('Jordan the athlete can''t turn a group on',
  $$ select public.admin_set_team_chat_group(pg_temp.id('a1'), true) $$, '%Only admins%');
select pg_temp.ok('nothing was made by the refusals', exists (select 1 from public.chat_groups where kind = 'team_all'), false);

-- ---------------------------------------------------------------------------
-- What the admin sees before turning a group on
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.eq('Alex sees every current squad and team, squads first',
  (select string_agg(team_name, ', ') from public.admin_team_chat_groups()), 'Sample Squad, Sample Team');
select pg_temp.ok('both are off', (select bool_or(is_on) from public.admin_team_chat_groups()), false);
select pg_temp.eq('Sample Squad would have 7 people: Casey, Emery, Finley, Morgan, Jordan, Kai and Logan',
  (pg_temp.adm('a1')).member_count::text, '7');
select pg_temp.eq('one of them under 18', (pg_temp.adm('a1')).under_18_count::text, '1');
select pg_temp.eq('one there only as a parent (Logan; Morgan coaches)', (pg_temp.adm('a1')).guardian_count::text, '1');
select pg_temp.eq('two coaches (Casey, Morgan; not Drew, check lapsed)', (pg_temp.adm('a1')).coach_count::text, '2');
select pg_temp.eq('Sample Team: Casey, Jordan, Sam, Logan and Morgan', (pg_temp.adm('a2')).member_count::text, '5');
select pg_temp.eq('Sample Team has two under 18s', (pg_temp.adm('a2')).under_18_count::text, '2');
select pg_temp.ok('nothing was made by looking', exists (select 1 from public.chat_groups where kind = 'team_all'), false);

select pg_temp.fails('an archived or unknown squad can''t be turned on',
  $$ select public.admin_set_team_chat_group(gen_random_uuid(), true) $$, '%isn''t current%');
select public.admin_set_team_chat_group(pg_temp.id('a1'), true);
select public.admin_set_team_chat_group(pg_temp.id('a2'), true);
select pg_temp.ok('Sample Squad is on, turned on by Alex',
  (select is_on and turned_on_by_name = 'Alex Admin' and include_guardians from pg_temp.adm('a1')), true);
select pg_temp.eq('one group each', (select count(*)::text from public.chat_groups where kind = 'team_all'), '2');
select public.admin_set_team_chat_group(pg_temp.id('a1'), true);
select pg_temp.eq('turning it on again makes no more', (select count(*)::text from public.chat_groups where kind = 'team_all'), '2');

-- ---------------------------------------------------------------------------
-- Who is in it
-- ---------------------------------------------------------------------------
select pg_temp.eq('squad: coaches, manager, physio, athletes and Jordan''s parent Logan; not Drew (lapsed)',
  pg_temp.people('a1'), '11,13,14,31,32,41,42');
select pg_temp.eq('team: Casey, Jordan, Sam, and parents Logan and Morgan', pg_temp.people('a2'), '11,31,35,41,42');

select pg_temp.as_member('32');
select pg_temp.eq('Kai the adult athlete has the squad group', pg_temp.my_groups(), 'Sample Squad whole squad');
select pg_temp.ok('Kai can post', (pg_temp.mine('a1')).can_post, true);
select pg_temp.ok('Kai can''t hide posts', (pg_temp.mine('a1')).can_remove, false);
select pg_temp.as_member('13');
select pg_temp.ok('Emery the manager is in the squad group', (pg_temp.mine('a1')).is_member, true);
select pg_temp.as_member('14');
select pg_temp.ok('Finley the physio is in the squad group', (pg_temp.mine('a1')).is_member, true);
select pg_temp.as_member('');
update public.profiles set wwcc_expires_on = public.club_today() - 1 where id = pg_temp.id('14');
select pg_temp.eq('a physio whose check lapsed drops out of the whole group', pg_temp.people('a1'), '11,13,31,32,41,42');
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.id('14');
select pg_temp.as_member('12');
select pg_temp.ok('Drew, whose check lapsed, is not', pg_temp.mine('a1') is null, true);
select pg_temp.as_member('22');
select pg_temp.ok('Harper on the committee is not', pg_temp.mine('a1') is null, true);
select pg_temp.as_member('01');
select pg_temp.ok('Alex the admin is not, and can''t read it', pg_temp.mine('a1') is null
  and not exists (select 1 from public.chat_group_members(pg_temp.g('a1'))), true);

select pg_temp.as_member('11');
select pg_temp.ok('Casey the coach can post and hide posts', (select can_post and can_remove from pg_temp.mine('a1')), true);
select pg_temp.eq('Casey sees Logan named as Jordan''s parent',
  (select detail from public.chat_group_members(pg_temp.g('a1')) where profile_id = pg_temp.id('41')), 'Parent or guardian of Jordan Junior');
select pg_temp.eq('and Logan as acting for Sam in the team',
  (select detail from public.chat_group_members(pg_temp.g('a2')) where profile_id = pg_temp.id('41')), 'Parent or guardian of Jordan Junior, Sam Small; posts for Sam Small');

-- ---------------------------------------------------------------------------
-- Under 18s and parents
-- ---------------------------------------------------------------------------
select pg_temp.as_member('31');
select pg_temp.ok('Jordan, under 18, can post while a coach is in it', (pg_temp.mine('a1')).can_post, true);
select pg_temp.ok('Jordan can''t hide posts', (pg_temp.mine('a1')).can_remove, false);
select pg_temp.ok('Jordan doesn''t see who is in it', exists (select 1 from public.chat_group_members(pg_temp.g('a1'))), false);
select pg_temp.eq('Jordan posts', pg_temp.post('jordan', 'a1', 'Who has a spare bib?'), 'posted');
select pg_temp.eq('everyone in the squad group gets it once, Logan in the group, not as a copy',
  pg_temp.got('jordan'), '11,13,14,32,41,42');
select pg_temp.eq('no parent gets a second copy in their inbox', pg_temp.copies('jordan'), '');

select pg_temp.as_member('41');
select pg_temp.ok('Logan reads Jordan''s post in the squad group', pg_temp.can_read('jordan', 'a1'), true);
select pg_temp.eq('Logan reads only in the squad group', (pg_temp.mine('a1')).read_only_reason, 'guardian');
select pg_temp.ok('and can''t post there', (pg_temp.mine('a1')).can_post, false);
select pg_temp.eq('Logan''s post in the squad group is refused', pg_temp.post('logan squad', 'a1', 'Hello'),
  'refused: Parents and guardians read this group but don''t post in it');
select pg_temp.ok('in the team, Logan acts for Sam, who has no account', (pg_temp.mine('a2')).can_post, true);
select pg_temp.eq('Logan posts in the team for Sam', pg_temp.post('logan for sam', 'a2', 'Sam will be late'), 'posted');
select pg_temp.eq('named as acting for Sam',
  (select sender_name from public.messages where id = pg_temp.p('logan for sam')), 'Logan Parent for Sam Small');

-- Decision 4 (Matt, 5 December 2026, "Stop at 18"): from Sam's 18th
-- birthday Logan stays in the team group but reads only.
select pg_temp.as_member('');
update public.profiles set date_of_birth = public.club_today() - interval '18 years' where id = pg_temp.id('35');
select pg_temp.as_member('41');
select pg_temp.eq('Sam turns 18: Logan is still in the team group', pg_temp.people('a2'), '11,31,35,41,42');
select pg_temp.eq('but reads only', (pg_temp.mine('a2')).read_only_reason, 'guardian');
select pg_temp.eq('and can''t post for Sam once Sam is 18', pg_temp.post('logan for adult sam', 'a2', 'Hello'),
  'refused: Parents and guardians read this group but don''t post in it');
select pg_temp.eq('and is no longer named as posting for Sam',
  (select detail from public.chat_group_members(pg_temp.g('a2')) where profile_id = pg_temp.id('41')), 'Parent or guardian of Jordan Junior, Sam Small');
select pg_temp.as_member('');
update public.profiles set date_of_birth = public.club_today() - interval '18 years' + interval '1 day' where id = pg_temp.id('35');
select pg_temp.as_member('41');
select pg_temp.ok('the day before Sam turns 18, Logan still acts for Sam', (pg_temp.mine('a2')).can_post, true);

-- Matt, same day: "a parent stops acting if the child creates an account".
select pg_temp.as_member('');
update public.profiles set date_of_birth = public.club_today() - interval '10 years', no_sign_in = false where id = pg_temp.id('35');
select pg_temp.as_member('41');
select pg_temp.eq('once Sam has an account, Logan reads only', (pg_temp.mine('a2')).read_only_reason, 'guardian');
select pg_temp.eq('and can''t post for Sam', pg_temp.post('logan for sam with account', 'a2', 'Hello'),
  'refused: Parents and guardians read this group but don''t post in it');
select pg_temp.as_member('');
update public.profiles set no_sign_in = true where id = pg_temp.id('35');
select pg_temp.as_member('41');

-- Leaving parents out: Logan leaves the squad group but keeps the team group
-- (Sam has no account); Jordan's parents get copies again.
select pg_temp.as_member('01');
select public.admin_set_team_chat_group(pg_temp.id('a1'), true, false);
select public.admin_set_team_chat_group(pg_temp.id('a2'), true, false);
select pg_temp.eq('without parents, the squad group drops Logan', pg_temp.people('a1'), '11,13,14,31,32,42');
select pg_temp.eq('the team keeps Logan, acting for Sam; Morgan drops out', pg_temp.people('a2'), '11,31,35,41');
select pg_temp.as_member('32');
select pg_temp.eq('Kai posts', pg_temp.post('kai', 'a1', 'Training moved to 6'), 'posted');
select pg_temp.eq('Logan gets a copy in their inbox naming Jordan', pg_temp.copies('kai'), '41:Jordan Junior');
select pg_temp.as_member('01');
select public.admin_set_team_chat_group(pg_temp.id('a1'), true, true);

-- Without a coach, under 18s and parents acting for one read only.
select pg_temp.as_member('11');
select pg_temp.eq('Casey posts in the team', pg_temp.post('casey team', 'a2', 'Bus at 7'), 'posted');
update public.profiles set stood_down_at = now() where id = pg_temp.id('11');
select pg_temp.as_member('31');
select pg_temp.eq('with Casey stood down, Jordan reads only in the team', (pg_temp.mine('a2')).read_only_reason, 'under_18');
select pg_temp.as_member('41');
select pg_temp.eq('and Logan can''t post for Sam', pg_temp.post('no coach', 'a2', 'Hello'),
  'refused: You can post for your child here only while a coach is in the group');
update public.profiles set stood_down_at = null where id = pg_temp.id('11');

-- A child with no verified parent has their groups hidden.
update public.profiles set verified_at = null where id in (pg_temp.id('41'), pg_temp.id('42'));
select pg_temp.as_member('31');
select pg_temp.eq('with no verified parent, Jordan has no groups', pg_temp.my_groups(), '');
select pg_temp.eq('an unverified parent isn''t in the squad group', pg_temp.people('a1'), '11,13,14,31,32,42');
update public.profiles set verified_at = now() where id in (pg_temp.id('41'), pg_temp.id('42'));

-- Coaches hide posts.
select pg_temp.as_member('11');
select public.remove_chat_post(pg_temp.p('jordan'));
select pg_temp.as_member('32');
select pg_temp.ok('the hidden post is gone for Kai', pg_temp.can_read('jordan', 'a1'), false);
select pg_temp.as_member('41');
select pg_temp.ok('Logan, the author''s parent, still sees it', pg_temp.can_read('jordan', 'a1'), true);

-- Reactions, where the admin lets them into groups with under 18s: a parent
-- who reads only can't react; acting for a child with no account, they can.
update public.club_settings set features = features || '{"chatReactions": true, "chatReactionsUnder18": true}' where id;
select pg_temp.as_member('41');
select pg_temp.eq('Logan can''t react in the squad group', public.chat_group_reaction_status(pg_temp.g('a1')), 'read_only');
select pg_temp.eq('Logan can react in the team, for Sam', public.chat_group_reaction_status(pg_temp.g('a2')), 'on');
select pg_temp.fails('a reaction from Logan in the squad group is refused',
  $$ select public.set_chat_reaction(pg_temp.p('kai'), 'heart') $$, '%react%');
update public.club_settings set features = features - 'chatReactions' - 'chatReactionsUnder18' where id;

-- ---------------------------------------------------------------------------
-- Turning a group off
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.ok('the admin is told the squad group has unread posts, and for how many people',
  (select unread_posts > 0 and unread_people > 0 from pg_temp.adm('a1')), true);
select pg_temp.eq('Sample Squad has two posts', (pg_temp.adm('a1')).post_count::text, '2');
select public.admin_set_team_chat_group(pg_temp.id('a1'), false);
select pg_temp.ok('the squad group is off', (pg_temp.adm('a1')).is_on, false);
select pg_temp.eq('off, nobody is in it', pg_temp.people('a1'), '');

select pg_temp.as_member('32');
select pg_temp.ok('Kai no longer has it', pg_temp.mine('a1') is null, true);
select pg_temp.ok('and can''t read its posts', pg_temp.can_read('kai', 'a1'), false);
select pg_temp.as_member('13');
select pg_temp.ok('Emery can''t open Kai''s post on its own either', public.is_message_recipient(pg_temp.p('kai')), false);
select pg_temp.eq('or post', pg_temp.post('off', 'a1', 'Hello'),
  'refused: An admin turned this group off. Its posts are kept, but nobody can add to it');
select pg_temp.as_member('41');
select pg_temp.ok('a parent''s inbox copy of an earlier post stays', public.is_message_recipient(pg_temp.p('kai')), true);
select pg_temp.as_member('31');
select pg_temp.ok('Jordan still has the team group', (pg_temp.mine('a2')).is_member, true);

select pg_temp.as_member('01');
select pg_temp.ok('its posts are kept', (select count(*) = 2 from public.messages where chat_group_id = pg_temp.g('a1')), true);
select public.admin_set_team_chat_group(pg_temp.id('a1'), true);
select pg_temp.as_member('32');
select pg_temp.ok('turned on again, Kai reads the earlier posts', pg_temp.can_read('kai', 'a1'), true);

-- The other automatic groups are unchanged.
select pg_temp.as_member('11');
select pg_temp.eq('Casey''s groups: the staff ones and both whole groups',
  pg_temp.my_groups(),
  'Sample Squad coaches and managers, Sample Squad coaches and physios, Sample Squad whole squad, Sample Team whole team');

-- Archived squads drop out of the list.
select pg_temp.as_member('');
update public.teams set archived = true where id = pg_temp.id('a2');
select pg_temp.as_member('01');
select pg_temp.eq('an archived team leaves the admin''s list',
  (select string_agg(team_name, ', ') from public.admin_team_chat_groups()), 'Sample Squad');
select pg_temp.eq('and its group has nobody in it', pg_temp.people('a2'), '');
select pg_temp.fails('and can''t be turned on or off', $$ select public.admin_set_team_chat_group(pg_temp.id('a2'), false) $$, '%isn''t current%');
select pg_temp.as_member('');
update public.teams set archived = false where id = pg_temp.id('a2');

-- ---------------------------------------------------------------------------
-- Nothing is ever deleted
-- ---------------------------------------------------------------------------
select pg_temp.ok('no message or copy went: only new posts were added',
  (select count(*) from public.messages) = (select messages from counts_before) + 4
  and (select count(*) from public.message_recipients) >= (select copies from counts_before), true);

-- The faster my_chat_groups and my_chat_group give the same answers here.
\ir setup/same-chat-groups.sql
