-- Tests for 20261201100000_admin_own_check_and_roles.sql. Run on a fresh
-- database with the migrations and seed-members.sql loaded. Prints one line
-- per check.
--
-- An admin's own Working With Children Check is another admin's to-do, the
-- admin is asked to add their own card, and admins don't change their own
-- roles (Matt, 1 December 2026).
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', pg_temp.id(n)::text, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails_with(label text, statement text, words text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then
     return case when position(words in sqlerrm) > 0 then 'PASS ' else 'FAIL ' end || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.has_todo(n text, key_prefix text) returns boolean language sql as
$$ select exists (select 1 from public.member_todos(pg_temp.id(n)) m where m.todo_key like key_prefix || '%') $$;
create or replace function pg_temp.todo_count(n text, key_prefix text) returns int language sql as
$$ select count(*)::int from public.member_todos(pg_temp.id(n)) m where m.todo_key like key_prefix || '%' $$;
-- A card-problem count from admin_safety_todos as member n.
create or replace function pg_temp.missing_as(n text) returns int language plpgsql as
$$ declare v int; begin perform pg_temp.as_member(n);
   select wwcc_missing into v from public.admin_safety_todos(); return v; end $$;
create or replace function pg_temp.people_as(n text) returns int language plpgsql as
$$ declare v int; begin perform pg_temp.as_member(n);
   select wwcc_people into v from public.admin_safety_todos(); return v; end $$;
create or replace function pg_temp.expiring_as(n text) returns int language plpgsql as
$$ declare v int; begin perform pg_temp.as_member(n);
   select wwcc_expiring into v from public.admin_safety_todos(); return v; end $$;
create or replace function pg_temp.admins() returns int language sql as
$$ select count(*)::int from public.profiles
   where status = 'approved' and 'admin' = any (public.roles_of(role, extra_roles)) $$;

-- 01 Alex Admin has a current card. 02 Blair Admin has none. 11 Casey Coach
-- has a current card, 12 Drew Lapsed's card expired yesterday. 23 is an
-- exempt treasurer.

-- ---------------------------------------------------------------------------
-- 1. The admin's own check isn't on their admin to-do list
-- ---------------------------------------------------------------------------

-- Alex's card is validated and registered, so only Blair's needs sorting out.
update public.profiles set wwcc_validated_at = now(), wwcc_unit_linked_at = now() where id = pg_temp.id('01');
select pg_temp.ok('Alex counts Blair''s missing card', pg_temp.missing_as('01') = pg_temp.missing_as('02') + 1, true);
select pg_temp.ok('Blair doesn''t count their own missing card', pg_temp.missing_as('02') = pg_temp.missing_as('01') - 1, true);
select pg_temp.ok('people to sort out: Blair is one fewer than Alex', pg_temp.people_as('02') = pg_temp.people_as('01') - 1, true);
select pg_temp.ok('a coach sees no counts', pg_temp.missing_as('11') = 0, true);
-- Alex's own card expiring soon is Blair's to-do, not Alex's.
update public.profiles set wwcc_expires_on = public.club_today() + 20 where id = pg_temp.id('01');
select pg_temp.ok('Alex''s expiring card is not on Alex''s list', pg_temp.expiring_as('01') = 0, true);
select pg_temp.ok('Alex''s expiring card is on Blair''s list', pg_temp.expiring_as('02') = 1, true);
select pg_temp.ok('push: Alex is asked to send the renewed card', pg_temp.has_todo('01', 'wwcc-renew:'), true);
select pg_temp.ok('push: and not also to add one', pg_temp.has_todo('01', 'wwcc-send-admin:'), false);
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.id('01');

-- ---------------------------------------------------------------------------
-- 2 and 3. The admin is asked for their own card, and sends it in
-- ---------------------------------------------------------------------------

select pg_temp.ok('push: Blair (admin, no card) is asked to add their card', pg_temp.has_todo('02', 'wwcc-send-admin:'), true);
select pg_temp.ok('push: it opens the card screen',
  (select href = '/wwcc' and title = 'Add your Working With Children Check' from public.member_todos(pg_temp.id('02')) where todo_key like 'wwcc-send-admin:%'), true);
select pg_temp.ok('push: Alex (admin, current card) is not', pg_temp.has_todo('01', 'wwcc-send'), false);
select pg_temp.ok('push: the paused coach still gets the paused item, once', pg_temp.todo_count('12', 'wwcc-send') = 1 and pg_temp.has_todo('12', 'wwcc-send:'), true);
select pg_temp.ok('push: a coach with a current card is asked nothing', pg_temp.has_todo('11', 'wwcc-'), false);
select pg_temp.ok('push: an exempt treasurer is asked nothing', pg_temp.has_todo('23', 'wwcc-'), false);

