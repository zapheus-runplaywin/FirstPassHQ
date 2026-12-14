-- Tests for 20261214400000_date_of_birth_corrections.sql: an admin corrects a
-- member's date of birth to show they're younger than they said. Run on a
-- fresh database with the migrations and seed-members.sql loaded. Prints one
-- line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.m(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.fails_with(label text, statement text, expected text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then
     return case when sqlerrm like '%' || expected || '%' then 'PASS ' else 'FAIL ' end || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
-- Who got the newest notice whose text matches.
create or replace function pg_temp.notice_to(p_like text) returns text language sql as
$$ select string_agg(right(r.profile_id::text, 2), ',' order by r.profile_id)
   from public.message_recipients r
   where r.message_id = (select id from public.messages where audience = 'notice' and body like p_like
                         order by created_at desc, id desc limit 1) $$;
create or replace function pg_temp.notices(p_like text) returns bigint language sql as
$$ select count(*) from public.messages where audience = 'notice' and body like p_like $$;
create or replace function pg_temp.dob(p_years int, p_days int default 0) returns date language sql as
$$ select (public.club_today() - make_interval(years => p_years) + make_interval(days => p_days))::date $$;

-- Sample people:
--   71 Taylor, approved as an adult athlete (25), in Sample Squad, verified last week
--   72 Uma, approved athlete of 15 with Logan (41) as her verified parent
--   73 Val, an approved parent of Jordan
--   74 Wren, an approved athlete and coach of 20
--   75 Xan, asking to join as an athlete, said they were 19
-- Casey the coach (11) is the club's Child Safety Officer.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000071', 'taylor@example.test', now()),
  ('00000000-0000-0000-0000-000000000072', 'uma@example.test', now()),
  ('00000000-0000-0000-0000-000000000073', 'val@example.test', now()),
  ('00000000-0000-0000-0000-000000000074', 'wren@example.test', now()),
  ('00000000-0000-0000-0000-000000000075', 'xan@example.test', now());
update public.profiles p set status = 'approved', full_name = v.name, role = v.role::public.app_role,
  extra_roles = v.extra::public.app_role[], date_of_birth = v.dob, declared_date_of_birth = v.dob,
  join_requested_at = now() - interval '30 days', verified_at = v.verified
from (values
  ('71', 'Taylor Tall', 'athlete', '{}', pg_temp.dob(25), now() - interval '7 days'),
  ('72', 'Uma Young', 'athlete', '{}', pg_temp.dob(15), null::timestamptz),
  ('73', 'Val Parent', 'guardian', '{}', pg_temp.dob(45), now() - interval '7 days'),
  ('74', 'Wren Helper', 'athlete', '{coach}', pg_temp.dob(20), null)
) as v(n, name, role, extra, dob, verified)
where p.id = pg_temp.m(v.n);
update public.profiles set full_name = 'Xan New', requested_role = 'athlete', declared_date_of_birth = pg_temp.dob(19),
  join_requested_at = now()
where id = pg_temp.m('75');
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000a1', pg_temp.m('71'), 'athlete'),
  ('00000000-0000-0000-0000-0000000000a1', pg_temp.m('72'), 'athlete');
insert into public.guardianships (guardian_id, athlete_id) values
  (pg_temp.m('41'), pg_temp.m('72')),
  (pg_temp.m('73'), '00000000-0000-0000-0000-000000000031');
insert into public.safeguarding_post_holders (post, profile_id) values ('child_safety_officer', pg_temp.m('11'));
-- Kai (32), an adult, blocked Taylor when they both seemed adults.
insert into public.chat_blocks (blocker_id, blocked_id, blocker_name, blocked_name)
values (pg_temp.m('32'), pg_temp.m('71'), 'Kai Senior', 'Taylor Tall');

select pg_temp.as_member('01');
create temp table before_todos as select * from public.admin_safety_todos();
select pg_temp.as_member('32');
select pg_temp.ok('to start, Kai''s block hides Taylor', public.chat_member_blocked(pg_temp.m('71')), true);

-- 1. Taylor is really 15.
select pg_temp.as_member('11');
select pg_temp.fails_with('a coach can''t correct a date of birth',
  $$ select public.admin_set_member_details(pg_temp.m('71'), pg_temp.dob(15), null, null) $$, 'Only admins');
select pg_temp.as_member('01');
select pg_temp.works('the admin corrects Taylor to 15',
  $$ select public.admin_set_member_details(pg_temp.m('71'), pg_temp.dob(15), null, null) $$);
select pg_temp.ok('Taylor is locked at once', public.is_locked_child(pg_temp.m('71')), true);
select pg_temp.ok('the correction is kept: said 25, under 18 now, approved, by Alex',
  (select claimed_date_of_birth = pg_temp.dob(25) and date_of_birth = pg_temp.dob(15) and crossed = 'under_18'
     and was_approved and corrected_by = pg_temp.m('01') and corrected_by_name = 'Alex Admin'
   from public.date_of_birth_corrections where profile_id = pg_temp.m('71')), true);
select pg_temp.ok('every admin and the Child Safety Officer get the red flag',
  pg_temp.notice_to('Safeguarding red flag. Taylor Tall told the club%') = '01,02,11', true);
select pg_temp.ok('it says Taylor is 15, locked with a link code, and to handle it with care',
  pg_temp.notices('Safeguarding red flag. Taylor Tall%so they are 15. They’re under 18 with no verified parent or guardian linked, so their app is locked%handled with care%') = 1, true);
select pg_temp.ok('the admin''s to-do counts one more child with no parent',
  (select t.minors_without_guardian = b.minors_without_guardian + 1 from public.admin_safety_todos() t, before_todos b), true);
select pg_temp.ok('admins read the correction', (select count(*) = 1 and bool_and(crossed = 'under_18')
  from public.admin_date_of_birth_corrections(pg_temp.m('71'))), true);
select pg_temp.as_member('11');
select pg_temp.ok('the coach doesn''t', (select count(*) = 0 from public.admin_date_of_birth_corrections(pg_temp.m('71'))), true);
select pg_temp.as_member('71');
select pg_temp.ok('Taylor isn''t approved to the database any more', public.is_approved(), false);
select pg_temp.ok('Taylor''s waiting screen says their date was corrected',
  public.my_lock_reason() = 'date_of_birth_corrected', true);
select pg_temp.ok('and has a link code for a parent', (select waiting and code is not null from public.my_link_code()), true);
set role authenticated;
select pg_temp.fails('Taylor can''t read the corrections', $$ select 1 from public.date_of_birth_corrections $$);
reset role;
select pg_temp.as_member('32');
select pg_temp.ok('Kai''s block no longer hides Taylor, now under 18', public.chat_member_blocked(pg_temp.m('71')), false);
select pg_temp.ok('the block is still on record', exists (
  select 1 from public.chat_blocks where blocker_id = pg_temp.m('32') and blocked_id = pg_temp.m('71') and unblocked_at is null), true);
select pg_temp.as_member('31');
select pg_temp.works('a child''s own block still counts: Jordan blocks Kai',
  $$ insert into public.chat_blocks (blocker_id, blocked_id, blocker_name, blocked_name) values (pg_temp.m('31'), pg_temp.m('32'), 'Jordan Junior', 'Kai Senior') $$);
select pg_temp.ok('and hides Kai from Jordan', public.chat_member_blocked(pg_temp.m('32')), true);

-- No red flag when nobody said they were older.
select pg_temp.as_member('01');
select pg_temp.works('an adult''s date corrected to another adult date',
  $$ select public.admin_set_member_details(pg_temp.m('32'), pg_temp.dob(26), null, null) $$);
select pg_temp.works('a child''s date corrected to another child''s date',
  $$ select public.admin_set_member_details('00000000-0000-0000-0000-000000000031', pg_temp.dob(15), null, null) $$);
select pg_temp.ok('neither is kept as a correction', (select count(*) = 1 from public.date_of_birth_corrections), true);

-- 3. A parent's email for Taylor.
select pg_temp.works('the admin records Taylor''s parent''s email',
  $$ select public.admin_set_guardian_email(pg_temp.m('71'), ' Parent.Tall@Example.test ') $$);
select pg_temp.ok('kept in lower case', (select guardian_email = 'parent.tall@example.test' from public.profiles where id = pg_temp.m('71')), true);
select pg_temp.fails_with('an email must look like one',
  $$ select public.admin_set_guardian_email(pg_temp.m('71'), 'not-an-email') $$, 'doesn''t look right');
select pg_temp.fails_with('an adult has no parent''s email',
  $$ select public.admin_set_guardian_email(pg_temp.m('32'), 'someone@example.test') $$, 'Only members under 18');
select pg_temp.as_member('11');
select pg_temp.fails_with('a coach can''t record one',
  $$ select public.admin_set_guardian_email(pg_temp.m('71'), 'someone@example.test') $$, 'Only admins');

-- 1. Uma is really 12, with a verified parent.
select pg_temp.as_member('01');
select pg_temp.ok('to start, Uma isn''t locked', public.is_locked_child(pg_temp.m('72')), false);
select pg_temp.works('the admin corrects Uma to 12',
  $$ select public.admin_set_member_details(pg_temp.m('72'), pg_temp.dob(12), null, null) $$);
select pg_temp.ok('Uma is locked though Logan is linked', public.is_locked_child(pg_temp.m('72')), true);
select pg_temp.ok('she still has a verified parent', public.lacks_verified_guardian(pg_temp.m('72')), false);
select pg_temp.ok('so the admin''s no-parent count still has only Taylor added',
  (select t.minors_without_guardian = b.minors_without_guardian + 1 from public.admin_safety_todos() t, before_todos b), true);
select pg_temp.ok('the red flag says under 13, locked until her 13th birthday',
  pg_temp.notices('Safeguarding red flag. Uma Young%so they are 12. FirstPass HQ is for members aged 13 and over, so their app is locked until they turn 13 on '
    || to_char(pg_temp.dob(12) + interval '13 years', 'DD/MM/YYYY') || '%') = 1, true);
select pg_temp.ok('to admins and the Child Safety Officer', pg_temp.notice_to('Safeguarding red flag. Uma Young%') = '01,02,11', true);
select pg_temp.ok('Logan is told Uma is locked until 13', pg_temp.notice_to('Alex Admin corrected Uma Young’s date of birth%') = '41', true);
select pg_temp.as_member('72');
select pg_temp.ok('Uma isn''t approved to the database', public.is_approved(), false);
select pg_temp.ok('Uma holds no role', public.has_role('athlete'), false);
select pg_temp.ok('Uma isn''t a member of her squad', public.is_team_member('00000000-0000-0000-0000-0000000000a1'), false);
select pg_temp.ok('her chat groups are hidden', public.chat_minor_unguarded(pg_temp.m('72')), true);
select pg_temp.ok('her waiting screen says she''s under 13', public.my_lock_reason() = 'under_13', true);
select pg_temp.as_member('41');
select pg_temp.ok('Logan still sees Uma as his child', public.is_verified_guardian_of(pg_temp.m('72')), true);
select pg_temp.as_member('01');
select pg_temp.works('Uma''s date corrected to her 13th birthday today',
  $$ select public.admin_set_member_details(pg_temp.m('72'), pg_temp.dob(13), null, null) $$);
select pg_temp.ok('on her 13th birthday Uma is unlocked', public.is_locked_child(pg_temp.m('72')), false);
select pg_temp.ok('and the day before she isn''t', (
  select public.is_under_13(pg_temp.dob(13, 1))), true);

-- A child who never signs in is never locked for being under 13.
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000076', null);
update public.profiles set status = 'approved', full_name = 'Yael Little', role = 'athlete',
  date_of_birth = pg_temp.dob(9), no_sign_in = true where id = pg_temp.m('76');
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.m('41'), pg_temp.m('76'));
select pg_temp.ok('a child of 9 who never signs in isn''t locked', public.is_locked_child(pg_temp.m('76')), false);

