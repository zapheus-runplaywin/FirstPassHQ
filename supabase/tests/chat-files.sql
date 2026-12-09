-- Tests for 20261209300000_chat_files.sql: files and photos in chat groups.
-- Run on a database with the migrations and seed-members.sql loaded. Prints
-- one line per check.
--
-- The rules under test, each for every kind of member, both ways:
--   - files are off until an admin turns them on, and need chat groups; only
--     admins change the settings;
--   - only members who may post in a group upload into its folder, and only
--     into their own part of it; nothing over 10 MB, of a type not on the
--     list, not uploaded, uploaded by someone else, or already posted;
--     at most four to a post;
--   - a file reaches exactly who its post reaches: group members and parents'
--     copies; nobody outside the group;
--   - by default no files in a group with a member under 18; "see only" lets
--     adults send them there and members under 18 see but not send them;
--     "send" lets members under 18 send them where they may post;
--   - a hidden post's files go with it, but not from its author;
--   - turning files off hides them and deletes nothing;
--   - a safeguarding officer with approved message access sees the files of
--     the posts it covers, and not before;
--   - the keep period's removal lists files whose post's text went, and files
--     nobody posted once a day old.
--
-- Sample Squad (a1): head coach Casey (11, Child Safety Officer), manager
-- Emery (13, Complaints Manager), assistant coach Morgan (42, also Jordan's
-- parent), physio (14), athletes Jordan (31, 14 years old, captain of Sample
-- Team a2) and Kai (32, adult). Jordan's parents are Logan (41) and Morgan.
-- Casey coaches Sample Team too. Admin Alex (01).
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
create temp table files (label text primary key, path text);
create temp table saved (label text primary key, id uuid);
grant select, insert, update, delete on posts, grp, files, saved to authenticated;
grant select, insert, delete on storage.objects to authenticated;
create or replace function pg_temp.p(label text) returns uuid language sql as
$$ select id from posts where posts.label = $1 $$;
create or replace function pg_temp.g(label text) returns uuid language sql as
$$ select id from grp where grp.label = $1 $$;
create or replace function pg_temp.f(label text) returns text language sql as
$$ select path from files where files.label = $1 $$;
create or replace function pg_temp.status(grp_label text) returns text language sql as
$$ select public.chat_group_file_status(pg_temp.g(grp_label)) $$;
create or replace function pg_temp.post(label text, grp_label text, body text) returns text language plpgsql as
$$ begin insert into posts values (label, public.post_to_chat_group(pg_temp.g(grp_label), body)); return 'posted';
   exception when others then return 'refused: ' || sqlerrm; end $$;
-- The signed-in member uploads a file into a group's folder, as the app
-- does, through the storage policies.
create or replace function pg_temp.upload(label text, grp_label text, name text, type text, size bigint) returns text language plpgsql as
$$ declare v_path text := pg_temp.g(grp_label) || '/' || current_setting('request.jwt.claim.sub') || '/' || gen_random_uuid() || '/' || name;
   begin
     insert into storage.objects (bucket_id, name, metadata)
     values ('chat-files', v_path, jsonb_build_object('size', size, 'mimetype', type));
     insert into files values (label, v_path);
     return 'uploaded';
   exception when others then return 'refused: ' || sqlerrm; end $$;
-- Posts the given uploads to a group, with or without words.
create or replace function pg_temp.send(label text, grp_label text, body text, file_labels text[]) returns text language plpgsql as
$$ begin
     insert into posts values (label, public.post_chat_files(pg_temp.g(grp_label), body, (
       select coalesce(jsonb_agg(jsonb_build_object('path', f.path, 'name', split_part(f.path, '/', 4), 'width', 1600, 'height', 1200) order by o.n), '[]'::jsonb)
       from unnest(file_labels) with ordinality o(l, n) join files f on f.label = o.l)));
     return 'posted';
   exception when others then return 'refused: ' || sqlerrm; end $$;
-- The files of a post the signed-in member is given, by name.
create or replace function pg_temp.listed(post_label text) returns text language sql as
$$ select coalesce(string_agg(name, ', ' order by name), '') from public.chat_post_files(array[pg_temp.p(post_label)]) $$;
-- Whether the signed-in member can open a stored file (storage policies).
create or replace function pg_temp.opens(file_label text) returns boolean language sql as
$$ select exists (select 1 from storage.objects o where o.bucket_id = 'chat-files' and o.name = pg_temp.f(file_label)) $$;
create or replace function pg_temp.stored() returns bigint language sql security definer as
$$ select count(*) from public.chat_files $$;

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('anon can call none of it', bool_or(has_function_privilege('anon', f, 'execute')), false)
from unnest(array['public.chat_group_file_status(uuid)', 'public.post_chat_files(uuid, text, jsonb)',
  'public.chat_post_files(uuid[])', 'public.chat_files_settings()', 'public.admin_set_chat_files(boolean, text)',
  'public.accessed_message_files(uuid, uuid)', 'public.chat_file_visible(text)']) f;