select pg_temp.as_member('02');
select pg_temp.works('Blair (admin only) sends in their own card',
  $s$ select public.submit_my_wwcc('WWC2002', public.club_today() + 700, 'Blair Admin') $s$);
select pg_temp.ok('Blair sees it waiting', (select status = 'waiting' from public.my_wwcc_submission()), true);
select pg_temp.ok('Blair doesn''t see their own card in the cards to check', not exists (select 1 from public.admin_wwcc_submissions()), true);
select pg_temp.ok('push: Blair isn''t asked to check their own card', pg_temp.has_todo('02', 'wwcc-sent:'), false);
select pg_temp.ok('push: nor to add it again while it waits', pg_temp.has_todo('02', 'wwcc-send'), false);
select pg_temp.fails_with('Blair can''t accept their own card',
  $s$ select public.admin_accept_wwcc_submission((select id from public.wwcc_submissions where profile_id = pg_temp.id('02') and status = 'waiting'), 'Blair Admin', 'online', true) $s$,
  '');
select pg_temp.as_member('01');
select pg_temp.ok('Alex sees Blair''s card to check', (select count(*) = 1 and bool_and(member_name = 'Blair Admin') from public.admin_wwcc_submissions()), true);
select pg_temp.ok('push: Alex is asked to check it', pg_temp.has_todo('01', 'wwcc-sent:'), true);
select pg_temp.as_member('11');
select pg_temp.ok('a coach still sees no cards to check', not exists (select 1 from public.admin_wwcc_submissions()), true);

-- Sent back: the existing "send again" item, not a second one.
select pg_temp.as_member('01');
select pg_temp.works('Alex sends it back',
  $s$ select public.admin_return_wwcc_submission((select id from public.wwcc_submissions where profile_id = pg_temp.id('02') and status = 'waiting'), 'The expiry is wrong') $s$);
select pg_temp.ok('push: Blair is asked to send it again', pg_temp.has_todo('02', 'wwcc-send-again:'), true);
select pg_temp.ok('push: and only that', pg_temp.todo_count('02', 'wwcc-send') = 1, true);

-- Accepted: nothing left for Blair.
select pg_temp.as_member('02');
select pg_temp.works('Blair sends it again', $s$ select public.submit_my_wwcc('WWC2002', public.club_today() + 600, 'Blair Admin') $s$);
select pg_temp.as_member('01');
select pg_temp.works('Alex accepts it',
  $s$ select public.admin_accept_wwcc_submission((select id from public.wwcc_submissions where profile_id = pg_temp.id('02') and status = 'waiting'), 'Blair Admin', 'online', true) $s$);
select pg_temp.ok('push: Blair has no card to-do now', pg_temp.has_todo('02', 'wwcc-'), false);

-- An admin whose card expired is asked again; an exempt admin is not.
update public.profiles set wwcc_expires_on = public.club_today() - 1 where id = pg_temp.id('02');
select pg_temp.ok('push: an admin whose card expired is asked for a new one', pg_temp.has_todo('02', 'wwcc-send-admin:'), true);
update public.profiles set wwcc_exempt_reason = 'Office only' where id = pg_temp.id('02');
select pg_temp.ok('push: an exempt admin is not', pg_temp.has_todo('02', 'wwcc-send-admin:'), false);
update public.profiles set wwcc_exempt_reason = null, wwcc_expires_on = public.club_today() + 600 where id = pg_temp.id('02');

-- An admin who also coaches with no card: their paused coach role asks once.
update public.profiles set extra_roles = '{coach}', wwcc_number = null, wwcc_expires_on = null where id = pg_temp.id('02');
select pg_temp.ok('push: an admin and paused coach is asked once', pg_temp.todo_count('02', 'wwcc-send') = 1, true);
update public.profiles set extra_roles = '{}', wwcc_number = 'WWC2002', wwcc_expires_on = public.club_today() + 600 where id = pg_temp.id('02');

-- Check applications to confirm: not the admin's own.
create or replace function pg_temp.receipt(n text) returns text language plpgsql as
$$ declare v_name text := pg_temp.id(n)::text || '/' || gen_random_uuid() || '.pdf';
   begin
     insert into storage.objects (bucket_id, name, metadata)
     values ('wwcc-receipts', v_name, '{"mimetype": "application/pdf"}');
     return v_name;
   end $$;
update public.profiles set wwcc_number = null, wwcc_expires_on = null where id = pg_temp.id('02');
select pg_temp.as_member('01');
select pg_temp.works('Alex records Blair''s lodged application',
  $s$ select public.admin_record_wwcc_application(pg_temp.id('02'), 'APL 02', public.club_today() - 3, 'new', pg_temp.receipt('02'), 'receipt.pdf') $s$);
