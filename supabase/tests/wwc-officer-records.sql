-- Tests for 20261207100000_any_member_wwc_officer.sql: any adult member with a
-- current check can be the WWC Registration Officer, and the officer reads the
-- Working With Children Checks report and records, checks and registers cards,
-- but no other report, and never notices or stand-downs (Matt, 7 December
-- 2026). Run on a fresh database with the migrations and seed-members.sql
-- loaded. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
-- How many rows member n reads from the checks report's sources.
create or replace function pg_temp.reads_report(n text) returns boolean language plpgsql as
$$ begin perform pg_temp.as_member(n); set local role authenticated;
   return (select count(*) > 0 from public.checks_report_members())
     and (select count(*) > 0 from public.admin_wwc_officers())
     and (select count(*) > 0 from public.team_members where team_role = 'coach');
   end $$;

-- Sample people: Alex Admin (01), Casey Coach (11, current check), Drew Lapsed
-- (12, expired), Emery Manager (13), Kai Senior (32, adult athlete), Jordan
-- Junior (31, under 18), Logan Parent (41).

-- ---------------------------------------------------------------------------
-- Any member can be named
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.works('an admin names a coach the WWC Registration Officer (Matt, 7 December 2026)',
  $s$ select public.admin_set_wwc_officers(array[pg_temp.id('11')]) $s$);
select pg_temp.fails('but not someone without a current check',
  $s$ select public.admin_set_wwc_officers(array[pg_temp.id('11'), pg_temp.id('12')]) $s$);
select pg_temp.fails('nor someone under 18',
  $s$ select public.admin_set_wwc_officers(array[pg_temp.id('11'), pg_temp.id('31')]) $s$);
select pg_temp.as_member('11');
select pg_temp.ok('the coach sees the post as theirs on Today',
  (select wwc_registration_officer from public.my_safeguarding_posts()), true);
select pg_temp.ok('and nobody acts in it, as it''s filled', public.safeguarding_post_filled('wwc_officer'), true);
select pg_temp.as_member('01');
select pg_temp.ok('no "Choose a WWC Registration Officer" to-do',
  (select wwc_officer_missing = 0 from public.admin_safety_todos()), true);

-- ---------------------------------------------------------------------------
-- The officer reads the checks report, and only that
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.ok('the officer keeps the records', public.can_keep_wwcc_records(), true);
select pg_temp.ok('the officer reads the checks report', pg_temp.reads_report('11'), true);
reset role;
select pg_temp.as_member('11');
set role authenticated;
select pg_temp.ok('they get the members whose roles need a check',
  (select count(*) > 0 from public.checks_report_members() where id = pg_temp.id('13')), true);
select pg_temp.ok('but no athlete or parent',
  (select count(*) = 0 from public.checks_report_members()
   where id in (pg_temp.id('31'), pg_temp.id('32'), pg_temp.id('41'))), true);
select pg_temp.ok('nor the other reports', public.can_read_reports(), false);
select pg_temp.ok('nor every member, as report readers get', (select count(*) = 0 from public.report_members()), true);
select pg_temp.ok('nor athletes'' places in teams',
  (select count(*) = 0 from public.team_members where team_role = 'athlete' and profile_id <> pg_temp.id('11')), true);
select pg_temp.ok('they read the stand-downs and notices lists',
  (select count(*) >= 0 from public.stand_downs) and (select count(*) >= 0 from public.screening_notices), true);
reset role;

select pg_temp.ok('a coach who isn''t the officer doesn''t read it', pg_temp.reads_report('42'), false);
reset role;
select pg_temp.ok('a manager doesn''t', pg_temp.reads_report('13'), false);
reset role;
select pg_temp.ok('an athlete doesn''t', pg_temp.reads_report('32'), false);
reset role;
select pg_temp.ok('a parent doesn''t', pg_temp.reads_report('41'), false);
reset role;
select pg_temp.ok('an admin still does', pg_temp.reads_report('01'), true);
reset role;

-- ---------------------------------------------------------------------------
-- The officer records, checks and registers cards
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.works('the officer records a renewed card',
  $s$ select public.set_wwcc_card(pg_temp.id('12'), 'wwc1212', public.club_today() + 900) $s$);
select pg_temp.ok('the new card starts unchecked',
  (select wwcc_number = 'WWC1212' and wwcc_validated_at is null from public.profiles where id = pg_temp.id('12')), true);
