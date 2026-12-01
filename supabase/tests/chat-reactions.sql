-- Tests for 20261201200000_chat_reactions.sql: reactions in chat groups. Run
-- on a database with the migrations and seed-members.sql loaded. Prints one
-- line per check.
--
-- The rules under test, each for every kind of member, both ways:
--   - reactions are off until an admin turns them on, and need chat groups;
--   - by default a group with a member under 18 in it has no reactions, from
--     anyone; a parent or guardian in a group doesn't count as a child;
--   - with "groups with under 18s" on, a member under 18 reacts only where
--     they may post, sees counts and their own reaction but never who
--     reacted, and their parents see the child's reactions on their copy;
--   - one reaction per member per post: another swaps it, null takes it away;
--   - only the set reactions; only posts in the member's own groups; not
--     on a hidden post; not in a closed group or one they read only;
--   - a block hides the blocked member's reactions, but not from a parent;
--   - turning reactions off hides them and deletes nothing.
--
-- Sample Squad (a1): head coach Casey (11), manager Emery (13), assistant
-- coach Morgan (42, also Jordan's parent), athletes Jordan (31, 14 years old,
-- captain of Sample Team a2) and Kai (32, adult). Jordan's parents are Logan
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

create temp table posts (label text primary key, id uuid);
create temp table grp (label text primary key, id uuid);
grant select, insert on posts, grp to authenticated;
create or replace function pg_temp.p(label text) returns uuid language sql as
$$ select id from posts where posts.label = $1 $$;
create or replace function pg_temp.g(label text) returns uuid language sql as
$$ select id from grp where grp.label = $1 $$;
create or replace function pg_temp.post(label text, grp_label text, body text) returns text language plpgsql as
$$ begin insert into posts values (label, public.post_to_chat_group(pg_temp.g(grp_label), body)); return 'posted';
   exception when others then return 'refused: ' || sqlerrm; end $$;
create or replace function pg_temp.react(post_label text, reaction text) returns text language plpgsql as
$$ begin perform public.set_chat_reaction(pg_temp.p(post_label), reaction); return 'reacted';
   exception when others then return 'refused: ' || sqlerrm; end $$;
create or replace function pg_temp.status(grp_label text) returns text language sql as
$$ select public.chat_group_reaction_status(pg_temp.g(grp_label)) $$;
-- A post's reactions as the signed-in member sees them in the group, such
-- as "heart 2*, thumbs_up 1" (* marks theirs).
create or replace function pg_temp.counts(grp_label text, post_label text) returns text language sql as
$$ select coalesce(string_agg(reaction || ' ' || reaction_count || case when mine then '*' else '' end, ', ' order by reaction_count desc, reaction), '')
   from public.chat_group_reactions(pg_temp.g(grp_label), array[pg_temp.p(post_label)]) $$;
-- Who reacted to a post, as its own page shows the signed-in member.
create or replace function pg_temp.who(post_label text) returns text language sql as
$$ select coalesce(string_agg(full_name || ':' || reaction || case when child then ' (child)' else '' end, ', ' order by full_name), '')
   from public.chat_post_reactions(pg_temp.p(post_label)) $$;
create or replace function pg_temp.stored() returns bigint language sql security definer as
$$ select count(*) from public.chat_reactions $$;
create or replace function pg_temp.features(patch jsonb) returns void language sql security definer as
$$ update public.club_settings set features = coalesce(features, '{}') || patch where id $$;

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('anon can call none of it', bool_or(has_function_privilege('anon', f, 'execute')), false)
from unnest(array['public.chat_group_reaction_status(uuid)', 'public.set_chat_reaction(uuid, text)',
  'public.chat_group_reactions(uuid, uuid[])', 'public.chat_post_reactions(uuid)']) f;