update public.wwcc_applications set declared_at = now(), recorded_at = now() - interval '31 days' where profile_id = pg_temp.id('02');
select pg_temp.ok('push: Alex is asked to confirm it', pg_temp.has_todo('01', 'wwcc-applications:'), true);
select pg_temp.ok('push: Alex''s item counts one',
  (select title = 'Confirm 1 check application is still being assessed' from public.member_todos(pg_temp.id('01')) where todo_key like 'wwcc-applications:%'), true);
select pg_temp.ok('push: Blair isn''t asked to confirm their own', pg_temp.has_todo('02', 'wwcc-applications:'), false);
select pg_temp.ok('push: the application counts, so Blair isn''t asked for a card', pg_temp.has_todo('02', 'wwcc-send-admin:'), false);
select pg_temp.ok('push: a coach isn''t asked to confirm applications', pg_temp.has_todo('11', 'wwcc-applications:'), false);
delete from public.wwcc_applications where profile_id = pg_temp.id('02');
update public.profiles set wwcc_number = 'WWC2002', wwcc_expires_on = public.club_today() + 600 where id = pg_temp.id('02');

-- ---------------------------------------------------------------------------
-- 4. Admins don't change their own roles
-- ---------------------------------------------------------------------------

select pg_temp.as_member('02');
select pg_temp.fails_with('Blair can''t add a role to themselves',
  $s$ select public.admin_save_member(pg_temp.id('02'), 'admin', 'approved', '[]', false, '{}', null, '{committee}') $s$,
  'Another admin needs to change your roles');
select pg_temp.fails_with('Blair can''t swap their admin role for another',
  $s$ select public.admin_save_member(pg_temp.id('02'), 'committee', 'approved') $s$,
  'Another admin needs to change your roles');
select pg_temp.fails_with('Blair can''t change their own approval',
  $s$ select public.admin_save_member(pg_temp.id('02'), 'admin', 'pending') $s$,
  'Another admin needs to change your roles');
select pg_temp.works('saving their own page with the same roles still works',
  $s$ select public.admin_save_member(pg_temp.id('02'), 'admin', 'approved') $s$);
select pg_temp.ok('Blair is still just an admin',
  (select role = 'admin' and extra_roles = '{}' from public.profiles where id = pg_temp.id('02')), true);

select pg_temp.as_member('01');
select pg_temp.works('Alex gives Blair the committee role',
  $s$ select public.admin_save_member(pg_temp.id('02'), 'admin', 'approved', '[]', false, '{}', null, '{committee}') $s$);
select pg_temp.as_member('02');
select pg_temp.works('Blair picks which role shows first',
  $s$ select public.admin_save_member(pg_temp.id('02'), 'committee', 'approved', '[]', false, '{}', null, '{admin}') $s$);
select pg_temp.ok('Blair''s main role is committee, still an admin',
  (select role = 'committee' and extra_roles = '{admin}' from public.profiles where id = pg_temp.id('02')), true);
select pg_temp.fails_with('Blair can''t take the committee role off themselves',
  $s$ select public.admin_save_member(pg_temp.id('02'), 'admin', 'approved') $s$,
  'Another admin needs to change your roles');
select pg_temp.fails_with('a repeated role doesn''t count as a change',
  $s$ select public.admin_save_member(pg_temp.id('02'), 'admin', 'approved', '[]', false, '{}', null, '{admin,admin}') $s$,
  'Another admin needs to change your roles');

select pg_temp.as_member('01');
select pg_temp.works('Alex takes the committee role off Blair',
  $s$ select public.admin_save_member(pg_temp.id('02'), 'admin', 'approved') $s$);
select pg_temp.works('Alex takes Blair''s admin role away',
  $s$ select public.admin_save_member(pg_temp.id('02'), 'committee', 'approved') $s$);
select pg_temp.ok('Alex is now the only admin', pg_temp.admins() = 1, true);
select pg_temp.fails_with('the last admin can''t take away their own admin role',
  $s$ select public.admin_save_member(pg_temp.id('01'), 'committee', 'approved') $s$,
  'Another admin needs to change your roles');
select pg_temp.fails_with('nor unapprove themselves',
  $s$ select public.admin_save_member(pg_temp.id('01'), 'admin', 'rejected', '[]', false, '{}', 'other') $s$,
  'Another admin needs to change your roles');
select pg_temp.ok('the club still has an admin', pg_temp.admins() = 1, true);
select pg_temp.ok('push: the only admin is asked to add a second admin', pg_temp.has_todo('01', 'second-admin'), true);
select pg_temp.as_member('02');
select pg_temp.fails_with('a former admin can''t give themselves admin back',
  $s$ select public.admin_save_member(pg_temp.id('02'), 'admin', 'approved') $s$,
  'Only admins');
select pg_temp.as_member('11');
select pg_temp.fails_with('a coach can''t change anyone''s roles',
  $s$ select public.admin_save_member(pg_temp.id('11'), 'admin', 'approved') $s$,
  'Only admins');