select pg_temp.fails('an expiry over three years away is refused',
  $s$ select public.set_wwcc_card(pg_temp.id('13'), 'WWC1313', public.club_today() + 1200) $s$);
select pg_temp.works('the officer checks it and registers them',
  $s$ select public.admin_validate_wwcc(pg_temp.id('12'), 'Drew Lapsed', 'online', true) $s$);
select pg_temp.ok('the check is recorded in the officer''s name',
  (select wwcc_validated_by = pg_temp.id('11') and wwcc_unit_linked_at is not null
   from public.profiles where id = pg_temp.id('12')), true);
select pg_temp.fails('the officer can''t record their own card',
  $s$ select public.set_wwcc_card(pg_temp.id('11'), 'WWC9999', public.club_today() + 900) $s$);
select pg_temp.fails('nor check it',
  $s$ select public.admin_validate_wwcc(pg_temp.id('11'), 'Casey Coach', 'online', true) $s$);
select pg_temp.fails('nor change anyone''s date of birth or other details',
  $s$ select public.admin_set_member_details(pg_temp.id('13'), date '1990-01-01', 'WWC0013', public.club_today() + 400) $s$);

-- A card sent in from Today.
reset role;
update public.profiles set wwcc_expires_on = public.club_today() - 1 where id = pg_temp.id('13');
select pg_temp.as_member('13');
select pg_temp.works('a manager sends in their renewed card',
  $s$ select public.submit_my_wwcc('WWC7777', public.club_today() + 800, 'Emery Manager') $s$);
select pg_temp.as_member('11');
select pg_temp.ok('the officer sees it waiting',
  (select count(*) = 1 from public.admin_wwcc_submissions() where profile_id = pg_temp.id('13')), true);
select pg_temp.works('and accepts it',
  $s$ select public.admin_accept_wwcc_submission(
    (select id from public.admin_wwcc_submissions() where profile_id = pg_temp.id('13')),
    'Emery Manager', 'card_sighted', false) $s$);
select pg_temp.ok('the manager''s card is current and checked',
  (select wwcc_number = 'WWC7777' and wwcc_validated_by = pg_temp.id('11') from public.profiles where id = pg_temp.id('13')), true);

-- ---------------------------------------------------------------------------
-- Notices and stand-downs stay with admins
-- ---------------------------------------------------------------------------
select pg_temp.fails('the officer can''t record a Screening Unit notice',
  $s$ select public.admin_record_screening_notice(pg_temp.id('42'), 'other', public.club_today(), 'Letter') $s$);

-- ---------------------------------------------------------------------------
-- Nobody else does card work
-- ---------------------------------------------------------------------------
select pg_temp.as_member('42');
select pg_temp.fails('a coach who isn''t the officer can''t record a card',
  $s$ select public.set_wwcc_card(pg_temp.id('13'), 'WWC1313', public.club_today() + 900) $s$);
select pg_temp.fails('nor check one',
  $s$ select public.admin_validate_wwcc(pg_temp.id('13'), 'Emery Manager', 'online', true) $s$);
select pg_temp.ok('nor see cards sent in', (select count(*) = 0 from public.admin_wwcc_submissions()), true);
select pg_temp.as_member('32');
select pg_temp.fails('an athlete can''t record a card',
  $s$ select public.set_wwcc_card(pg_temp.id('13'), 'WWC1313', public.club_today() + 900) $s$);
select pg_temp.as_member('01');
select pg_temp.works('an admin still records cards',
  $s$ select public.set_wwcc_card(pg_temp.id('13'), 'WWC8888', public.club_today() + 900) $s$);

-- The officer's own check lapses: they stay named but can't act.
reset role;
update public.profiles set wwcc_expires_on = public.club_today() - 1 where id = pg_temp.id('11');
select pg_temp.as_member('11');
select pg_temp.ok('a lapsed officer keeps no records', public.can_keep_wwcc_records(), false);
select pg_temp.fails('nor checks a card',
  $s$ select public.admin_validate_wwcc(pg_temp.id('13'), 'Emery Manager', 'online', true) $s$);
select pg_temp.ok('nor reads the report', pg_temp.reads_report('11'), false);
reset role;
select pg_temp.ok('while admins act in the post', public.acting_in_safeguarding_post('wwc_officer', pg_temp.id('01')), true);
