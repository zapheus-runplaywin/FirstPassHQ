-- Tests for 20261217100000_holiday_calendars.sql (CAL-12): an admin marks a
-- calendar as a holiday calendar, so Today shows its events above Next up.
-- Only admins change it; members who see the calendar read it. Signed in as
-- the API role (authenticated) so row level security applies as it does in
-- the app. Run on a fresh database with the migrations and seed-members.sql
-- loaded. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.holiday(n text) returns boolean language sql as
$$ select holiday from public.calendars where name = n $$;

set role authenticated;

-- An admin adds the school holidays, shown to everyone, as an ordinary calendar.
select pg_temp.as_member('01');
select pg_temp.works('an admin adds a calendar',
  $s$ select public.admin_save_calendar(null, 'School holidays', 'https://example.test/hols.ics', null, true, null, null, null) $s$);
select pg_temp.ok('a new calendar is not a holiday calendar', pg_temp.holiday('School holidays'), false);

-- Nobody but an admin can mark it.
select pg_temp.as_member('11');
update public.calendars set holiday = true where name = 'School holidays';
select pg_temp.as_member('01');
select pg_temp.ok('a coach can''t mark a calendar as holidays', pg_temp.holiday('School holidays'), false);
select pg_temp.as_member('21');
update public.calendars set holiday = true where name = 'School holidays';
select pg_temp.as_member('01');
select pg_temp.ok('nor a committee member', pg_temp.holiday('School holidays'), false);
select pg_temp.as_member('32');
update public.calendars set holiday = true where name = 'School holidays';
select pg_temp.as_member('01');
select pg_temp.ok('nor an athlete', pg_temp.holiday('School holidays'), false);

-- The admin marks it, as the app does (Administration > Calendars).
select pg_temp.as_member('01');
update public.calendars set holiday = true where name = 'School holidays';
select pg_temp.ok('an admin marks it as a holiday calendar', pg_temp.holiday('School holidays'), true);

-- Members who see the calendar read that it is one, so Today keeps its
-- events out of Next up.
select pg_temp.as_member('32');
select pg_temp.ok('an athlete who sees it reads that it is a holiday calendar', pg_temp.holiday('School holidays'), true);
select pg_temp.as_member('41');
select pg_temp.ok('so does a parent', pg_temp.holiday('School holidays'), true);

-- Saving the calendar again (name, link, who sees it) keeps the mark.
select pg_temp.as_member('01');
select pg_temp.works('an admin renames it',
  $s$ select public.admin_save_calendar((select id from public.calendars where name = 'School holidays'),
       'WA school holidays', 'https://example.test/hols.ics', null, true, null, null, null) $s$);
select pg_temp.ok('renaming keeps it a holiday calendar', pg_temp.holiday('WA school holidays'), true);

-- And back to an ordinary calendar.
update public.calendars set holiday = false where name = 'WA school holidays';
select pg_temp.ok('an admin turns it back into an ordinary calendar', pg_temp.holiday('WA school holidays'), false);

reset role;
select pg_temp.ok('every calendar from before is ordinary',
  not exists (select 1 from public.calendars where holiday and name <> 'WA school holidays'), true);
