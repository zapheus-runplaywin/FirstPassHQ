-- Tests for 20261223100000_celebration_birthdays.sql: which children's
-- birthdays a parent is told about for the celebration cards on Today (UI-21).
-- Run on a database with the migrations and seed-members.sql loaded. Prints
-- one line per check.
--
-- The rules under test, each for every kind of member, both ways:
--   - nobody is told anything until an admin turns on Celebration cards;
--   - a verified parent or guardian gets their own child's first name, on the
--     day only, never a date or an age;
--   - an unverified parent, another family, coaches, managers, physios,
--     committee, admins, other athletes and the child get nothing;
--   - 29 February is 1 March in other years.
--
-- Jordan (31, 14) turns 14 today. Logan (41) is Jordan's parent, Morgan (42)
-- a coach and Jordan's guardian.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', case when n = '' then '' else '00000000-0000-0000-0000-0000000000' || n end, false) $$;
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.eq(label text, actual text, expected text) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual, 'null') || ')' $$;
create or replace function pg_temp.told(n text) returns text language plpgsql as
$$ begin perform pg_temp.as_member(n);
   return (select coalesce(string_agg(first_name, ', '), '') from public.my_childrens_birthdays()); end $$;
create or replace function pg_temp.features(patch jsonb) returns void language sql security definer as
$$ update public.club_settings set features = coalesce(features, '{}') || patch where id $$;
create or replace function pg_temp.born(n text, d date) returns void language sql security definer as
$$ update public.profiles set date_of_birth = d where id = pg_temp.id(n) $$;

-- A birthday today, whatever today is (on 29 February, only leap years have one).
select pg_temp.born('31', (to_char(public.club_today(), 'YYYY')::int - case when to_char(public.club_today(), 'MM-DD') = '02-29' then 16 else 14 end || to_char(public.club_today(), '-MM-DD'))::date);

select pg_temp.ok('anon can''t ask', has_function_privilege('anon', 'public.my_childrens_birthdays()', 'execute'), false);
select pg_temp.ok('members can ask', has_function_privilege('authenticated', 'public.my_childrens_birthdays()', 'execute'), true);
select pg_temp.eq('it gives an id and a first name, never a date',
  pg_get_function_result('public.my_childrens_birthdays()'::regprocedure), 'TABLE(athlete_id uuid, first_name text)');

select pg_temp.eq('off by default: Jordan''s parent is told nothing', pg_temp.told('41'), '');
select pg_temp.features('{"celebrations": true}');

select pg_temp.eq('switch on: Jordan''s parent is told, by first name', pg_temp.told('41'), 'Jordan');
select pg_temp.eq('so is a coach who is Jordan''s guardian', pg_temp.told('42'), 'Jordan');
select pg_temp.eq('the child themselves is told by their own app, not here', pg_temp.told('31'), '');
select pg_temp.eq('Jordan''s coach is told nothing', pg_temp.told('11'), '');
select pg_temp.eq('nor the manager', pg_temp.told('13'), '');
select pg_temp.eq('nor the physio', pg_temp.told('14'), '');
select pg_temp.eq('nor the committee', pg_temp.told('23'), '');
select pg_temp.eq('nor an admin', pg_temp.told('01'), '');
select pg_temp.eq('nor another athlete', pg_temp.told('32'), '');
select pg_temp.eq('nor anyone signed out', pg_temp.told(''), '');

update public.profiles set verified_at = null where id = pg_temp.id('41');
select pg_temp.eq('an unverified parent is told nothing', pg_temp.told('41'), '');
update public.profiles set verified_at = now() where id = pg_temp.id('41');

update public.profiles set preferred_name = 'JJ' where id = pg_temp.id('31');
select pg_temp.eq('by the name they go by', pg_temp.told('41'), 'JJ');

select pg_temp.born('31', (public.club_today() - interval '14 years' - interval '1 day')::date);
select pg_temp.eq('the day after, nothing', pg_temp.told('41'), '');
select pg_temp.born('31', (public.club_today() - interval '14 years' + interval '1 day')::date);
select pg_temp.eq('the day before, nothing', pg_temp.told('41'), '');

select pg_temp.born('31', (public.club_today() - interval '20 years')::date);
update public.profiles set under_17 = false where id = pg_temp.id('31');
select pg_temp.eq('an adult child''s birthday is their own', pg_temp.told('41'), '');

-- 29 February, with the club's day set for this session only.
update public.profiles set under_17 = true where id = pg_temp.id('31');
begin;
create or replace function public.club_today() returns date language sql stable set search_path = '' as
$$ select current_setting('test.today')::date $$;
select pg_temp.born('31', '2012-02-29');
select set_config('test.today', '2027-03-01', false);
select pg_temp.eq('born on 29 February: 1 March in 2027', pg_temp.told('41'), 'JJ');
select set_config('test.today', '2027-02-28', false);
select pg_temp.eq('and not 28 February', pg_temp.told('41'), '');
select set_config('test.today', '2028-02-29', false);
select pg_temp.eq('29 February in 2028', pg_temp.told('41'), 'JJ');
select set_config('test.today', '2028-03-01', false);
select pg_temp.eq('and not 1 March in 2028', pg_temp.told('41'), '');
rollback;

select pg_temp.features('{"celebrations": false}');
select pg_temp.eq('switched off again: nothing', pg_temp.told('41'), '');
