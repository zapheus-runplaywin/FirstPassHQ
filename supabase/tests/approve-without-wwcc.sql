-- Tests for 20261129120000_approve_without_wwcc.sql: admins approve a coach,
-- manager, physio, committee member or statistician with no Working With
-- Children Check recorded, and the person is then treated exactly as one
-- whose card is missing (Matt, 29 November 2026). Nobody is treated as
-- cleared; admins and temporary helpers still need their check first.
-- Run on a fresh database with the migrations and seed-members.sql loaded.
-- Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails_with(label text, statement text, words text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then
     return case when position(words in sqlerrm) > 0 then 'PASS ' else 'FAIL ' end || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
-- has_role and can_work_with_children as member n, then back to who was signed in.
create or replace function pg_temp.has(n text, r public.app_role) returns boolean language plpgsql as
$$ declare v boolean; v_was text := current_setting('request.jwt.claim.sub', true);
   begin
     perform pg_temp.as_member(n);
     v := public.has_role(r);
     perform set_config('request.jwt.claim.sub', coalesce(v_was, ''), false);
     return v;
   end $$;
create or replace function pg_temp.cleared(n text) returns boolean language plpgsql as
$$ declare v boolean; v_was text := current_setting('request.jwt.claim.sub', true);
   begin
     perform pg_temp.as_member(n);
     v := public.can_work_with_children();
     perform set_config('request.jwt.claim.sub', coalesce(v_was, ''), false);
     return v;
   end $$;
-- Rows the signed-in member can see through the table's own access rules.
create or replace function pg_temp.sees(p_query text) returns integer language plpgsql as
$$ declare v integer;
   begin
     set local role authenticated;
     execute 'select count(*) from (' || p_query || ') q' into v;
     reset role;
     return v;
   end $$;
create or replace function pg_temp.missing() returns integer language sql as
$$ select wwcc_missing from public.admin_safety_todos() $$;
create or replace function pg_temp.people() returns integer language sql as
$$ select wwcc_people from public.admin_safety_todos() $$;

-- New people asking to join, none with a check recorded.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000081', 'new.coach@example.test', now()),
  ('00000000-0000-0000-0000-000000000082', 'new.manager@example.test', now()),
  ('00000000-0000-0000-0000-000000000083', 'new.physio@example.test', now()),
  ('00000000-0000-0000-0000-000000000084', 'new.committee@example.test', now()),
  ('00000000-0000-0000-0000-000000000085', 'new.admin@example.test', now()),
  ('00000000-0000-0000-0000-000000000086', 'new.helper@example.test', now()),
  ('00000000-0000-0000-0000-000000000087', 'new.coach.expired@example.test', now());
update public.profiles p set full_name = v.name, status = 'pending', role = 'guest',
  date_of_birth = date '1990-01-01', verified_at = now()
from (values
  ('00000000-0000-0000-0000-000000000081'::uuid, 'Nova Newcoach'),
  ('00000000-0000-0000-0000-000000000082'::uuid, 'Ollie Newmanager'),
  ('00000000-0000-0000-0000-000000000083'::uuid, 'Pip Newphysio'),
  ('00000000-0000-0000-0000-000000000084'::uuid, 'Quinn Newcommittee'),
  ('00000000-0000-0000-0000-000000000085'::uuid, 'Remy Newadmin'),
  ('00000000-0000-0000-0000-000000000086'::uuid, 'Sasha Newhelper'),
  ('00000000-0000-0000-0000-000000000087'::uuid, 'Tate Lapsedcard')
) as v(id, name)
where p.id = v.id;
update public.profiles set wwcc_number = 'WWC0087', wwcc_expires_on = public.club_today() - 10
where id = pg_temp.id('87');

select pg_temp.as_member('01');
create temp table before_counts as select pg_temp.missing() as missing, pg_temp.people() as people;

-- ---------------------------------------------------------------------------
-- Coach, manager and physio: approved, and paused as for a missing card
-- ---------------------------------------------------------------------------
select pg_temp.works('a coach with no check is approved',
  $s$ select public.admin_save_member(pg_temp.id('81'), 'coach', 'approved', '[{"team_id":"00000000-0000-0000-0000-0000000000a1"}]') $s$);
select pg_temp.works('a manager with no check is approved',
  $s$ select public.admin_save_member(pg_temp.id('82'), 'manager', 'approved', '[{"team_id":"00000000-0000-0000-0000-0000000000a1"}]') $s$);
select pg_temp.works('a physio with no check is approved',
  $s$ select public.admin_save_member(pg_temp.id('83'), 'physio', 'approved') $s$);
select pg_temp.works('a coach whose recorded card has expired is approved',
  $s$ select public.admin_save_member(pg_temp.id('87'), 'coach', 'approved') $s$);
select pg_temp.ok('they are all approved',
  (select count(*) = 4 from public.profiles where id in (pg_temp.id('81'), pg_temp.id('82'), pg_temp.id('83'), pg_temp.id('87')) and status = 'approved'), true);
select pg_temp.ok('no check was made up for them',
  (select bool_and(coalesce(trim(wwcc_number), '') = '') from public.profiles where id in (pg_temp.id('81'), pg_temp.id('82'), pg_temp.id('83'))), true);
select pg_temp.ok('the coach role is paused', pg_temp.has('81', 'coach'), false);
select pg_temp.ok('the manager role is paused', pg_temp.has('82', 'manager'), false);
select pg_temp.ok('the physio role is paused', pg_temp.has('83', 'physio'), false);
select pg_temp.ok('the coach with an expired card is paused', pg_temp.has('87', 'coach'), false);
select pg_temp.ok('the new coach is not cleared to work with children', pg_temp.cleared('81'), false);
select pg_temp.ok('nor the one with an expired card', pg_temp.cleared('87'), false);
select pg_temp.ok('a coach with a current check still coaches', pg_temp.has('11', 'coach'), true);

-- The paused coach sees no child's records through their team.
select pg_temp.as_member('81');
select pg_temp.ok('the paused coach can''t read the under 18''s injury',
  pg_temp.sees($q$select 1 from public.injuries where athlete_id = '00000000-0000-0000-0000-000000000031'$q$) = 0, true);
select pg_temp.ok('nor their check-ins',
  pg_temp.sees($q$select 1 from public.check_ins where athlete_id = '00000000-0000-0000-0000-000000000031'$q$) = 0, true);
select pg_temp.ok('nor through the coach''s injury list',
  (select count(*) = 0 from public.visible_injuries(true) where athlete_id = pg_temp.id('31')), true);

-- The admin's to-do list asks for their cards.
select pg_temp.as_member('01');
select pg_temp.ok('admin to-dos count the four as missing a check',
  pg_temp.missing() = (select missing from before_counts) + 4, true);
select pg_temp.ok('and as people to sort out',
  pg_temp.people() = (select people from before_counts) + 4, true);

-- Recording a current card lifts the pause, as for any missing card.
select pg_temp.works('the admin records the coach''s card',
  $s$ select public.admin_set_member_details(pg_temp.id('81'), date '1990-01-01', 'WWC0081', public.club_today() + 400) $s$);
select pg_temp.ok('and they can coach', pg_temp.has('81', 'coach'), true);
select pg_temp.ok('and are cleared', pg_temp.cleared('81'), true);
select pg_temp.ok('one fewer missing', pg_temp.missing() = (select missing from before_counts) + 3, true);

-- ---------------------------------------------------------------------------
-- Committee: approved, then the committee checks date decides
-- ---------------------------------------------------------------------------
select pg_temp.works('a committee member with no check or exemption is approved',
  $s$ select public.admin_save_member(pg_temp.id('84'), 'committee', 'approved') $s$);
select pg_temp.ok('before the committee checks date they hold the role, as existing committee do',
  pg_temp.has('84', 'committee'), true);
select pg_temp.ok('but they are not cleared to work with children', pg_temp.cleared('84'), false);
select pg_temp.ok('and the to-do list asks for their check',
  pg_temp.missing() = (select missing from before_counts) + 4, true);
reset role;
update public.safeguarding_settings set committee_checks_from = public.club_today() where id;
select pg_temp.as_member('01');
select pg_temp.ok('from the committee checks date the role is paused', pg_temp.has('84', 'committee'), false);
reset role;
update public.safeguarding_settings set committee_checks_from = public.club_today() + 90 where id;
select pg_temp.as_member('01');

-- ---------------------------------------------------------------------------
-- Still refused: admins and temporary helpers
-- ---------------------------------------------------------------------------
select pg_temp.fails_with('a new admin with no check is still refused',
  $s$ select public.admin_save_member(pg_temp.id('85'), 'admin', 'approved') $s$, 'before making them an admin');
select pg_temp.fails_with('nor made an admin on top of committee',
  $s$ select public.admin_save_member(pg_temp.id('84'), 'committee', 'approved', '[]', false, '{}', null, '{admin}') $s$, 'before making them an admin');
select pg_temp.ok('the admin stayed waiting',
  (select status = 'pending' from public.profiles where id = pg_temp.id('85')), true);
select pg_temp.works('with an exemption reason the admin is approved',
  $s$ select public.admin_set_wwcc_exemption(pg_temp.id('85'), 'Runs the club accounts only');
      select public.admin_save_member(pg_temp.id('85'), 'admin', 'approved') $s$);

reset role;
update public.profiles set volunteer_task = 'Canteen', volunteer_from = public.club_today(),
  volunteer_until = public.club_today() + 3 where id = pg_temp.id('86');
insert into public.policy_acknowledgements (profile_id, policy_version, statement)
select pg_temp.id('86'), coalesce((select policy_version from public.safeguarding_settings where id), '1'), 'I agree';
select pg_temp.as_member('01');
select pg_temp.fails_with('a temporary helper with no check is still refused',
  $s$ select public.admin_save_member(pg_temp.id('86'), 'volunteer', 'approved') $s$, 'before approving a temporary helper');

-- Only admins approve, as before.
select pg_temp.as_member('11');
select pg_temp.fails_with('a coach can''t approve anyone',
  $s$ select public.admin_save_member(pg_temp.id('86'), 'coach', 'approved') $s$, 'Only admins');
select pg_temp.as_member('22');
select pg_temp.fails_with('nor can a committee member',
  $s$ select public.admin_save_member(pg_temp.id('86'), 'coach', 'approved') $s$, 'Only admins');
