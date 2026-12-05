-- Tests for 20261205340000_team_injury_markers.sql: an Injured or Cleared
-- marker beside an athlete's name, with no details, for their squad's or
-- team's coaches, managers and physios, and the committee and admins who see
-- their injuries; never teammates or parents (Matt, 5 December 2026).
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
-- The marker the signed-in member gets for an athlete on a squad or team.
create or replace function pg_temp.marker(p_team text, p_athlete text) returns text language sql as
$$ select marker from public.team_injury_markers(('00000000-0000-0000-0000-0000000000' || p_team)::uuid) where athlete_id = pg_temp.id(p_athlete) $$;
create or replace function pg_temp.count_for(p_team text) returns bigint language sql as
$$ select count(*) from public.team_injury_markers(('00000000-0000-0000-0000-0000000000' || p_team)::uuid) $$;

insert into public.club_settings (id) values (true) on conflict (id) do nothing;
insert into public.safeguarding_settings (id) values (true) on conflict (id) do nothing;

-- Kai hurts his calf too. Jordan's ankle is in the sample club already.
insert into public.injuries (athlete_id, reported_by, body_area, description, injured_on, athlete_name)
values (pg_temp.id('32'), pg_temp.id('32'), 'Calf', 'Pulled it', public.club_today() - 5, 'Kai Senior');
select set_config('request.jwt.claim.sub', '', false);

select pg_temp.ok('members can call it', has_function_privilege('authenticated', 'public.team_injury_markers(uuid)', 'execute'), true);
select pg_temp.ok('anon cannot', has_function_privilege('anon', 'public.team_injury_markers(uuid)', 'execute'), false);

-- ---------------------------------------------------------------------------
-- The squad's staff see who is injured
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.ok('before a parent consents, the coach gets no marker for Jordan, who is under 18', pg_temp.marker('a1', '31') is null, true);
select pg_temp.as_member('01');
select pg_temp.ok('an admin does', pg_temp.marker('a1', '31') = 'injured', true);
select pg_temp.as_member('41');
select pg_temp.works('Logan gives health consent', $$select public.set_child_consent(pg_temp.id('31'), true, true)$$);
select pg_temp.as_member('11');
select pg_temp.ok('the coach sees Jordan injured', pg_temp.marker('a1', '31') = 'injured', true);
select pg_temp.ok('and Kai', pg_temp.marker('a1', '32') = 'injured', true);
select pg_temp.ok('since the day Jordan was hurt', (select since = public.club_today() - 3 from public.team_injury_markers('00000000-0000-0000-0000-0000000000a1') where athlete_id = pg_temp.id('31')), true);
select pg_temp.ok('only a marker: athlete, marker and day, nothing from the record', (select proargnames = array['p_team_id', 'athlete_id', 'marker', 'since'] from pg_proc where proname = 'team_injury_markers'), true);
select pg_temp.ok('the team picked from the squad shows Jordan too', pg_temp.marker('a2', '31') = 'injured', true);
select pg_temp.as_member('13');
select pg_temp.ok('the manager sees Jordan injured', pg_temp.marker('a1', '31') = 'injured', true);
select pg_temp.as_member('14');
select pg_temp.ok('the squad physio sees Jordan injured', pg_temp.marker('a1', '31') = 'injured', true);

-- ---------------------------------------------------------------------------
-- Nobody else on the team, and no parents
-- ---------------------------------------------------------------------------
select pg_temp.as_member('32');
select pg_temp.ok('a teammate sees no markers', pg_temp.count_for('a1') = 0, true);
select pg_temp.as_member('31');
select pg_temp.ok('Jordan sees no markers for the squad', pg_temp.count_for('a1') = 0, true);
select pg_temp.as_member('41');
select pg_temp.ok('a parent sees no markers', pg_temp.count_for('a1') = 0, true);
select pg_temp.as_member('12');
select pg_temp.ok('a coach whose check has lapsed sees none', pg_temp.count_for('a1') = 0, true);
update public.profiles set stood_down_at = now() where id = pg_temp.id('13');
select pg_temp.as_member('13');
select pg_temp.ok('a stood-down manager sees none', pg_temp.count_for('a1') = 0, true);
update public.profiles set stood_down_at = null where id = pg_temp.id('13');

-- ---------------------------------------------------------------------------
-- The committee and admins, under the child-safety rules
-- ---------------------------------------------------------------------------
select pg_temp.as_member('22');
select pg_temp.ok('a committee member without a check sees Kai', pg_temp.marker('a1', '32') = 'injured', true);
select pg_temp.ok('but not Jordan, who is under 18', pg_temp.marker('a1', '31') is null, true);
select pg_temp.as_member('01');
select pg_temp.ok('an admin sees Jordan', pg_temp.marker('a1', '31') = 'injured', true);

-- ---------------------------------------------------------------------------
-- Cleared for 14 days, then nothing
-- ---------------------------------------------------------------------------
update public.injuries set status = 'cleared', cleared_at = now() where body_area = 'Ankle';
select pg_temp.as_member('11');
select pg_temp.ok('once cleared, Jordan shows Cleared', pg_temp.marker('a1', '31') = 'cleared', true);
select pg_temp.ok('since the day it was cleared', (select since = public.club_today() from public.team_injury_markers('00000000-0000-0000-0000-0000000000a1') where athlete_id = pg_temp.id('31')), true);
update public.injuries set cleared_at = now() - interval '20 days' where body_area = 'Ankle';
select pg_temp.ok('after 14 days, nothing', pg_temp.marker('a1', '31') is null, true);
update public.injuries set cleared_at = now() where body_area = 'Ankle';
insert into public.injuries (athlete_id, reported_by, body_area, description, injured_on, athlete_name)
values (pg_temp.id('31'), pg_temp.id('31'), 'Wrist', 'Jarred it', public.club_today(), 'Jordan Junior');
select pg_temp.ok('a new injury shows Injured over a recent clearance', pg_temp.marker('a1', '31') = 'injured', true);
update public.injuries set athlete_left_at = now() where athlete_id = pg_temp.id('32');
select pg_temp.ok('an athlete who has left shows nothing', pg_temp.marker('a1', '32') is null, true);