-- 5. A date that breaks the roles they hold now is refused, and nothing is kept.
select pg_temp.fails_with('a parent can''t be corrected to 16',
  $$ select public.admin_set_member_details(pg_temp.m('73'), pg_temp.dob(16), null, null) $$, 'Parents and guardians must be 18 or over. Change their roles and save first');
select pg_temp.ok('Val''s date is unchanged', (select date_of_birth = pg_temp.dob(45) from public.profiles where id = pg_temp.m('73')), true);
select pg_temp.fails_with('an athlete who coaches can''t be corrected to 12',
  $$ select public.admin_set_member_details(pg_temp.m('74'), pg_temp.dob(12), null, null) $$, 'Members under 13 can only be athletes');
select pg_temp.ok('nor is a correction kept', not exists (select 1 from public.date_of_birth_corrections where profile_id = pg_temp.m('74')), true);
select pg_temp.works('an athlete who coaches can be 16', $$ select public.admin_set_member_details(pg_temp.m('74'), pg_temp.dob(16), null, null) $$);
update public.profiles set role = 'guest', extra_roles = '{}', date_of_birth = pg_temp.dob(30) where id = pg_temp.m('74');
select pg_temp.fails_with('a guest can''t be corrected to 16',
  $$ select public.admin_set_member_details(pg_temp.m('74'), pg_temp.dob(16), null, null) $$, 'Guests must be 18 or over');

