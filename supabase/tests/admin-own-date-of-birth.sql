-- Tests for 20261218300000_admin_own_date_of_birth.sql. Run on a fresh
-- database with the migrations and seed-members.sql loaded. Prints one line
-- per check.
--
-- An admin records their own date of birth when it makes them 18 or over
-- and no other admin recorded one; every other admin is told (Matt, 18
-- December 2026, the first admin couldn't be given the athlete role).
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
create or replace function pg_temp.notices_for(n text) returns int language sql as
$$ select count(*)::int from public.message_recipients r join public.messages m on m.id = r.message_id
   where r.profile_id = pg_temp.id(n) and m.body like '%recorded their own date of birth%' $$;

-- 01 Alex Admin and 02 Blair Admin have no date of birth. 11 is a coach.
update public.profiles set date_of_birth = null, date_of_birth_recorded_by = null, date_of_birth_recorded_at = null
where id in (pg_temp.id('01'), pg_temp.id('02'));

-- Who may call it
select pg_temp.as_member('11');
select pg_temp.fails_with('a coach can''t record their own date of birth here',
  $s$ select public.admin_set_my_date_of_birth(date '1980-01-01') $s$, 'Only admins');
select pg_temp.ok('anon can''t call it', has_function_privilege('anon', 'public.admin_set_my_date_of_birth(date)', 'execute'), false);
select pg_temp.ok('signed-in members can call it (it checks admin)', has_function_privilege('authenticated', 'public.admin_set_my_date_of_birth(date)', 'execute'), true);

-- Dates it refuses
select pg_temp.as_member('02');
select pg_temp.fails_with('an admin can''t record a date under 18 for themselves',
  $s$ select public.admin_set_my_date_of_birth((public.club_today() - interval '17 years')::date) $s$, 'recorded by another admin');
select pg_temp.fails_with('nor a date in the future',
  $s$ select public.admin_set_my_date_of_birth(public.club_today() + 1) $s$, 'doesn''t look right');
select pg_temp.fails_with('nor no date',
  $s$ select public.admin_set_my_date_of_birth(null) $s$, 'Enter your date of birth');
select pg_temp.ok('nothing saved', (select date_of_birth is null from public.profiles where id = pg_temp.id('02')), true);

-- An adult date of their own
select pg_temp.works('an admin records their own adult date of birth',
  $s$ select public.admin_set_my_date_of_birth(date '1985-05-05') $s$);
select pg_temp.ok('it is saved', (select date_of_birth = date '1985-05-05' from public.profiles where id = pg_temp.id('02')), true);
select pg_temp.ok('as recorded by themselves', (select date_of_birth_recorded_by = pg_temp.id('02') and date_of_birth_recorded_at is not null from public.profiles where id = pg_temp.id('02')), true);
select pg_temp.ok('every other admin is told', pg_temp.notices_for('01') = 1, true);
select pg_temp.ok('they aren''t told about themselves', pg_temp.notices_for('02') = 0, true);
select pg_temp.ok('a coach isn''t told', pg_temp.notices_for('11') = 0, true);
select pg_temp.works('they can fix their own typing',
  $s$ select public.admin_set_my_date_of_birth(date '1985-06-05') $s$);
select pg_temp.ok('the fix is saved', (select date_of_birth = date '1985-06-05' from public.profiles where id = pg_temp.id('02')), true);
select pg_temp.works('saving the same date again',
  $s$ select public.admin_set_my_date_of_birth(date '1985-06-05') $s$);
select pg_temp.ok('tells nobody again', pg_temp.notices_for('01') = 2, true);

-- With a date, another admin can make them an athlete
select pg_temp.as_member('01');
select pg_temp.works('the club lets admins be athletes', $s$ select public.admin_set_admins_can_be_athletes(true) $s$);
select pg_temp.works('another admin adds the athlete role',
  $s$ select public.admin_save_member(pg_temp.id('02'), 'admin', 'approved', '[]', false, '{}', null, '{athlete}') $s$);
select pg_temp.ok('Blair is an admin and an athlete', (select 'athlete' = any (extra_roles) from public.profiles where id = pg_temp.id('02')), true);

-- A date another admin recorded
select pg_temp.works('Alex corrects Blair''s date after checking ID',
  $s$ select public.admin_set_member_details(pg_temp.id('02'), date '1985-07-05', '', null) $s$);
select pg_temp.as_member('02');
select pg_temp.fails_with('Blair can''t change a date another admin recorded',
  $s$ select public.admin_set_my_date_of_birth(date '1990-01-01') $s$, 'Another admin recorded your date of birth');
select pg_temp.ok('Alex''s date stands', (select date_of_birth = date '1985-07-05' from public.profiles where id = pg_temp.id('02')), true);

-- The old way is unchanged: an admin still can't use the general save on themselves
select pg_temp.fails_with('admin_set_member_details still refuses their own record',
  $s$ select public.admin_set_member_details(pg_temp.id('02'), date '1985-07-05', '', null) $s$, 'Ask another admin');