select pg_temp.ok('members can post and read files', bool_and(has_function_privilege('authenticated', f, 'execute')), true)
from unnest(array['public.chat_group_file_status(uuid)', 'public.post_chat_files(uuid, text, jsonb)',
  'public.chat_post_files(uuid[])', 'public.chat_files_settings()']) f;
select pg_temp.ok('the inner rules aren''t for the app to call', bool_or(has_function_privilege('authenticated', f, 'execute')), false)
from unnest(array['public.chat_files_on()', 'public.chat_files_under_18()', 'public.chat_files_in_group(public.chat_groups)',
  'public.chat_files_can_send(public.chat_groups, uuid)', 'public.chat_file_message_visible(uuid)',
  'public.chat_file_open_access(uuid)', 'public.chat_file_type_ok(text)', 'public.chat_file_name_ok(text, text)']) f;
select pg_temp.ok('only the removal run lists and marks removed files', bool_or(has_function_privilege('authenticated', f, 'execute')), false)
from unnest(array['public.expired_chat_files()', 'public.mark_removed_chat_files()']) f;
select pg_temp.ok('the removal run can', bool_and(has_function_privilege('service_role', f, 'execute')), true)
from unnest(array['public.expired_chat_files()', 'public.mark_removed_chat_files()']) f;
select pg_temp.ok('members can''t read or change the files table', has_table_privilege('authenticated', 'public.chat_files', 'select')
  or has_table_privilege('authenticated', 'public.chat_files', 'insert') or has_table_privilege('anon', 'public.chat_files', 'select'), false);
select pg_temp.ok('the files table has row level security', (select relrowsecurity from pg_class where oid = 'public.chat_files'::regclass), true);
select pg_temp.ok('the bucket is private, 10 MB a file', (select not public and file_size_limit = 10485760 from storage.buckets where id = 'chat-files'), true);
select pg_temp.ok('the bucket takes the same types post_chat_files checks', (
  select bool_and(public.chat_file_type_ok(t)) and not public.chat_file_type_ok('video/mp4') and not public.chat_file_type_ok('image/gif')
  from storage.buckets b, unnest(b.allowed_mime_types) t where b.id = 'chat-files'), true);
