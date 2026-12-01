-- Tests for 20261201400000_sender_message_archive.sql: a sender archives the
-- messages they sent, including a question with set answers, and brings them
-- back. Only the sender's own Inbox changes: recipients' copies, parents'
-- copies, answers and read receipts stay as they were, and nothing is
-- deleted. Run on a database with the migrations and seed-members.sql
-- loaded. Prints one line per check.
--
-- Sample people: admins Alex (01) and Blair (02); coaches Casey (11), Drew
-- (12, card expired) and Morgan (42, also Jordan's parent); manager Emery
-- (13); physio Finley (14); committee Indy (23); athletes Jordan (31, 14
-- years old) and Kai (32, adult); Jordan's parents Logan (41) and Morgan.
-- Sample Squad (a1): Casey, Drew, Morgan, Emery, Finley, Jordan, Kai.
-- Sample Team (a2): Casey, Jordan.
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
grant select on public.messages, public.message_recipients to authenticated;

create temp table saved (label text primary key, id uuid);
grant select, insert on saved to authenticated;
create or replace function pg_temp.s(label text) returns uuid language sql as
$$ select id from saved s where s.label = $1 $$;
-- Whether the message is in the signed-in member's Sent rows of the Inbox, or of Archived.
create or replace function pg_temp.in_sent(label text) returns boolean language sql as
$$ select exists (select 1 from public.my_sent_messages() m where m.id = pg_temp.s($1)) $$;
create or replace function pg_temp.in_archived(label text) returns boolean language sql as
$$ select exists (select 1 from public.my_archived_sent_messages() m where m.id = pg_temp.s($1)) $$;
-- Everyone's copies of a message, as one text, to show nothing about them changed.
create or replace function pg_temp.copies(label text) returns text language sql as
$$ select coalesce(string_agg(concat_ws('|', profile_id, read_at, archived_at, inbox_state, answer, answered_by, for_children), ';' order by profile_id), '')
   from public.message_recipients where message_id = pg_temp.s($1) $$;
create or replace function pg_temp.archived_rows() returns bigint language sql as
$$ select count(*) from public.message_sender_archived $$;

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('anon cannot archive what they sent', has_function_privilege('anon', 'public.archive_sent_message(uuid)', 'execute'), false);
select pg_temp.ok('anon cannot move a sent message back', has_function_privilege('anon', 'public.move_sent_message_to_inbox(uuid)', 'execute'), false);
select pg_temp.ok('anon cannot list archived sent messages', has_function_privilege('anon', 'public.my_archived_sent_messages(integer)', 'execute'), false);
select pg_temp.ok('anon cannot ask whether one is archived', has_function_privilege('anon', 'public.sent_message_archived(uuid)', 'execute'), false);
select pg_temp.ok('signed-in members can archive what they sent', has_function_privilege('authenticated', 'public.archive_sent_message(uuid)', 'execute'), true);
select pg_temp.ok('signed-in members can move it back', has_function_privilege('authenticated', 'public.move_sent_message_to_inbox(uuid)', 'execute'), true);
select pg_temp.ok('signed-in members can list it', has_function_privilege('authenticated', 'public.my_archived_sent_messages(integer)', 'execute'), true);
select pg_temp.ok('the own-message check is closed to the app', has_function_privilege('authenticated', 'public.is_own_sent_message(uuid)', 'execute'), false);
select pg_temp.ok('the archive table is closed to signed-in members', has_table_privilege('authenticated', 'public.message_sender_archived', 'select'), false);
select pg_temp.ok('nobody writes the archive table directly', has_table_privilege('authenticated', 'public.message_sender_archived', 'insert'), false);
select pg_temp.ok('the archive table is closed to anon', has_table_privilege('anon', 'public.message_sender_archived', 'select'), false);
select pg_temp.ok('row level security is on', (select relrowsecurity from pg_class where oid = 'public.message_sender_archived'::regclass), true);

-- ---------------------------------------------------------------------------
-- Messages to work with
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_member('11');
insert into saved values ('question', public.send_group_question('Extra session Friday?', 'group', array['Yes', 'No'], false, null, pg_temp.id('a1')));
insert into saved values ('bus', public.send_group_message('Bus leaves at 7', 'group', null, pg_temp.id('a1')));
select pg_temp.as_member('13');
insert into saved values ('manager', public.send_group_message('Uniforms on Saturday', 'group', null, pg_temp.id('a1')));
select pg_temp.as_member('01');
insert into saved values ('agm', public.send_group_message('AGM on Friday', 'club'));
select pg_temp.as_member('23');
insert into saved values ('committee', public.send_group_message('Raffle tickets', 'club'));
-- Kai and Logan (for Jordan) answer the question, which marks it read for both.
select pg_temp.as_member('32');
select public.mark_message_read(pg_temp.s('question'));
select public.answer_message_question(pg_temp.s('question'), 0);
select pg_temp.as_member('41');
select public.answer_message_question(pg_temp.s('question'), 1, pg_temp.id('31'));
reset role;
-- Jordan, as a team captain, asks a question too (captains send like coaches).
insert into public.team_captains (team_id, profile_id, captain_role) values (pg_temp.id('a2'), pg_temp.id('31'), 'captain');
set role authenticated;
select pg_temp.as_member('31');
insert into saved values ('captain', public.send_group_question('Team dinner after the game?', 'group', array['Coming', 'Can''t make it'], false, null, pg_temp.id('a2')));
reset role;
-- A chat group post by Casey, which lives in its group, not in Sent.
insert into public.messages (sender_id, sender_name, body, audience)
values (pg_temp.id('11'), 'Casey Coach', 'Group post', 'chat');
insert into saved select 'post', id from public.messages where body = 'Group post';
create temp table before_copies as
  select label, pg_temp.copies(label) as copies from saved where id is not null;
create temp table before_messages as select * from public.messages;
grant select on before_copies, before_messages to authenticated;

-- ---------------------------------------------------------------------------
-- The sender archives a question they sent
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_member('11');
select pg_temp.ok('Casey sees the question in Sent', pg_temp.in_sent('question'), true);
select pg_temp.ok('and it isn''t archived yet', public.sent_message_archived(pg_temp.s('question')), false);
select public.archive_sent_message(pg_temp.s('question'));
select pg_temp.ok('archived, it leaves Casey''s Inbox', pg_temp.in_sent('question'), false);
select pg_temp.ok('and shows in Casey''s Archived', pg_temp.in_archived('question'), true);
select pg_temp.ok('the open message knows it is archived', public.sent_message_archived(pg_temp.s('question')), true);
select pg_temp.ok('Archived keeps its read count', (select recipient_count > 0 and read_count = 2 from public.my_archived_sent_messages() where id = pg_temp.s('question')), true);
select pg_temp.ok('and says when it was archived', (select archived_at is not null from public.my_archived_sent_messages() where id = pg_temp.s('question')), true);
select pg_temp.ok('Casey still sees the answers', jsonb_array_length(public.message_question(pg_temp.s('question')) -> 'answers') = 2, true);
select pg_temp.ok('Casey still sees who read it', (select count(*) filter (where read_at is not null) = 2 from public.message_receipts(pg_temp.s('question'))), true);
select pg_temp.ok('Casey can still close the question', (public.message_question(pg_temp.s('question')) ->> 'can_close')::boolean, true);
select pg_temp.ok('Casey''s other message stays in the Inbox', pg_temp.in_sent('bus'), true);
reset role;
select pg_temp.ok('nobody''s copy changed', (select bool_and(pg_temp.copies(label) = copies) from before_copies), true);
select pg_temp.ok('no message changed or went', (select count(*) from before_messages b where not exists (select 1 from public.messages m where m is not distinct from b)) = 0, true);

-- The recipients see it as before.
set role authenticated;
select pg_temp.as_member('32');
select pg_temp.ok('Kai still has the question in the Inbox', exists (select 1 from public.message_recipients where message_id = pg_temp.s('question') and profile_id = pg_temp.id('32') and archived_at is null), true);
select pg_temp.ok('and still sees the answer Kai gave', (public.message_question(pg_temp.s('question')) ->> 'my_answer')::int = 0, true);
select pg_temp.as_member('31');
select pg_temp.ok('Jordan (14) still has it', exists (select 1 from public.message_recipients where message_id = pg_temp.s('question') and profile_id = pg_temp.id('31') and archived_at is null), true);
select pg_temp.as_member('41');
select pg_temp.ok('Logan''s copy for Jordan is still in the Inbox', exists (select 1 from public.message_recipients where message_id = pg_temp.s('question') and profile_id = pg_temp.id('41') and archived_at is null), true);
select pg_temp.ok('Logan doesn''t see the sender''s archive', public.sent_message_archived(pg_temp.s('question')), false);
select pg_temp.as_member('42');
select pg_temp.ok('Morgan (coach and parent) still has a copy', exists (select 1 from public.message_recipients where message_id = pg_temp.s('question') and profile_id = pg_temp.id('42') and archived_at is null), true);
-- A recipient's own archive is its own: Kai archives, Casey's archive doesn't move.
select pg_temp.as_member('32');
select public.archive_message(pg_temp.s('question'));
select pg_temp.as_member('11');
select pg_temp.ok('Kai archiving their copy leaves Casey''s archive alone', pg_temp.in_archived('question'), true);
select pg_temp.as_member('32');
select public.move_message_to_inbox(pg_temp.s('question'));

-- Archiving twice keeps the first time.
reset role;
update public.message_sender_archived set archived_at = now() - interval '1 hour' where message_id = pg_temp.s('question');
set role authenticated;
select pg_temp.as_member('11');
select public.archive_sent_message(pg_temp.s('question'));
reset role;
select pg_temp.ok('archiving again keeps the first time', (select archived_at < now() - interval '30 minutes' from public.message_sender_archived where message_id = pg_temp.s('question')), true);
select pg_temp.ok('and adds no second row', (select count(*) = 1 from public.message_sender_archived where message_id = pg_temp.s('question')), true);

-- Move to inbox.
set role authenticated;
select pg_temp.as_member('11');
select public.move_sent_message_to_inbox(pg_temp.s('question'));
select pg_temp.ok('Move to inbox brings it back to Sent', pg_temp.in_sent('question'), true);
select pg_temp.ok('and out of Archived', pg_temp.in_archived('question'), false);
select pg_temp.ok('the open message knows it is back', public.sent_message_archived(pg_temp.s('question')), false);
select public.move_sent_message_to_inbox(pg_temp.s('question'));
select pg_temp.ok('moving back twice does nothing', pg_temp.in_sent('question'), true);
select public.archive_sent_message(pg_temp.s('question'));
select pg_temp.ok('and it archives again', pg_temp.in_archived('question'), true);
reset role;

-- ---------------------------------------------------------------------------
-- Every kind of sender archives their own
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_member('13');
select public.archive_sent_message(pg_temp.s('manager'));
select pg_temp.ok('a manager archives their own', pg_temp.in_archived('manager') and not pg_temp.in_sent('manager'), true);
select pg_temp.as_member('01');
select public.archive_sent_message(pg_temp.s('agm'));
select pg_temp.ok('an admin archives their own club message', pg_temp.in_archived('agm') and not pg_temp.in_sent('agm'), true);
select pg_temp.as_member('23');
select public.archive_sent_message(pg_temp.s('committee'));
select pg_temp.ok('the committee archives their own', pg_temp.in_archived('committee') and not pg_temp.in_sent('committee'), true);
select pg_temp.as_member('31');
select public.archive_sent_message(pg_temp.s('captain'));
select pg_temp.ok('an athlete captain under 18 archives their own question', pg_temp.in_archived('captain') and not pg_temp.in_sent('captain'), true);
select public.move_sent_message_to_inbox(pg_temp.s('captain'));
select pg_temp.ok('and brings it back', pg_temp.in_sent('captain'), true);
-- Each sees only their own archive.
select pg_temp.ok('Jordan''s Archived holds nothing of Casey''s', pg_temp.in_archived('question'), false);
select pg_temp.as_member('01');
select pg_temp.ok('an admin''s Archived holds nothing of Casey''s', pg_temp.in_archived('question') or pg_temp.in_archived('manager'), false);
select pg_temp.ok('an admin can''t tell Casey archived it', public.sent_message_archived(pg_temp.s('question')), false);
reset role;

-- ---------------------------------------------------------------------------
-- Nobody archives or brings back someone else's
-- ---------------------------------------------------------------------------
select pg_temp.ok('before the attempts: 4 archived', pg_temp.archived_rows() = 4, true);
set role authenticated;
select pg_temp.as_member('32');
select public.archive_sent_message(pg_temp.s('bus'));
select public.move_sent_message_to_inbox(pg_temp.s('question'));
select pg_temp.as_member('41');
select public.archive_sent_message(pg_temp.s('bus'));
select public.move_sent_message_to_inbox(pg_temp.s('question'));
select pg_temp.as_member('31');
select public.archive_sent_message(pg_temp.s('bus'));
select pg_temp.as_member('12');
select public.archive_sent_message(pg_temp.s('bus'));
select public.move_sent_message_to_inbox(pg_temp.s('question'));
select pg_temp.as_member('42');
select public.archive_sent_message(pg_temp.s('bus'));
select pg_temp.as_member('14');
select public.archive_sent_message(pg_temp.s('bus'));
select pg_temp.as_member('13');
select public.archive_sent_message(pg_temp.s('bus'));
select public.move_sent_message_to_inbox(pg_temp.s('question'));
select pg_temp.as_member('23');
select public.move_sent_message_to_inbox(pg_temp.s('manager'));
select pg_temp.as_member('01');
select public.archive_sent_message(pg_temp.s('bus'));
select public.move_sent_message_to_inbox(pg_temp.s('question'));
select pg_temp.as_member('02');
select public.archive_sent_message(pg_temp.s('agm'));
select public.move_sent_message_to_inbox(pg_temp.s('agm'));
select pg_temp.as_member('');
select public.archive_sent_message(pg_temp.s('bus'));
select pg_temp.ok('signed out, nothing is listed', exists (select 1 from public.my_archived_sent_messages()), false);
reset role;
select pg_temp.ok('athlete, parent, child, lapsed coach, coach-parent, physio, manager, committee and admins changed nothing of anyone else''s', pg_temp.archived_rows() = 4, true);
select pg_temp.ok('Casey''s bus message is still in nobody''s archive', not exists (select 1 from public.message_sender_archived where message_id = pg_temp.s('bus')), true);
select pg_temp.ok('Casey''s question is still archived', exists (select 1 from public.message_sender_archived where message_id = pg_temp.s('question') and profile_id = pg_temp.id('11')), true);
-- No direct writes.
set role authenticated;
select pg_temp.as_member('11');
select pg_temp.fails('no direct insert', format($s$ insert into public.message_sender_archived (message_id, profile_id) values (%L, %L) $s$, pg_temp.s('bus'), pg_temp.id('11')), 'permission denied%');
select pg_temp.fails('no direct delete', $s$ delete from public.message_sender_archived $s$, 'permission denied%');
reset role;

-- ---------------------------------------------------------------------------
-- Group posts and stood-down members
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_member('11');
select public.archive_sent_message(pg_temp.s('post'));
reset role;
select pg_temp.ok('a chat group post can''t be archived from Sent', exists (select 1 from public.message_sender_archived where message_id = pg_temp.s('post')), false);

set role authenticated;
select pg_temp.as_member('01');
select public.admin_stand_down(pg_temp.id('11'), 'allegation', null);
select pg_temp.as_member('11');
select pg_temp.ok('stood down, Casey''s Archived shows nothing', exists (select 1 from public.my_archived_sent_messages()), false);
select pg_temp.ok('stood down, nothing reads as archived', public.sent_message_archived(pg_temp.s('question')), false);
select public.archive_sent_message(pg_temp.s('bus'));
select public.move_sent_message_to_inbox(pg_temp.s('question'));
reset role;
select pg_temp.ok('stood down, Casey can''t archive', exists (select 1 from public.message_sender_archived where message_id = pg_temp.s('bus')), false);
select pg_temp.ok('or bring one back', exists (select 1 from public.message_sender_archived where message_id = pg_temp.s('question')), true);
set role authenticated;
select pg_temp.as_member('01');
select public.admin_lift_stand_down(pg_temp.id('11'), 'Cleared');
select pg_temp.as_member('11');
select pg_temp.ok('once the stand-down lifts, Archived is as Casey left it', pg_temp.in_archived('question') and pg_temp.in_sent('bus'), true);

-- The limit on Archived.
select pg_temp.ok('Archived takes a page size', (select count(*) = 1 from public.my_archived_sent_messages(1)), true);
select pg_temp.ok('a silly page size still returns a page', (select count(*) = 1 from public.my_archived_sent_messages(0)), true);
reset role;
