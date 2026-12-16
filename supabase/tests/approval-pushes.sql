-- Tests for 20261217000000_approval_pushes.sql: a member waiting for approval
-- registers their phone, and is told "You're approved" when an admin approves
-- them (PUSH-9). The quiet hours hold it until 7 am; a child locked out until
-- a verified parent or guardian is linked is told once unlocked; someone who
-- opens the app approved first isn't told. Run on a fresh database with the
-- migrations and seed-members.sql loaded. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.is(label text, actual text, expected text) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual, 'null') || ')' $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;

-- Keep what would go to Expo, instead of sending it.
create table net.sent (id serial, body jsonb);
create or replace function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb,
  headers jsonb default '{}'::jsonb, timeout_milliseconds int default 1000)
returns bigint language sql as $$ insert into net.sent (body) values (body) returning id::bigint $$;
create or replace function pg_temp.messages() returns setof jsonb language sql as
$$ select m from net.sent s, jsonb_array_elements(s.body) m $$;
-- The members sent a message so far, as a sorted list of member numbers.
create or replace function pg_temp.sent_to() returns text language sql as
$$ select coalesce(string_agg(right(t.profile_id::text, 2), ',' order by t.profile_id::text), '')
   from pg_temp.messages() m join public.push_tokens t on t.token = m->>'to' $$;

-- Approving reads the clock itself, so the tests move the club instead: to a
-- time zone where it is midday right now (not quiet hours), or midnight.
create or replace function pg_temp.club_hour_is(h int) returns void language sql as
$$ update public.club_settings set timezone = (
     select case when o = 0 then 'Etc/GMT' when o <= 14 then 'Etc/GMT-' || o else 'Etc/GMT+' || (24 - o) end
     from (select ((h - extract(hour from now() at time zone 'UTC')::int) % 24 + 24) % 24 as o) x)
   where id $$;

-- Waiting for approval: Quinn (an adult), Riley (no phone), Sasha (approved
-- late at night), Taylor (14, no parent linked yet), Uma (rejected later).
insert into auth.users (id, email, email_confirmed_at) values
  (pg_temp.id('91'), 'quinn@example.test', now()),
  (pg_temp.id('92'), 'riley@example.test', now()),
  (pg_temp.id('93'), 'sasha@example.test', now()),
  (pg_temp.id('94'), 'taylor@example.test', now()),
  (pg_temp.id('95'), 'uma@example.test', now()),
  (pg_temp.id('96'), 'val@example.test', now());
update public.profiles set full_name = 'Quinn', role = 'athlete', date_of_birth = public.club_today() - interval '30 years' where id = pg_temp.id('91');
update public.profiles set full_name = 'Riley', role = 'athlete', date_of_birth = public.club_today() - interval '30 years' where id = pg_temp.id('92');
update public.profiles set full_name = 'Sasha', role = 'athlete', date_of_birth = public.club_today() - interval '30 years' where id = pg_temp.id('93');
update public.profiles set full_name = 'Taylor', role = 'athlete', date_of_birth = public.club_today() - interval '14 years' where id = pg_temp.id('94');
update public.profiles set full_name = 'Uma', role = 'athlete', date_of_birth = public.club_today() - interval '30 years' where id = pg_temp.id('95');
update public.profiles set full_name = 'Val', role = 'athlete', date_of_birth = public.club_today() - interval '30 years' where id = pg_temp.id('96');
update public.club_settings set club_name = 'Thunder Netball' where id;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members cannot run the approval job', has_function_privilege('authenticated', 'public.send_approval_pushes(timestamptz)', 'execute'), false);
select pg_temp.ok('anon cannot run the approval job', has_function_privilege('anon', 'public.send_approval_pushes(timestamptz)', 'execute'), false);
select pg_temp.ok('members cannot call the trigger function', has_function_privilege('authenticated', 'public.note_member_approved()', 'execute'), false);
select pg_temp.ok('members have no direct access to who is waiting to be told', has_table_privilege('authenticated', 'public.approval_notices', 'select,insert,update,delete'), false);
select pg_temp.ok('signed-out visitors have none either', has_table_privilege('anon', 'public.approval_notices', 'select'), false);
select pg_temp.ok('members can still register a phone', has_function_privilege('authenticated', 'public.register_push_device(text, text, text)', 'execute'), true);
select pg_temp.ok('signed-out visitors cannot', has_function_privilege('anon', 'public.register_push_device(text, text, text)', 'execute'), false);