-- Safe files only (cyber risks, Matt, 9 December 2026): photos only as the
-- JPEG the phone redraws them as, PDFs and the modern Office formats, text.
select pg_temp.eq('the bucket takes exactly these types', (
  select string_agg(t, ', ' order by t) from storage.buckets b, unnest(b.allowed_mime_types) t where b.id = 'chat-files'),
  'application/pdf, application/vnd.openxmlformats-officedocument.presentationml.presentation, '
  || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, '
  || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document, image/jpeg, text/csv, text/plain');
select pg_temp.ok(t || ' is refused', public.chat_file_type_ok(t), false)
from unnest(array['text/html', 'image/svg+xml', 'application/xhtml+xml', 'application/x-msdownload', 'application/octet-stream',
  'application/zip', 'application/x-7z-compressed', 'application/javascript', 'image/png', 'image/heic', 'image/gif',
  'application/msword', 'application/vnd.ms-excel', 'application/vnd.ms-powerpoint',
  'application/vnd.ms-word.document.macroenabled.12', 'application/vnd.ms-excel.sheet.macroenabled.12', 'audio/mpeg', '']) t;
select pg_temp.ok('a name must end in its type''s extension: ' || n || ' as ' || t, public.chat_file_name_ok('g/u/x/' || n, t), ok)
from (values
  ('court.jpg', 'image/jpeg', true), ('COURT.JPEG', 'image/jpeg', true), ('plan.pdf', 'application/pdf', true),
  ('Plan.PDF', 'application/pdf', true), ('sheet.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', true),
  ('notes.txt', 'text/plain', true), ('list.csv', 'text/csv', true),
  ('drill.html', 'application/pdf', false), ('plan.pdf.exe', 'application/pdf', false), ('logo.svg', 'image/jpeg', false),
  ('plan', 'application/pdf', false), ('notes.html', 'text/plain', false), ('sheet.xlsm', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', false),
  ('court.jpg', 'image/png', false)) v(n, t, ok);
select pg_temp.eq('the line for a post without words', public.chat_files_line(1, 0) || ' | ' || public.chat_files_line(3, 0) || ' | '
  || public.chat_files_line(0, 1) || ' | ' || public.chat_files_line(2, 1),
  'Sent a photo | Sent 3 photos | Sent a file | Sent 2 photos and a file');

-- ---------------------------------------------------------------------------
-- Setting up: chat groups on, Jordan captain of Sample Team, Sam (10, no
-- account, Logan's child) in Sample Team, both whole groups on
-- ---------------------------------------------------------------------------
update public.club_settings set features = coalesce(features, '{}') || '{"chatGroups": true}' where id;
insert into public.team_captains (team_id, profile_id, captain_role)
values (pg_temp.id('a2'), pg_temp.id('31'), 'captain');
insert into auth.users (id, email, email_confirmed_at) values (pg_temp.id('35'), null, null);
update public.profiles set status = 'approved', role = 'athlete', full_name = 'Sam Small', no_sign_in = true,
  date_of_birth = public.club_today() - interval '10 years'
where id = pg_temp.id('35');
insert into public.team_members (team_id, profile_id, team_role) values (pg_temp.id('a2'), pg_temp.id('35'), 'athlete');
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('41'), pg_temp.id('35'));
select pg_temp.as_member('01');
select public.admin_set_safeguarding(pg_temp.id('11'), pg_temp.id('13'), null, null, null, null);
select public.admin_set_team_chat_group(pg_temp.id('a1'), true);
select public.admin_set_team_chat_group(pg_temp.id('a2'), true);
select pg_temp.as_member('11');
do $$ begin perform * from public.my_chat_groups(); end $$;
insert into grp select 'staff', id from public.chat_groups where kind = 'team_staff' and team_id = pg_temp.id('a1');
insert into grp select 'captains', id from public.chat_groups where kind = 'team_captains' and team_id = pg_temp.id('a2');
insert into grp select 'squad', id from public.chat_groups where kind = 'team_all' and team_id = pg_temp.id('a1');
insert into grp select 'team', id from public.chat_groups where kind = 'team_all' and team_id = pg_temp.id('a2');
select pg_temp.ok('four groups to work with', (select count(*) = 4 and bool_and(id is not null) from grp), true);

set role authenticated;

-- ---------------------------------------------------------------------------
-- Off until an admin turns files on
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.eq('with the switch never set, files are off', pg_temp.status('staff'), 'off');
select pg_temp.eq('so Casey can''t upload', left(pg_temp.upload('off', 'staff', 'plan.pdf', 'application/pdf', 1000), 30), 'refused: new row violates row-');
select pg_temp.fails('nor post a file', format($s$ select public.post_chat_files(%L, 'Plan', '[{"path": "x"}]') $s$, pg_temp.g('staff')), 'Files and photos are turned off for the club');
select pg_temp.fails('Casey, a coach, can''t turn files on', $s$ select public.admin_set_chat_files(true, null) $s$, 'Only admins%');
select pg_temp.as_member('31');
select pg_temp.fails('nor can Jordan', $s$ select public.admin_set_chat_files(true, 'send') $s$, 'Only admins%');
select pg_temp.as_member('01');
select pg_temp.fails('an admin can''t save a made-up under-18 choice', $s$ select public.admin_set_chat_files(true, 'everyone') $s$, 'Choose what happens%');
select public.admin_set_chat_files(true, null);
select pg_temp.eq('an admin turns files on; under 18s left out by default', (select files_on || ' ' || under_18 from public.chat_files_settings()), 'true left_out');
reset role;
update public.club_settings set features = features || '{"chatGroups": false}' where id;
set role authenticated;
select pg_temp.as_member('11');
select pg_temp.eq('files on but chat groups off: off', pg_temp.status('staff'), 'off');
reset role;
update public.club_settings set features = features || '{"chatGroups": true}' where id;
set role authenticated;

-- ---------------------------------------------------------------------------
-- A group of adults
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.eq('Casey can send files in the staff group', pg_temp.status('staff'), 'send');
select pg_temp.eq('Casey uploads a photo', pg_temp.upload('photo', 'staff', 'court.jpg', 'image/jpeg', 350000), 'uploaded');
select pg_temp.eq('and a PDF', pg_temp.upload('pdf', 'staff', 'plan.pdf', 'application/pdf', 900000), 'uploaded');
select pg_temp.ok('Casey sees their own upload before posting it', pg_temp.opens('photo'), true);
select pg_temp.as_member('13');
select pg_temp.ok('nobody else does', pg_temp.opens('photo'), false);
select pg_temp.as_member('11');
select pg_temp.eq('Casey posts both with no words', pg_temp.send('staff files', 'staff', '  ', array['photo', 'pdf']), 'posted');
select pg_temp.eq('the post says what was sent', (select body from public.chat_group_posts(pg_temp.g('staff')) where id = pg_temp.p('staff files')), 'Sent a photo and a file');
select pg_temp.eq('Casey sees both files', pg_temp.listed('staff files'), 'court.jpg, plan.pdf');
select pg_temp.ok('marked as having no words of its own', (select bool_and(auto_text) from public.chat_post_files(array[pg_temp.p('staff files')])), true);
select pg_temp.ok('and keeps the photo''s size', (select width = 1600 and height = 1200 and size_bytes = 350000 from public.chat_post_files(array[pg_temp.p('staff files')]) where name = 'court.jpg'), true);
select pg_temp.ok('Casey opens the photo', pg_temp.opens('photo'), true);
select pg_temp.as_member('13');
select pg_temp.eq('Emery, in the group, sees both', pg_temp.listed('staff files'), 'court.jpg, plan.pdf');
select pg_temp.ok('and opens them', pg_temp.opens('photo') and pg_temp.opens('pdf'), true);
select pg_temp.as_member('42');
select pg_temp.ok('Morgan, in the group, opens them', pg_temp.opens('pdf'), true);
select pg_temp.as_member('32');
select pg_temp.eq('Kai, not in the staff group, is given none', pg_temp.listed('staff files'), '');
select pg_temp.ok('and can''t open them', pg_temp.opens('photo') or pg_temp.opens('pdf'), false);
select pg_temp.eq('nor upload to its folder', left(pg_temp.upload('kai staff', 'staff', 'x.pdf', 'application/pdf', 1000), 30), 'refused: new row violates row-');
select pg_temp.as_member('14');
select pg_temp.ok('the physio, not in the staff group, can''t open them', pg_temp.opens('photo'), false);
select pg_temp.as_member('31');
select pg_temp.ok('Jordan can''t open them', pg_temp.opens('photo'), false);
select pg_temp.as_member('41');
select pg_temp.ok('Logan, a parent, can''t open them', pg_temp.opens('photo'), false);
select pg_temp.as_member('01');
select pg_temp.ok('Alex, an admin not in the group, can''t open them', pg_temp.opens('photo'), false);
select pg_temp.as_member('');
select pg_temp.ok('nor can anyone signed out', pg_temp.opens('photo'), false);

-- What a post can't hold.
select pg_temp.as_member('13');
select pg_temp.eq('words with a file keep the words', (select pg_temp.upload('emery 1', 'staff', 'sheet.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 2000)
  || ' ' || pg_temp.send('emery words', 'staff', 'Sign-up sheet', array['emery 1'])), 'uploaded posted');
select pg_temp.ok('so not marked as having no words', (select bool_or(auto_text) from public.chat_post_files(array[pg_temp.p('emery words')])), false);
select pg_temp.eq('a file over 10 MB is refused', (select pg_temp.upload('big', 'staff', 'big.pdf', 'application/pdf', 10485761)
  || ' ' || pg_temp.send('big', 'staff', '', array['big'])), 'uploaded refused: Files can be up to 10 MB');
select pg_temp.eq('exactly 10 MB is fine', (select pg_temp.upload('ten', 'staff', 'ten.pdf', 'application/pdf', 10485760)
  || ' ' || pg_temp.send('ten', 'staff', '', array['ten'])), 'uploaded posted');
select pg_temp.eq('a video is refused', (select pg_temp.upload('video', 'staff', 'clip.mp4', 'video/mp4', 5000)
  || ' ' || pg_temp.send('video', 'staff', '', array['video'])), 'uploaded refused: That kind of file can''t be sent. Send a photo, PDF, Word, Excel, PowerPoint or text file');
select pg_temp.eq('a web page is refused', (select pg_temp.upload('html', 'staff', 'page.html', 'text/html', 500)
  || ' ' || pg_temp.send('html', 'staff', '', array['html'])), 'uploaded refused: That kind of file can''t be sent. Send a photo, PDF, Word, Excel, PowerPoint or text file');
select pg_temp.eq('an SVG picture is refused', (select pg_temp.upload('svg', 'staff', 'logo.svg', 'image/svg+xml', 500)
  || ' ' || pg_temp.send('svg', 'staff', '', array['svg'])), 'uploaded refused: That kind of file can''t be sent. Send a photo, PDF, Word, Excel, PowerPoint or text file');
select pg_temp.eq('an old Word file (can hold macros) is refused', (select pg_temp.upload('doc', 'staff', 'form.doc', 'application/msword', 500)
  || ' ' || pg_temp.send('doc', 'staff', '', array['doc'])), 'uploaded refused: That kind of file can''t be sent. Send a photo, PDF, Word, Excel, PowerPoint or text file');
select pg_temp.eq('a PNG that skipped the phone''s redraw is refused', (select pg_temp.upload('png', 'staff', 'shot.png', 'image/png', 500)
  || ' ' || pg_temp.send('png', 'staff', '', array['png'])), 'uploaded refused: That kind of file can''t be sent. Send a photo, PDF, Word, Excel, PowerPoint or text file');
select pg_temp.eq('a program labelled as a PDF is refused', (select pg_temp.upload('exe', 'staff', 'plan.pdf.exe', 'application/pdf', 500)
  || ' ' || pg_temp.send('exe', 'staff', '', array['exe'])), 'uploaded refused: That file''s name doesn''t match its kind. Send it again from the app');
select pg_temp.eq('a web page labelled as a PDF is refused', (select pg_temp.upload('fake', 'staff', 'drill.html', 'application/pdf', 500)
  || ' ' || pg_temp.send('fake', 'staff', '', array['fake'])), 'uploaded refused: That file''s name doesn''t match its kind. Send it again from the app');
select pg_temp.eq('five files are too many', (select pg_temp.upload('a', 'staff', 'a.jpg', 'image/jpeg', 100) || pg_temp.upload('b', 'staff', 'b.jpg', 'image/jpeg', 100)
  || pg_temp.upload('c', 'staff', 'c.jpg', 'image/jpeg', 100) || pg_temp.upload('d', 'staff', 'd.jpg', 'image/jpeg', 100)
  || pg_temp.upload('e', 'staff', 'e.jpg', 'image/jpeg', 100) || ' ' || pg_temp.send('five', 'staff', '', array['a', 'b', 'c', 'd', 'e'])),
  'uploadeduploadeduploadeduploadeduploaded refused: A post can have up to 4 photos or files');
select pg_temp.eq('four are fine', pg_temp.send('four', 'staff', '', array['a', 'b', 'c', 'd']), 'posted');
select pg_temp.eq('and say so', (select body from public.chat_group_posts(pg_temp.g('staff')) where id = pg_temp.p('four')), 'Sent 4 photos');
select pg_temp.eq('a file can''t go in two posts', pg_temp.send('again', 'staff', '', array['a']), 'refused: That file is already in a post');
select pg_temp.as_member('11');
select pg_temp.eq('Casey uploads a file', pg_temp.upload('casey 2', 'staff', 'drill.pdf', 'application/pdf', 100), 'uploaded');
select pg_temp.as_member('13');
select pg_temp.ok('Emery can''t open Casey''s file before it''s posted', pg_temp.opens('casey 2'), false);
select pg_temp.eq('nor put it in Emery''s own post', pg_temp.send('theirs', 'staff', '', array['casey 2']), 'refused: That file isn''t one you uploaded to this group');
select pg_temp.fails('a file that was never uploaded is refused', format($s$ select public.post_chat_files(%L, '', jsonb_build_array(jsonb_build_object('path', %L))) $s$,
  pg_temp.g('staff'), pg_temp.g('staff') || '/' || pg_temp.id('13') || '/' || gen_random_uuid() || '/ghost.pdf'), 'A file didn''t finish uploading%');
select pg_temp.fails('no files at all is refused', format($s$ select public.post_chat_files(%L, 'Hi', '[]') $s$, pg_temp.g('staff')), 'Choose a photo or file first');
select pg_temp.ok('a path in someone else''s part is refused', (
  select pg_temp.fails('x', format($s$ insert into storage.objects (bucket_id, name, metadata) values ('chat-files', %L, '{"size": 1}') $s$,
    pg_temp.g('staff') || '/' || pg_temp.id('11') || '/' || gen_random_uuid() || '/x.pdf'), '%row-level security%') like 'PASS%'), true);
select pg_temp.ok('a path not in a group''s shape is refused', (
  select pg_temp.fails('x', $s$ insert into storage.objects (bucket_id, name, metadata) values ('chat-files', 'loose/file.pdf', '{"size": 1}') $s$, '%row-level security%') like 'PASS%'), true);

-- Taking back what wasn't posted.
select pg_temp.as_member('11');
select pg_temp.eq('Casey uploads, then changes their mind', pg_temp.upload('changed', 'staff', 'wrong.jpg', 'image/jpeg', 100), 'uploaded');
delete from storage.objects where bucket_id = 'chat-files' and name = pg_temp.f('changed');
reset role;
select pg_temp.ok('Casey took it away', exists (select 1 from storage.objects where name = pg_temp.f('changed')), false);
set role authenticated;
select pg_temp.as_member('11');
delete from storage.objects where bucket_id = 'chat-files' and name = pg_temp.f('photo');
reset role;
select pg_temp.ok('a posted file can''t be taken away', exists (select 1 from storage.objects where name = pg_temp.f('photo')), true);
set role authenticated;
select pg_temp.as_member('11');
delete from storage.objects where bucket_id = 'chat-files' and name = pg_temp.f('e');
reset role;
select pg_temp.ok('nor can someone else''s upload (Casey, Emery''s)', exists (select 1 from storage.objects where name = pg_temp.f('e')), true);
set role authenticated;

-- ---------------------------------------------------------------------------
-- Groups with a member under 18: left out by default
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.eq('Casey: off in the captains group, Jordan is 14', pg_temp.status('captains'), 'under_18');
select pg_temp.eq('and in the whole squad group', pg_temp.status('squad'), 'under_18');
select pg_temp.eq('so Casey can''t upload there', left(pg_temp.upload('capt off', 'captains', 'x.jpg', 'image/jpeg', 100), 30), 'refused: new row violates row-');
select pg_temp.fails('nor post a file there', format($s$ select public.post_chat_files(%L, '', '[{"path": "x"}]') $s$, pg_temp.g('captains')), 'Files and photos are off in groups with members under 18');
select pg_temp.as_member('31');
select pg_temp.eq('Jordan: off too', pg_temp.status('captains'), 'under_18');

-- ---------------------------------------------------------------------------
-- "See only": adults send, under 18s see
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select public.admin_set_chat_files(null, 'see_only');
select pg_temp.eq('the admin lets under 18s see files; the switch stays on', (select files_on || ' ' || under_18 from public.chat_files_settings()), 'true see_only');
select pg_temp.as_member('11');
select pg_temp.eq('Casey can send in the captains group now', pg_temp.status('captains'), 'send');
select pg_temp.eq('Casey sends the bus timetable', (select pg_temp.upload('bus', 'captains', 'bus.pdf', 'application/pdf', 4000)
  || ' ' || pg_temp.send('capt bus', 'captains', 'Bus times', array['bus'])), 'uploaded posted');
select pg_temp.as_member('31');
select pg_temp.eq('Jordan posts there but can''t add files', pg_temp.status('captains'), 'see_under_18');
select pg_temp.eq('Jordan sees the bus timetable', pg_temp.listed('capt bus'), 'bus.pdf');
select pg_temp.ok('and opens it', pg_temp.opens('bus'), true);
select pg_temp.eq('Jordan can''t upload', left(pg_temp.upload('jordan 1', 'captains', 'me.jpg', 'image/jpeg', 100), 30), 'refused: new row violates row-');
select pg_temp.fails('nor post a file', format($s$ select public.post_chat_files(%L, '', '[{"path": "x"}]') $s$, pg_temp.g('captains')), 'Members under 18 can see files here but not send them');
select pg_temp.as_member('41');
select pg_temp.eq('Logan, Jordan''s parent, sees it on their copy', pg_temp.listed('capt bus'), 'bus.pdf');
select pg_temp.ok('and opens it', pg_temp.opens('bus'), true);
select pg_temp.as_member('42');
select pg_temp.ok('Morgan, Jordan''s other parent, opens it', pg_temp.opens('bus'), true);
select pg_temp.as_member('32');
select pg_temp.ok('Kai, not in the captains group, can''t', pg_temp.opens('bus'), false);
select pg_temp.as_member('14');
select pg_temp.ok('nor can the physio', pg_temp.opens('bus'), false);
select pg_temp.as_member('41');
select pg_temp.eq('Logan, posting for Sam (no account), posts but can''t add files', pg_temp.status('team'), 'see_under_18');
select pg_temp.fails('and is refused one', format($s$ select public.post_chat_files(%L, '', '[{"path": "x"}]') $s$, pg_temp.g('team')), 'Members under 18 can see files here but not send them');
select pg_temp.as_member('32');
select pg_temp.eq('Kai, an adult in the whole squad group, can send', pg_temp.status('squad'), 'send');
select pg_temp.eq('Kai sends a photo there', (select pg_temp.upload('kai photo', 'squad', 'team.jpg', 'image/jpeg', 300000)
  || ' ' || pg_temp.send('squad photo', 'squad', 'Team photo!', array['kai photo'])), 'uploaded posted');
select pg_temp.as_member('31');
select pg_temp.ok('Jordan opens it', pg_temp.opens('kai photo'), true);
select pg_temp.as_member('41');
select pg_temp.ok('Logan, in the whole group as a parent, opens it', pg_temp.opens('kai photo'), true);
select pg_temp.eq('Logan reads only in the squad group', pg_temp.status('squad'), 'see');

-- ---------------------------------------------------------------------------
-- "Send": under 18s send where they may post
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select public.admin_set_chat_files(null, 'send');
select pg_temp.as_member('31');
select pg_temp.eq('Jordan can send in their own team''s captains group', pg_temp.status('captains'), 'send');
select pg_temp.eq('Jordan sends a photo', (select pg_temp.upload('jordan photo', 'captains', 'cones.jpg', 'image/jpeg', 200000)
  || ' ' || pg_temp.send('jordan photo', 'captains', '', array['jordan photo'])), 'uploaded posted');
select pg_temp.as_member('41');
select pg_temp.eq('Logan sees Jordan''s photo on their copy', pg_temp.listed('jordan photo'), 'cones.jpg');
select pg_temp.ok('and opens it', pg_temp.opens('jordan photo'), true);
select pg_temp.as_member('11');
select pg_temp.ok('Casey, in the group, opens it', pg_temp.opens('jordan photo'), true);
select pg_temp.as_member('32');
select pg_temp.ok('Kai, not in the group, can''t', pg_temp.opens('jordan photo'), false);
select pg_temp.as_member('41');
select pg_temp.eq('Logan can now send for Sam, while a coach is in the group', pg_temp.status('team'), 'send');

-- ---------------------------------------------------------------------------
-- A coach hides a post: its files go with it
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select public.remove_chat_post(pg_temp.p('squad photo'));
select pg_temp.ok('Casey, who hid it, still opens its photo', pg_temp.opens('kai photo'), true);
select pg_temp.as_member('31');
select pg_temp.ok('Jordan no longer opens it', pg_temp.opens('kai photo'), false);
select pg_temp.eq('nor is given it', pg_temp.listed('squad photo'), '');
select pg_temp.as_member('41');
select pg_temp.ok('nor is Logan', pg_temp.opens('kai photo'), false);
select pg_temp.as_member('32');
select pg_temp.ok('Kai, its author, still opens it', pg_temp.opens('kai photo'), true);
select pg_temp.as_member('11');
select public.show_chat_post(pg_temp.p('squad photo'));
select pg_temp.as_member('31');
select pg_temp.ok('shown again, Jordan opens it again', pg_temp.opens('kai photo'), true);

-- ---------------------------------------------------------------------------
-- Turning files off hides them and deletes nothing
-- ---------------------------------------------------------------------------
create temp table stored_before as select pg_temp.stored() as n;
select pg_temp.as_member('01');
select public.admin_set_chat_files(false, null);
select pg_temp.as_member('13');
select pg_temp.eq('turned off, Emery is given no files', pg_temp.listed('staff files'), '');
select pg_temp.ok('and can''t open them', pg_temp.opens('pdf'), false);
select pg_temp.as_member('41');
select pg_temp.ok('nor can Logan open Jordan''s', pg_temp.opens('jordan photo'), false);
select pg_temp.ok('nothing was deleted', pg_temp.stored() = (select n from stored_before), true);
select pg_temp.as_member('01');
select public.admin_set_chat_files(true, null);
select pg_temp.eq('turned on again, the under-18 choice was kept', (select files_on || ' ' || under_18 from public.chat_files_settings()), 'true send');
select pg_temp.as_member('13');
select pg_temp.eq('and Emery is given them again', pg_temp.listed('staff files'), 'court.jpg, plan.pdf');
select pg_temp.as_member('01');
select public.admin_set_chat_files(null, 'left_out');
select pg_temp.as_member('41');
select pg_temp.ok('back to leaving out groups with under 18s, Logan can''t open Jordan''s photo', pg_temp.opens('jordan photo'), false);
select pg_temp.as_member('13');
select pg_temp.eq('the adults'' group keeps its files', pg_temp.listed('staff files'), 'court.jpg, plan.pdf');
select pg_temp.as_member('01');
select public.admin_set_chat_files(null, 'send');

-- ---------------------------------------------------------------------------
-- A safeguarding officer with approved message access
-- ---------------------------------------------------------------------------
select pg_temp.as_member('41');
insert into saved values ('concern', public.raise_concern('Something about Jordan''s posts', p_about_member_id => pg_temp.id('31')));
select pg_temp.as_member('13');
select pg_temp.ok('Emery, not in the captains group, can''t open Jordan''s photo', pg_temp.opens('jordan photo'), false);
insert into saved values ('request', public.request_message_access(
  (select id from saved where label = 'concern'), pg_temp.id('31'), 'about',
  public.club_today() - 30, public.club_today(), 'Check the photos Jordan sent'));
select pg_temp.fails('before approval, no files', format($s$ select * from public.accessed_message_files(%L, %L) $s$,
  (select id from saved where label = 'request'), pg_temp.p('jordan photo')), '%isn''t open%');
select pg_temp.ok('and still can''t open the photo', pg_temp.opens('jordan photo'), false);
select pg_temp.as_member('01');
select public.decide_message_access((select id from saved where label = 'request'), true, 'Approved to check the photos');
select pg_temp.as_member('13');
select pg_temp.eq('approved, Emery is given the files of Jordan''s post',
  (select string_agg(name, ', ') from public.accessed_message_files((select id from saved where label = 'request'), pg_temp.p('jordan photo'))), 'cones.jpg');
select pg_temp.ok('and opens the photo', pg_temp.opens('jordan photo'), true);
select pg_temp.fails('nor lists them', format($s$ select * from public.accessed_message_files(%L, %L) $s$,
  (select id from saved where label = 'request'), pg_temp.p('staff files')), '%isn''t covered%');
select pg_temp.eq('nor is Emery given them as a member', pg_temp.listed('jordan photo'), '');
select pg_temp.as_member('11');
select pg_temp.fails('Casey can''t use Emery''s request', format($s$ select * from public.accessed_message_files(%L, %L) $s$,
  (select id from saved where label = 'request'), pg_temp.p('jordan photo')), '%isn''t open%');
reset role;
update public.message_access_requests set access_expires_at = now() - interval '1 minute' where id = (select id from saved where label = 'request');
set role authenticated;
select pg_temp.as_member('13');
select pg_temp.ok('once the 24 hours are up, Emery can''t open it', pg_temp.opens('jordan photo'), false);

-- ---------------------------------------------------------------------------
-- Keep periods and tidying up
-- ---------------------------------------------------------------------------
reset role;
-- The keep period removed the text of Casey's staff post.
update public.messages set body = 'This message was removed after the club''s keep period.', body_removed_at = now()
where id = pg_temp.p('staff files');
-- A file nobody posted, two days old, and one from a minute ago.
insert into storage.objects (bucket_id, name, metadata, created_at) values
  ('chat-files', pg_temp.g('staff') || '/' || pg_temp.id('11') || '/' || gen_random_uuid() || '/old-orphan.jpg', '{"size": 1}', now() - interval '2 days'),
  ('chat-files', pg_temp.g('staff') || '/' || pg_temp.id('11') || '/' || gen_random_uuid() || '/new-orphan.jpg', '{"size": 1}', now());
select pg_temp.eq('the run lists the removed post''s files and the old unposted one',
  (select string_agg(split_part(x, '/', 4), ', ' order by split_part(x, '/', 4)) from public.expired_chat_files() x),
  'court.jpg, old-orphan.jpg, plan.pdf');
select pg_temp.eq('nothing is marked removed while the files are still stored', public.mark_removed_chat_files()::text, '0');
delete from storage.objects where name in (select x from public.expired_chat_files() x);
select pg_temp.eq('once removed from storage, both files are marked', public.mark_removed_chat_files()::text, '2');
select pg_temp.ok('their names are kept with the post', (select count(*) = 2 from public.chat_files where message_id = pg_temp.p('staff files') and removed_at is not null), true);
select pg_temp.ok('the recent unposted file is left for now', exists (select 1 from storage.objects where name like '%new-orphan.jpg'), true);
set role authenticated;
select pg_temp.as_member('11');
select pg_temp.eq('Casey is no longer given them', pg_temp.listed('staff files'), '');
select pg_temp.eq('other posts keep theirs', pg_temp.listed('emery words'), 'sheet.xlsx');
reset role;