-- A child asking to join said they were 19 but is 12.
select pg_temp.works('the admin records Xan''s checked date: 12',
  $$ select public.admin_set_member_details(pg_temp.m('75'), pg_temp.dob(12), null, null) $$);
select pg_temp.ok('kept as under 13, not yet approved', (select crossed = 'under_13' and not was_approved
  from public.date_of_birth_corrections where profile_id = pg_temp.m('75')), true);
select pg_temp.ok('the red flag says to decline them', pg_temp.notices('Safeguarding red flag. Xan New%decline their request to join%') = 1, true);
select pg_temp.fails_with('and they can''t be approved',
  $$ select public.admin_save_member(pg_temp.m('75'), 'athlete', 'approved') $$, 'under 13');

-- 6. Taylor's account turns out to be their parent's.
select pg_temp.works('the admin corrects the date back to an adult''s',
  $$ select public.admin_set_member_details(pg_temp.m('71'), pg_temp.dob(44), null, null) $$);
select pg_temp.ok('it still needs verifying since the correction', public.needs_verifying_since_correction(pg_temp.m('71')), true);
select pg_temp.fails_with('it can''t become a parent account on last week''s verification',
  $$ select public.admin_save_member(pg_temp.m('71'), 'guardian', 'approved') $$, 'verify again who uses it');
select pg_temp.works('the admin checks their ID again',
  $$ select public.admin_record_verification(pg_temp.m('71'), 'id_sighted', 'Licence sighted: the parent') $$);
select pg_temp.ok('the earlier check is kept in the note', (select verification_method = 'id_sighted'
  and verification_note like 'Licence sighted: the parent (Verified again after their date of birth was corrected. Before:%'
  from public.profiles where id = pg_temp.m('71')), true);
select pg_temp.ok('no longer needs verifying', public.needs_verifying_since_correction(pg_temp.m('71')), false);
select pg_temp.fails_with('now only the usual parent rule applies',
  $$ select public.admin_save_member(pg_temp.m('71'), 'guardian', 'approved') $$, 'link code');
select pg_temp.fails_with('a verified member with no correction still isn''t verified twice',
  $$ select public.admin_record_verification(pg_temp.m('73'), 'playhq', 'Again') $$, 'already verified');
