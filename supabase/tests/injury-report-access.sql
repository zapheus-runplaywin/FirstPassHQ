-- Tests for 20261222100000_injury_report_rules.sql. Run on a fresh database
-- with the migrations and seed-members.sql loaded. Prints one line per check.
--
-- The injury report follows the same rules as the injuries themselves
-- (INJ-9): an admin whose check has been lapsed or missing for 30 days reads
-- no under 18's injury from it, departed children included. It says who is
-- under 18, whether it was a suspected concussion, the athlete's current
-- squads and teams and how a clearance was accepted, and reading a child's
-- injury in it is logged for their parents (CS-14).
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
-- The injuries the signed-in member's report lists for an athlete, called as the app does.
create or replace function pg_temp.reported(p_body_area text) returns bigint language plpgsql as
$$ declare v bigint; begin set local role authenticated;
   select count(*) into v from public.injury_report(public.club_today() - 3650) where body_area = p_body_area;
   reset role; return v; end $$;
create or replace function pg_temp.views(n text) returns bigint language sql as
$$ select count(*) from public.record_access_log where subject_id = ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;

-- Committee checks are required from 31 days ago, so Blair Admin (02, no
-- card) is past the grace period. Jordan Junior (31, 14) has an ankle injury;
-- Kai Senior (32, 25) a suspected concussion.
insert into public.safeguarding_settings (id) values (true) on conflict (id) do nothing;
update public.safeguarding_settings set committee_checks_from = public.club_today() - 31 where id;
insert into public.injuries (athlete_id, reported_by, body_area, description, injured_on, athlete_name, concussion)
values ('00000000-0000-0000-0000-000000000032', '00000000-0000-0000-0000-000000000032', 'Head', 'Knock at training', public.club_today() - 1, 'Kai Senior', true);

-- 1. Who reads what.
select pg_temp.as_member('02');
select pg_temp.ok('admin past the grace period reads no child in the report', pg_temp.reported('Ankle') = 0, true);
select pg_temp.ok('and still reads the adult', pg_temp.reported('Head') = 1, true);
select pg_temp.ok('nothing is logged for a child left out', pg_temp.views('31') = 0, true);
select pg_temp.as_member('01');
select pg_temp.ok('screened admin reads the child in the report', pg_temp.reported('Ankle') = 1, true);
select pg_temp.ok('the report agrees with the injuries the admin can open',
  (select array_agg(id order by id) from public.injury_report(public.club_today() - 3650))
    = (select array_agg(id order by id) from public.visible_injuries(true)), true);
update public.safeguarding_settings set committee_checks_from = public.club_today() - 10 where id;
select pg_temp.as_member('02');
select pg_temp.ok('admin within the grace period still reads the child', pg_temp.reported('Ankle') = 1, true);
update public.safeguarding_settings set committee_checks_from = public.club_today() - 31 where id;
select pg_temp.as_member('22');
select pg_temp.ok('committee member gets no report', pg_temp.reported('Head') = 0, true);
select pg_temp.as_member('11');
select pg_temp.ok('coach gets no report', pg_temp.reported('Head') = 0, true);
select pg_temp.as_member('14');
select pg_temp.ok('physio gets no report', pg_temp.reported('Head') = 0, true);
select pg_temp.as_member('41');
select pg_temp.ok('parent gets no report', pg_temp.reported('Ankle') = 0, true);
select pg_temp.as_member('31');
select pg_temp.ok('athlete gets no report', pg_temp.reported('Ankle') = 0, true);

-- 2. Reading a child's injury in the report is logged once for each admin.
select pg_temp.ok('logged for the child once for each of the two admins', pg_temp.views('31') = 2, true);
select pg_temp.as_member('01');
select pg_temp.ok('a reload within 30 minutes', pg_temp.reported('Ankle') = 1, true);
select pg_temp.ok('isn''t logged again', pg_temp.views('31') = 2, true);
select pg_temp.ok('adults aren''t logged', pg_temp.views('32') = 0, true);
select pg_temp.as_member('41');
select pg_temp.ok('the parent sees an admin read it, with no single injury named',
  (select bool_and(kind = 'injury' and record_id is null and viewer_role = 'Admin') from public.record_access_history('00000000-0000-0000-0000-000000000031')), true);

-- 3. What it says about each injury.
select pg_temp.as_member('01');
select pg_temp.ok('the child is marked under 18, not a concussion',
  (select under_18 and not concussion from public.injury_report(public.club_today() - 30) where body_area = 'Ankle'), true);
select pg_temp.ok('the adult isn''t, and has the suspected concussion',
  (select concussion and not under_18 from public.injury_report(public.club_today() - 30) where body_area = 'Head'), true);
select pg_temp.ok('current squads and teams as an athlete, archived ones left out',
  (select r.team_ids = array(select tm.team_id from public.team_members tm join public.teams t on t.id = tm.team_id
     where tm.profile_id = '00000000-0000-0000-0000-000000000031' and tm.team_role = 'athlete' and not t.archived order by tm.team_id)
     and cardinality(r.team_ids) > 0
   from public.injury_report(public.club_today() - 30) r where body_area = 'Ankle'), true);
select pg_temp.ok('an injury not cleared needs no acceptance yet',
  (select acceptance is null from public.injury_report(public.club_today() - 30) where body_area = 'Ankle'), true);
update public.injuries set status = 'cleared', cleared_at = now(), cleared_by_physio = true where body_area = 'Head';
select pg_temp.ok('a physio''s clearance waiting for the committee',
  (select acceptance = 'waiting' from public.injury_report(public.club_today() - 30) where body_area = 'Head'), true);
update public.injuries set committee_accepted_at = now(), committee_accepted_by_name = 'Harper Committee' where body_area = 'Head';
select pg_temp.ok('accepted by the committee, by name',
  (select acceptance = 'accepted' and accepted_by_name = 'Harper Committee' from public.injury_report(public.club_today() - 30) where body_area = 'Head'), true);
update public.injuries set accepted_automatically = true, committee_accepted_by_name = null where body_area = 'Head';
select pg_temp.ok('accepted automatically by HQ',
  (select acceptance = 'automatic' and accepted_by_name is null from public.injury_report(public.club_today() - 30) where body_area = 'Head'), true);

-- 4. After the child leaves, the same admins are refused.
select pg_temp.as_member('31');
select pg_temp.works('child deletes their account', 'select public.delete_my_account()');
select pg_temp.as_member('02');
select pg_temp.ok('admin past the grace period reads no departed child', pg_temp.reported('Ankle') = 0, true);
select pg_temp.as_member('01');
select pg_temp.ok('screened admin still does, marked under 18',
  (select under_18 and athlete_left_at is not null and team_ids = '{}' from public.injury_report(public.club_today() - 3650) where body_area = 'Ankle'), true);

-- 5. The function stays closed to people who aren't signed in.
select pg_temp.ok('anon cannot call injury_report', has_function_privilege('anon', 'public.injury_report(date)', 'execute'), false);
