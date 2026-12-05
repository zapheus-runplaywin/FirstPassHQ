-- Tests for move_child_onto_new_account (20261205200000): a child with no
-- account gets one of their own (Matt, 5 December 2026: "a parent stops
-- acting if the child creates an account"; "Parent links it on approval").
--
-- The parent enters the code their child's new account shows and says which
-- of their no-account children it is. The new sign-in moves onto the child's
-- record, the new empty record goes, and the parent stops acting for them in
-- whole squad and team groups.
--
-- Sample people: Logan (41) is a verified parent; Sam Small (35), 14, has no
-- account, is in Sample Team (a2) and is Logan's child. Sam's new sign-in is
-- 36 (sam.small@example.test), asking to join as an athlete. Kai (32) is an
-- adult athlete, nobody's parent. Alex (01) and Blair (02) are admins; Casey (11) coaches
-- Sample Team.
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
create or replace function pg_temp.g(team text) returns uuid language sql as
$$ select id from public.chat_groups where kind = 'team_all' and team_id = pg_temp.id($1) $$;
create temp table mine_shape as select * from public.my_chat_groups() limit 0;
create or replace function pg_temp.mine(team text) returns mine_shape language sql as
$$ select * from public.my_chat_groups() where id = pg_temp.g($1) $$;
create temp table codes (k text primary key, v text);
grant all on codes to public;
create or replace function pg_temp.code(k text) returns text language sql as
$$ select v from codes where codes.k = $1 $$;

-- Sam Small, 14, no account, in Sample Team, Logan's child.
insert into auth.users (id, email, email_confirmed_at, banned_until, raw_app_meta_data)
values (pg_temp.id('35'), null, null, 'infinity', '{"no_sign_in": true}');
update public.profiles set status = 'approved', role = 'athlete', full_name = 'Sam Small', no_sign_in = true,
  date_of_birth = public.club_today() - interval '14 years'
where id = pg_temp.id('35');
insert into public.team_members (team_id, profile_id, team_role) values (pg_temp.id('a2'), pg_temp.id('35'), 'athlete');
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('41'), pg_temp.id('35'));

-- Sam's own new sign-in, asking to join as an athlete with the same date of birth.
insert into auth.users (id, email, email_confirmed_at, encrypted_password, raw_app_meta_data)
values (pg_temp.id('36'), 'sam.small@example.test', now(), 'hashed', '{"provider": "google"}');
update public.profiles set full_name = 'Sam Small', email = 'sam.small@example.test', status = 'pending',
  requested_role = 'athlete', join_requested_at = now(),
  declared_date_of_birth = public.club_today() - interval '14 years'
where id = pg_temp.id('36');
select pg_temp.as_member('36');
insert into codes select 'sam', code from public.my_link_code();
select pg_temp.ok('Sam''s new account has a link code', pg_temp.code('sam') is not null, true);

-- Sample Team's whole group is on, so Logan acts for Sam there.
update public.club_settings set features = coalesce(features, '{}') || '{"chatGroups": true}' where id;
select pg_temp.as_member('01');
select public.admin_set_team_chat_group(pg_temp.id('a2'), true);
select pg_temp.as_member('41');
select pg_temp.ok('before: Logan posts for Sam in the team group', (pg_temp.mine('a2')).can_post, true);

-- ---------------------------------------------------------------------------
-- Who can do it
-- ---------------------------------------------------------------------------
select pg_temp.ok('signed-out visitors can''t list or move',
  has_function_privilege('anon', 'public.my_no_app_children()', 'execute')
  or has_function_privilege('anon', 'public.move_child_onto_new_account(text, uuid)', 'execute'), false);
select pg_temp.as_member('32');
select pg_temp.eq('Kai has no children with no account', (select count(*)::text from public.my_no_app_children()), '0');
select pg_temp.fails('Kai, not Sam''s parent, is refused',
  $$ select public.move_child_onto_new_account(pg_temp.code('sam'), pg_temp.id('35')) $$, 'Only a verified parent%');
select pg_temp.as_member('36');
select pg_temp.fails('the new account can''t move itself',
  $$ select public.move_child_onto_new_account(pg_temp.code('sam'), pg_temp.id('35')) $$, 'Only a verified parent%');