-- ---------------------------------------------------------------------------
-- 5. Admins who are also athletes, if the club allows it
-- ---------------------------------------------------------------------------

-- 32 Kai Senior is an adult athlete, 31 Jordan Junior a child athlete. Alex
-- (01) is the only admin now.
select pg_temp.ok('off by default', public.admins_can_be_athletes(), false);
select pg_temp.ok('off: admin and athlete together is a problem', public.role_combination_problem('{admin,athlete}', '1990-01-01', false) is not null, true);
select pg_temp.as_member('01');
select pg_temp.fails_with('off: Alex can''t make Kai an admin',
  $s$ select public.admin_save_member(pg_temp.id('32'), 'athlete', 'approved', '[]', false, '{}', null, '{admin}') $s$,
  'Club options can allow it');
select pg_temp.as_member('11');
select pg_temp.fails_with('a coach can''t turn it on',
  $s$ select public.admin_set_admins_can_be_athletes(true) $s$, 'Only admins');
select pg_temp.as_member('01');
select pg_temp.works('Alex turns it on', $s$ select public.admin_set_admins_can_be_athletes(true) $s$);
select pg_temp.ok('on', public.admins_can_be_athletes(), true);
select pg_temp.ok('on: an adult admin athlete is fine', public.role_combination_problem('{admin,athlete}', '1990-01-01', false) is null, true);
select pg_temp.ok('on: a child athlete still can''t be an admin', public.role_combination_problem('{athlete,admin}', (public.club_today() - interval '14 years')::date, false) = 'Athletes under 18 can only also be a coach', true);
select pg_temp.ok('on: other rules are unchanged', public.role_combination_problem('{athlete,manager,admin}', '1990-01-01', false) = 'Athletes can''t also be managers', true);
update public.profiles set wwcc_number = 'WWC0032', wwcc_expires_on = public.club_today() + 400 where id = pg_temp.id('32');
select pg_temp.works('on: Alex makes Kai an admin as well as an athlete',
  $s$ select public.admin_save_member(pg_temp.id('32'), 'athlete', 'approved', '[]', false, '{}', null, '{admin}') $s$);
select pg_temp.ok('Kai is an athlete and an admin', (select role = 'athlete' and extra_roles = '{admin}' from public.profiles where id = pg_temp.id('32')), true);
select pg_temp.fails_with('on: Alex still can''t give themselves the athlete role',
  $s$ select public.admin_save_member(pg_temp.id('01'), 'admin', 'approved', '[]', false, '{}', null, '{athlete}') $s$,
  'Another admin needs to change your roles');
select pg_temp.fails_with('on: a child athlete can''t be made an admin',
  $s$ select public.admin_save_member(pg_temp.id('31'), 'athlete', 'approved', '[]', true, '{}', null, '{admin}') $s$,
  'Athletes under 18');
select pg_temp.fails_with('it can''t be turned off while someone is both',
  $s$ select public.admin_set_admins_can_be_athletes(false) $s$, 'Kai Senior is an admin and an athlete');
select pg_temp.ok('still on', public.admins_can_be_athletes(), true);
select pg_temp.works('Alex takes the admin role off Kai',
  $s$ select public.admin_save_member(pg_temp.id('32'), 'athlete', 'approved') $s$);
select pg_temp.works('then it turns off', $s$ select public.admin_set_admins_can_be_athletes(false) $s$);
select pg_temp.ok('off again', public.admins_can_be_athletes(), false);
select pg_temp.ok('anon can''t read the option', has_function_privilege('anon', 'public.admins_can_be_athletes()', 'execute'), false);
select pg_temp.ok('anon can''t set the option', has_function_privilege('anon', 'public.admin_set_admins_can_be_athletes(boolean)', 'execute'), false);

-- Grants are unchanged.
select pg_temp.ok('anon cannot save members', has_function_privilege('anon', 'public.admin_save_member(uuid, public.app_role, public.member_status, jsonb, boolean, uuid[], public.rejection_reason, public.app_role[], text)', 'execute'), false);
select pg_temp.ok('signed-in members can call it (it checks admin)', has_function_privilege('authenticated', 'public.admin_save_member(uuid, public.app_role, public.member_status, jsonb, boolean, uuid[], public.rejection_reason, public.app_role[], text)', 'execute'), true);
select pg_temp.ok('nobody calls the old push to-dos directly', has_function_privilege('authenticated', 'public.member_todos_before_admin_self(uuid, timestamptz)', 'execute'), false);
select pg_temp.ok('nobody signed in calls the push to-dos', has_function_privilege('authenticated', 'public.member_todos(uuid, timestamptz)', 'execute'), false);
select pg_temp.ok('anon cannot list cards sent in', has_function_privilege('anon', 'public.admin_wwcc_submissions()', 'execute'), false);