-- ---------------------------------------------------------------------------
-- Waiting members register their phones, and get nothing else
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_member('91');
select pg_temp.works('Quinn, waiting, registers a phone', $q$ select public.register_push_device('ExponentPushToken[quinn]', 'ios', 'THUNDER') $q$);
select pg_temp.as_member('93');
select pg_temp.works('Sasha, waiting, registers a phone', $q$ select public.register_push_device('ExponentPushToken[sasha]', 'ios', 'THUNDER') $q$);
select pg_temp.as_member('94');
select pg_temp.works('Taylor, waiting, registers a phone', $q$ select public.register_push_device('ExponentPushToken[taylor]', 'android', 'THUNDER') $q$);
select pg_temp.as_member('95');
select pg_temp.works('Uma, waiting, registers a phone', $q$ select public.register_push_device('ExponentPushToken[uma]', 'ios', 'THUNDER') $q$);
select pg_temp.as_member('96');
select pg_temp.works('Val, waiting, registers a phone', $q$ select public.register_push_device('ExponentPushToken[val]', 'ios', 'THUNDER') $q$);
reset role;
select pg_temp.ok('a waiting member notes no approval by registering', (select count(*) = 0 from public.approval_notices), true);

select pg_temp.club_hour_is(12);
select public.send_todo_pushes();
select public.send_approval_pushes();
select pg_temp.is('waiting members get no to-do or approval notifications', pg_temp.sent_to(), '');
delete from net.sent;

-- ---------------------------------------------------------------------------
-- Approved at midday: told at once
-- ---------------------------------------------------------------------------
update public.profiles set status = 'approved' where id = pg_temp.id('91');
select pg_temp.is('Quinn is told at once, and nobody else', pg_temp.sent_to(), '91');
select pg_temp.is('it says they''re approved', (select string_agg(m->>'title', ',') from pg_temp.messages() m), 'You''re approved');
select pg_temp.is('it names the club and nothing else', (select string_agg(m->>'body', ',') from pg_temp.messages() m), 'Welcome to Thunder Netball. Open the app to get started.');
select pg_temp.ok('it opens the app, in the club it came from, and says what it is',
  (select bool_and(m->'data' = '{"kind": "approved", "href": "/", "club": "THUNDER"}'::jsonb) from pg_temp.messages() m), true);
select pg_temp.ok('Quinn''s notice is marked told', (select notified_at is not null from public.approval_notices where profile_id = pg_temp.id('91')), true);
delete from net.sent;
select public.send_approval_pushes();
select pg_temp.is('the job doesn''t tell Quinn twice', pg_temp.sent_to(), '');

-- Saving Quinn again, still approved, notes nothing new.
update public.profiles set status = 'approved', full_name = 'Quinn A' where id = pg_temp.id('91');
select pg_temp.is('saving an approved member again sends nothing', pg_temp.sent_to(), '');

-- Riley has no phone registered (an older app): nothing to note or send.
update public.profiles set status = 'approved' where id = pg_temp.id('92');
select pg_temp.ok('Riley, with no phone, isn''t noted', (select count(*) = 0 from public.approval_notices where profile_id = pg_temp.id('92')), true);
select pg_temp.is('nobody is sent anything for Riley', pg_temp.sent_to(), '');