select pg_temp.ok('members can react and read reactions', bool_and(has_function_privilege('authenticated', f, 'execute')), true)
from unnest(array['public.chat_group_reaction_status(uuid)', 'public.set_chat_reaction(uuid, text)',
  'public.chat_group_reactions(uuid, uuid[])', 'public.chat_post_reactions(uuid)']) f;
select pg_temp.ok('the inner rules aren''t for the app to call', bool_or(has_function_privilege('authenticated', f, 'execute')), false)
from unnest(array['public.chat_reactions_on()', 'public.chat_group_has_minor(public.chat_groups)',
  'public.chat_reactions_allowed(public.chat_groups)', 'public.chat_reaction_post_ok(uuid)']) f;
select pg_temp.ok('members can''t read or change the reactions table', has_table_privilege('authenticated', 'public.chat_reactions', 'select')
  or has_table_privilege('authenticated', 'public.chat_reactions', 'insert') or has_table_privilege('anon', 'public.chat_reactions', 'select'), false);
select pg_temp.ok('the reactions table has row level security', (select relrowsecurity from pg_class where oid = 'public.chat_reactions'::regclass), true);

-- ---------------------------------------------------------------------------
-- Setting up: chat groups on, Jordan captain of Sample Team, a few posts
-- ---------------------------------------------------------------------------
select pg_temp.features('{"chatGroups": true}');
insert into public.team_captains (team_id, profile_id, captain_role)
values (pg_temp.id('a2'), pg_temp.id('31'), 'captain');
select pg_temp.as_member('11');
do $$ begin perform * from public.my_chat_groups(); end $$;
insert into grp select 'staff', id from public.chat_groups where kind = 'team_staff' and team_id = pg_temp.id('a1');
insert into grp select 'captains', id from public.chat_groups where kind = 'team_captains' and team_id = pg_temp.id('a2');
select pg_temp.eq('Casey posts to the staff (adults only)', pg_temp.post('staff 1', 'staff', 'Team sheet is up'), 'posted');
select pg_temp.eq('Casey posts to the captains (Jordan is 14)', pg_temp.post('captains 1', 'captains', 'Warm-up at 5:30'), 'posted');
select pg_temp.as_member('31');
select pg_temp.eq('Jordan posts to the captains', pg_temp.post('captains 2', 'captains', 'I''ll bring the cones'), 'posted');

-- ---------------------------------------------------------------------------
-- Off until an admin turns reactions on
-- ---------------------------------------------------------------------------
select pg_temp.as_member('13');
select pg_temp.eq('with the switch never set, reactions are off', pg_temp.status('staff'), 'off');
select pg_temp.eq('so Emery can''t react', pg_temp.react('staff 1', 'thumbs_up'), 'refused: Reactions are turned off for the club');
select pg_temp.features('{"chatReactions": true, "chatGroups": false}');
select pg_temp.eq('Reactions on but chat groups off: off', pg_temp.status('staff'), 'off');
select pg_temp.eq('and nobody reacts', pg_temp.react('staff 1', 'thumbs_up'), 'refused: Reactions are turned off for the club');
select pg_temp.features('{"chatGroups": true}');