select pg_temp.as_member('41');
select pg_temp.eq('Logan''s children with no account: Sam', (select string_agg(full_name, ', ') from public.my_no_app_children()), 'Sam Small');
select pg_temp.fails('not for a child with an account (Jordan)',
  $$ select public.move_child_onto_new_account(pg_temp.code('sam'), pg_temp.id('31')) $$, 'Only a verified parent%');

-- ---------------------------------------------------------------------------
-- Checks before anything moves
-- ---------------------------------------------------------------------------
select pg_temp.eq('a wrong code is refused', public.move_child_onto_new_account('ZZZ-ZZZ', pg_temp.id('35')),
  'That code isn’t right, or it has expired. Check it with Sam Small, or ask them to make a new one.');
select pg_temp.as_member('');
update public.profiles set declared_date_of_birth = public.club_today() - interval '15 years' where id = pg_temp.id('36');
select pg_temp.as_member('41');
select pg_temp.eq('a different date of birth is refused', public.move_child_onto_new_account(pg_temp.code('sam'), pg_temp.id('35')),
  'The date of birth on the new account isn’t Sam Small’s. If it is them, ask a club admin to check their date of birth.');
select pg_temp.as_member('');
update public.profiles set declared_date_of_birth = public.club_today() - interval '14 years' where id = pg_temp.id('36');
select pg_temp.ok('nothing moved yet', (select no_sign_in from public.profiles where id = pg_temp.id('35'))
  and exists (select 1 from auth.users where id = pg_temp.id('36')), true);

-- ---------------------------------------------------------------------------
-- Moving the account across
-- ---------------------------------------------------------------------------
create temp table counts_before as select (select count(*) from public.messages) as messages;
select pg_temp.as_member('41');
select pg_temp.ok('Logan says the code is Sam''s', public.move_child_onto_new_account(pg_temp.code('sam'), pg_temp.id('35')) is null, true);
select pg_temp.as_member('');
select pg_temp.ok('the new, empty record is gone', exists (select 1 from public.profiles where id = pg_temp.id('36'))
  or exists (select 1 from auth.users where id = pg_temp.id('36')), false);
select pg_temp.ok('Sam now has an account', (select not no_sign_in from public.profiles where id = pg_temp.id('35')), true);
select pg_temp.eq('Sam signs in with the new email', (select email from auth.users where id = pg_temp.id('35')), 'sam.small@example.test');
select pg_temp.ok('and is no longer blocked from signing in',
  (select banned_until is null and encrypted_password = 'hashed' and not raw_app_meta_data ? 'no_sign_in'
     and raw_app_meta_data ->> 'provider' = 'google' from auth.users where id = pg_temp.id('35')), true);
select pg_temp.ok('Sam is still approved, in Sample Team, and Logan''s child',
  (select status = 'approved' from public.profiles where id = pg_temp.id('35'))
  and exists (select 1 from public.team_members where team_id = pg_temp.id('a2') and profile_id = pg_temp.id('35'))
  and exists (select 1 from public.guardianships where guardian_id = pg_temp.id('41') and athlete_id = pg_temp.id('35')), true);
select pg_temp.eq('one notice went to the admins (Alex, Blair), Logan and Sam',
  (select string_agg(right(r.profile_id::text, 2), ',' order by r.profile_id) from public.message_recipients r
   join public.messages m on m.id = r.message_id
   where m.audience = 'notice' and m.body like 'Sam Small now signs in with their own account.%'), '01,02,35,41');
select pg_temp.ok('only that notice was added', (select count(*) from public.messages) = (select messages from counts_before) + 1, true);

select pg_temp.as_member('41');
select pg_temp.eq('after: Logan reads only in the team group', (pg_temp.mine('a2')).read_only_reason, 'guardian');
select pg_temp.eq('and has no children with no account left', (select count(*)::text from public.my_no_app_children()), '0');
select pg_temp.fails('and can''t do it again',
  $$ select public.move_child_onto_new_account(pg_temp.code('sam'), pg_temp.id('35')) $$, 'Only a verified parent%');