-- ---------------------------------------------------------------------------
-- The quiet hours: approved at midnight, told at 7 am
-- ---------------------------------------------------------------------------
select pg_temp.club_hour_is(0);
update public.profiles set status = 'approved' where id = pg_temp.id('93');
update public.profiles set status = 'approved' where id = pg_temp.id('96');
select pg_temp.is('approved at midnight: nothing is sent', pg_temp.sent_to(), '');
select pg_temp.ok('Sasha''s notice is held', (select notified_at is null from public.approval_notices where profile_id = pg_temp.id('93')), true);

-- Val opens the app before 7 am, approved: they know already.
set role authenticated;
select pg_temp.as_member('96');
select pg_temp.works('Val opens the app approved', $q$ select public.register_push_device('ExponentPushToken[val]', 'ios', 'THUNDER') $q$);
reset role;
select pg_temp.ok('Val''s notice is marked done', (select notified_at is not null from public.approval_notices where profile_id = pg_temp.id('96')), true);

select pg_temp.club_hour_is(7);
select pg_temp.ok('at 7 am the job tells one person', public.send_approval_pushes() = 1, true);
select pg_temp.is('Sasha is told at 7 am, not Val, who opened the app', pg_temp.sent_to(), '93');
delete from net.sent;
select pg_temp.club_hour_is(12);

-- ---------------------------------------------------------------------------
-- A child is told once a verified parent or guardian unlocks them
-- ---------------------------------------------------------------------------
update public.profiles set status = 'approved' where id = pg_temp.id('94');
select pg_temp.is('Taylor, 14 with no parent linked, is locked out: not told yet', pg_temp.sent_to(), '');
select pg_temp.ok('Taylor''s notice waits', (select notified_at is null from public.approval_notices where profile_id = pg_temp.id('94')), true);
-- Opening the app while locked out doesn't count as knowing.
set role authenticated;
select pg_temp.as_member('94');
select public.register_push_device('ExponentPushToken[taylor]', 'android', 'THUNDER');
reset role;
select pg_temp.ok('opening the app while locked out doesn''t mark it done', (select notified_at is null from public.approval_notices where profile_id = pg_temp.id('94')), true);
select public.send_approval_pushes();
select pg_temp.is('the job still tells nobody while Taylor is locked out', pg_temp.sent_to(), '');
-- Logan, a verified parent, is linked.
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('41'), pg_temp.id('94'));
select pg_temp.ok('the job tells one person', public.send_approval_pushes() = 1, true);
select pg_temp.is('Taylor is told once Logan is linked', pg_temp.sent_to(), '94');
delete from net.sent;

-- ---------------------------------------------------------------------------
-- Forgotten: rejected before it went, or 30 days old
-- ---------------------------------------------------------------------------
select pg_temp.club_hour_is(0);
update public.profiles set status = 'approved' where id = pg_temp.id('95');
update public.profiles set status = 'rejected' where id = pg_temp.id('95');
select pg_temp.club_hour_is(12);
select public.send_approval_pushes();
select pg_temp.is('Uma, rejected before 7 am, isn''t told', pg_temp.sent_to(), '');
select pg_temp.ok('and her notice is gone', (select count(*) = 0 from public.approval_notices where profile_id = pg_temp.id('95')), true);
-- Approved again, after the rejection: told this time.
update public.profiles set status = 'approved' where id = pg_temp.id('95');
select pg_temp.is('approved again later, Uma is told', pg_temp.sent_to(), '95');
delete from net.sent;

update public.approval_notices set notified_at = null, approved_at = now() - interval '31 days' where profile_id = pg_temp.id('91');
select public.send_approval_pushes();
select pg_temp.is('a notice waiting more than 30 days is never sent', pg_temp.sent_to(), '');
select pg_temp.ok('and it is forgotten', (select count(*) = 0 from public.approval_notices where profile_id = pg_temp.id('91')), true);

-- Deleting a member takes their notice with them.
delete from auth.users where id = pg_temp.id('93');
select pg_temp.ok('a deleted member''s notice goes with them', (select count(*) = 0 from public.approval_notices where profile_id = pg_temp.id('93')), true);