-- ---------------------------------------------------------------------------
-- A group of adults
-- ---------------------------------------------------------------------------
select pg_temp.eq('Emery can react in the staff group', pg_temp.status('staff'), 'on');
select pg_temp.eq('Emery gives a thumbs up', pg_temp.react('staff 1', 'thumbs_up'), 'reacted');
select pg_temp.as_member('42');
select pg_temp.eq('Morgan gives a heart', pg_temp.react('staff 1', 'heart'), 'reacted');
select pg_temp.eq('Morgan sees both counts, the heart theirs', pg_temp.counts('staff', 'staff 1'), 'heart 1*, thumbs_up 1');
select pg_temp.as_member('11');
select pg_temp.eq('Casey, the author, sees both', pg_temp.counts('staff', 'staff 1'), 'heart 1, thumbs_up 1');
select pg_temp.eq('Casey can react to their own post', pg_temp.react('staff 1', 'thumbs_up'), 'reacted');
select pg_temp.eq('so two thumbs up', pg_temp.counts('staff', 'staff 1'), 'thumbs_up 2*, heart 1');
select pg_temp.eq('the post''s page names who reacted, for an adult', pg_temp.who('staff 1'), 'Casey Coach:thumbs_up, Emery Manager:thumbs_up, Morgan Coach-Parent:heart');
select pg_temp.as_member('13');
select pg_temp.eq('Emery swaps to a clap', pg_temp.react('staff 1', 'clap'), 'reacted');
select pg_temp.eq('one reaction each: the thumbs up became a clap', pg_temp.counts('staff', 'staff 1'), 'clap 1*, heart 1, thumbs_up 1');
select pg_temp.eq('Emery takes it away', pg_temp.react('staff 1', null), 'reacted');
select pg_temp.eq('so it''s gone', pg_temp.counts('staff', 'staff 1'), 'heart 1, thumbs_up 1');
select pg_temp.eq('taking away a reaction that isn''t there does nothing', pg_temp.react('staff 1', null), 'reacted');
select pg_temp.eq('only the set reactions', pg_temp.react('staff 1', 'poo'), 'refused: Choose one of the reactions');
select pg_temp.eq('no free text', pg_temp.react('staff 1', 'well done!'), 'refused: Choose one of the reactions');

-- Refusals for people outside the group.
select pg_temp.as_member('32');
select pg_temp.eq('Kai, not in the staff group, can''t react to its post', pg_temp.react('staff 1', 'heart'), 'refused: You can react only to posts in your groups');
select pg_temp.eq('nor see its reactions', pg_temp.counts('staff', 'staff 1'), '');
select pg_temp.eq('nor who reacted', pg_temp.who('staff 1'), '');
select pg_temp.as_member('01');
select pg_temp.eq('an admin outside the group can''t react', pg_temp.react('staff 1', 'heart'), 'refused: You can react only to posts in your groups');
select pg_temp.eq('nor read the reactions', pg_temp.counts('staff', 'staff 1'), '');
select pg_temp.as_member('');
select pg_temp.eq('signed out, nobody reacts', pg_temp.react('staff 1', 'heart'), 'refused: Only approved members can react to posts');
select pg_temp.as_member('13');
select pg_temp.fails('a club message isn''t a group post', $s$select public.set_chat_reaction(gen_random_uuid(), 'heart')$s$, '%posts in your groups%');

-- ---------------------------------------------------------------------------
-- A group with a member under 18: off by default
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.eq('Casey: off in the captains group, Jordan is under 18', pg_temp.status('captains'), 'under_18');
select pg_temp.eq('Casey can''t react there', pg_temp.react('captains 2', 'thumbs_up'), 'refused: Reactions are off in groups with members under 18');
select pg_temp.as_member('31');
select pg_temp.eq('Jordan: off too', pg_temp.status('captains'), 'under_18');
select pg_temp.eq('Jordan can''t react', pg_temp.react('captains 1', 'heart'), 'refused: Reactions are off in groups with members under 18');
-- A reaction made while it was allowed stays stored but doesn't show.
insert into public.chat_reactions (message_id, profile_id, reaction) values (pg_temp.p('captains 1'), pg_temp.id('31'), 'fire');
select pg_temp.eq('an older reaction doesn''t show to Jordan', pg_temp.counts('captains', 'captains 1'), '');
select pg_temp.as_member('11');
select pg_temp.eq('nor to Casey', pg_temp.counts('captains', 'captains 1'), '');
select pg_temp.eq('nor on the post''s page', pg_temp.who('captains 1'), '');
select pg_temp.as_member('41');
select pg_temp.eq('nor on Logan''s copy as Jordan''s parent', pg_temp.who('captains 1'), '');
delete from public.chat_reactions where message_id = pg_temp.p('captains 1');

-- Parents and guardians aren't children: an admin's group of Casey and Logan
-- (Jordan's parent) has reactions with the under-18 switch off.
select pg_temp.as_member('01');
insert into grp values ('parents', public.admin_save_chat_group(null, 'Coach and parent', '{}', '{}',
  array[pg_temp.id('11'), pg_temp.id('41')], '{}', '{}'));
select pg_temp.as_member('11');
select pg_temp.eq('Casey posts to the coach and parent group', pg_temp.post('parents 1', 'parents', 'Thanks for driving'), 'posted');
select pg_temp.as_member('41');
select pg_temp.eq('a group with a parent but no child: reactions on', pg_temp.status('parents'), 'on');
select pg_temp.eq('Logan reacts', pg_temp.react('parents 1', 'thumbs_up'), 'reacted');

-- ---------------------------------------------------------------------------
-- The club lets reactions into groups with under 18s
-- ---------------------------------------------------------------------------
select pg_temp.features('{"chatReactionsUnder18": true}');
select pg_temp.as_member('31');
select pg_temp.eq('Jordan can react in their own coach-led team group', pg_temp.status('captains'), 'on');
select pg_temp.eq('Jordan hearts Casey''s post', pg_temp.react('captains 1', 'heart'), 'reacted');
select pg_temp.eq('Jordan sees the count and their own', pg_temp.counts('captains', 'captains 1'), 'heart 1*');
select pg_temp.as_member('11');
select pg_temp.eq('Casey thumbs-ups the same post', pg_temp.react('captains 1', 'thumbs_up'), 'reacted');
select pg_temp.eq('Casey sees both counts', pg_temp.counts('captains', 'captains 1'), 'heart 1, thumbs_up 1*');
select pg_temp.eq('Casey, an adult in the group, sees who', pg_temp.who('captains 1'), 'Casey Coach:thumbs_up, Jordan Junior:heart');
select pg_temp.as_member('31');
select pg_temp.eq('Jordan sees only their own reaction by name, never who else', pg_temp.who('captains 1'), 'Jordan Junior:heart');
select pg_temp.as_member('41');
select pg_temp.eq('Logan isn''t in the group: no counts', pg_temp.counts('captains', 'captains 1'), '');
select pg_temp.eq('Logan, Jordan''s parent, sees Jordan''s reaction on their copy, and only Jordan''s', pg_temp.who('captains 1'), 'Jordan Junior:heart (child)');
select pg_temp.eq('Logan can''t react from their copy', pg_temp.react('captains 1', 'heart'), 'refused: You can react only to posts in your groups');
select pg_temp.as_member('32');
select pg_temp.eq('Kai, not in the team group, sees nothing', pg_temp.who('captains 1'), '');

-- In an admin's group a member under 18 reads only, so doesn't react.
select pg_temp.as_member('01');
insert into grp values ('mixed', public.admin_save_chat_group(null, 'Athletes and coach', '{}', '{}',
  array[pg_temp.id('11'), pg_temp.id('31'), pg_temp.id('32')], '{}', '{}'));
select pg_temp.as_member('11');
select pg_temp.eq('Casey posts to the admin''s group', pg_temp.post('mixed 1', 'mixed', 'Bus leaves at 7'), 'posted');
select pg_temp.as_member('31');
select pg_temp.eq('Jordan reads the admin''s group: reactions read only', pg_temp.status('mixed'), 'read_only');
select pg_temp.eq('Jordan can''t react there', pg_temp.react('mixed 1', 'thumbs_up'), 'refused: You can read this group but not react in it');
select pg_temp.as_member('32');
select pg_temp.eq('Kai, an adult, can', pg_temp.react('mixed 1', 'thumbs_up'), 'reacted');
select pg_temp.as_member('31');
select pg_temp.eq('Jordan sees the count', pg_temp.counts('mixed', 'mixed 1'), 'thumbs_up 1');
select pg_temp.eq('but not who', pg_temp.who('mixed 1'), '');
-- The under-18 switch off again: the mixed group loses reactions for everyone.
select pg_temp.features('{"chatReactionsUnder18": false}');
select pg_temp.as_member('32');
select pg_temp.eq('switch off: Kai''s reaction no longer shows', pg_temp.counts('mixed', 'mixed 1'), '');
select pg_temp.eq('and Kai can''t react', pg_temp.react('mixed 1', 'heart'), 'refused: Reactions are off in groups with members under 18');
select pg_temp.features('{"chatReactionsUnder18": true}');
select pg_temp.eq('switch back on: it shows again', pg_temp.counts('mixed', 'mixed 1'), 'thumbs_up 1*');

-- ---------------------------------------------------------------------------
-- Hidden posts, closed groups and blocks
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
do $$ begin perform public.remove_chat_post(pg_temp.p('captains 2')); end $$;
select pg_temp.eq('a coach can''t react to a post they hid', pg_temp.react('captains 2', 'thumbs_up'), 'refused: You can react only to posts in your groups');
select pg_temp.as_member('31');
select pg_temp.eq('nor can its author', pg_temp.react('captains 2', 'thumbs_up'), 'refused: You can react only to posts in your groups');

select pg_temp.as_member('01');
do $$ begin perform public.admin_set_chat_group_closed(pg_temp.g('mixed'), true); end $$;
select pg_temp.as_member('32');
select pg_temp.eq('closed group: read only', pg_temp.status('mixed'), 'read_only');
select pg_temp.eq('closed group: no reacting', pg_temp.react('mixed 1', 'heart'), 'refused: This group is closed. Its posts are kept, but nobody can add to it');

select pg_temp.as_member('11');
select pg_temp.fails('Casey can''t block Jordan (an adult never blocks a child)', $s$select public.block_chat_member(pg_temp.p('captains 2'))$s$, '%can''t block a member under 18%');
select pg_temp.ok('an adult can''t block Jordan, so Casey still counts Jordan''s heart', pg_temp.counts('captains', 'captains 1') like '%heart 1%', true);
select pg_temp.as_member('42');
select pg_temp.eq('Morgan posts to the staff', pg_temp.post('staff 2', 'staff', 'Physio at 6'), 'posted');
select pg_temp.as_member('13');
do $$ begin perform public.block_chat_member(pg_temp.p('staff 2')); end $$;
select pg_temp.eq('Emery blocked Morgan: Morgan''s heart drops from Emery''s count', pg_temp.counts('staff', 'staff 1'), 'thumbs_up 1');
select pg_temp.eq('and from the post''s page', pg_temp.who('staff 1'), 'Casey Coach:thumbs_up');
select pg_temp.as_member('11');
select pg_temp.eq('Casey still sees the heart', pg_temp.counts('staff', 'staff 1'), 'heart 1, thumbs_up 1*');
select pg_temp.as_member('31');
do $$ begin perform public.block_chat_member(pg_temp.p('captains 1')); end $$;
select pg_temp.eq('Jordan blocked Casey: Casey''s thumbs up drops from Jordan''s count', pg_temp.counts('captains', 'captains 1'), '');
select pg_temp.as_member('41');
select pg_temp.eq('Logan''s copy still shows Jordan''s heart', pg_temp.who('captains 1'), 'Jordan Junior:heart (child)');

-- ---------------------------------------------------------------------------
-- Turning reactions off deletes nothing
-- ---------------------------------------------------------------------------
select pg_temp.ok('reactions stored so far', pg_temp.stored() = 6, true);
select pg_temp.features('{"chatReactions": false}');
select pg_temp.as_member('11');
select pg_temp.eq('off: Casey sees no reactions', pg_temp.counts('staff', 'staff 1'), '');
select pg_temp.eq('off: nor on the post''s page', pg_temp.who('staff 1'), '');
select pg_temp.eq('off: status says so', pg_temp.status('staff'), 'off');
select pg_temp.as_member('41');
select pg_temp.eq('off: Logan''s copy shows none either', pg_temp.who('captains 1'), '');
select pg_temp.ok('off: every reaction still stored', pg_temp.stored() = 6, true);
select pg_temp.features('{"chatReactions": true}');
select pg_temp.as_member('11');
select pg_temp.eq('back on: they show again', pg_temp.counts('staff', 'staff 1'), 'heart 1, thumbs_up 1*');

-- ---------------------------------------------------------------------------
-- Thumbs down, and the club's own reaction (Matt, 1 December 2026)
-- ---------------------------------------------------------------------------
select pg_temp.ok('members can read the club reaction', has_function_privilege('authenticated', 'public.chat_club_reaction()', 'execute'), true);
select pg_temp.ok('anon can''t read or set it', has_function_privilege('anon', 'public.chat_club_reaction()', 'execute')
  or has_function_privilege('anon', 'public.admin_set_chat_club_reaction(text)', 'execute'), false);
select pg_temp.as_member('13');
do $$ begin perform public.unblock_chat_member(pg_temp.id('42')); end $$;
select pg_temp.eq('Emery gives a thumbs down', pg_temp.react('staff 1', 'thumbs_down'), 'reacted');
select pg_temp.ok('it counts', pg_temp.counts('staff', 'staff 1') like '%thumbs_down 1*%', true);
select pg_temp.ok('no club reaction chosen yet', public.chat_club_reaction() is null, true);
select pg_temp.eq('so nobody can use one', pg_temp.react('staff 1', 'club'), 'refused: The club hasn''t chosen a reaction of its own');
select pg_temp.fails('Emery, a manager, can''t choose the club reaction', $s$select public.admin_set_chat_club_reaction('⚡')$s$, '%Only admins%');
select pg_temp.as_member('11');
select pg_temp.fails('nor can Casey, a coach', $s$select public.admin_set_chat_club_reaction('⚡')$s$, '%Only admins%');
select pg_temp.as_member('01');
select pg_temp.fails('an admin can''t choose an emoji outside the list', $s$select public.admin_set_chat_club_reaction('🖕')$s$, '%Choose one of the club reactions%');
select pg_temp.fails('nor text', $s$select public.admin_set_chat_club_reaction('Go Thunder')$s$, '%Choose one of the club reactions%');
do $$ begin perform public.admin_set_chat_club_reaction('⚡'); end $$;
select pg_temp.eq('Alex chooses a lightning bolt', public.chat_club_reaction(), '⚡');
select pg_temp.as_member('13');
select pg_temp.eq('every member reads it', public.chat_club_reaction(), '⚡');
select pg_temp.eq('Emery swaps to the club reaction', pg_temp.react('staff 1', 'club'), 'reacted');
select pg_temp.ok('it counts', pg_temp.counts('staff', 'staff 1') like '%club 1*%', true);
select pg_temp.ok('and shows on the post''s page', pg_temp.who('staff 1') like '%Emery Manager:club%', true);
select pg_temp.as_member('01');
do $$ begin perform public.admin_set_chat_club_reaction(null); end $$;
select pg_temp.as_member('13');
select pg_temp.ok('club reaction taken away: it no longer shows', pg_temp.counts('staff', 'staff 1') like '%club%', false);
select pg_temp.ok('nor on the post''s page', pg_temp.who('staff 1') like '%:club%', false);
select pg_temp.ok('but it is kept', pg_temp.stored() = 7, true);
select pg_temp.as_member('01');
do $$ begin perform public.admin_set_chat_club_reaction('⚡'); end $$;
select pg_temp.as_member('13');
select pg_temp.ok('chosen again: it shows again', pg_temp.counts('staff', 'staff 1') like '%club 1*%', true);
