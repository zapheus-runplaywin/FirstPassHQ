-- Tests for 20261213100000_temporary_team_places.sql: temporary team places,
-- bringing athletes in for a tour, Not touring, and tours for squads
-- (docs/specs/tours.md, TOUR-9 to TOUR-12). Who may do each, both ways; the
-- athlete keeping their own team; the place following the tour's days and
-- ending by itself; naming a team or saving a member leaving it alone; and
-- who sees the roster. Run on a fresh database with the migrations and
-- seed-members.sql loaded. Prints one line per check.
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
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
create temp table ids (name text primary key, id uuid);
grant all on ids to public;
create or replace function pg_temp.get(n text) returns uuid language sql as $$ select id from ids where name = n $$;
create or replace function pg_temp.roster(p_team text) returns jsonb language sql as
$$ select public.tour_roster((select id from ids where name = 'tour'), ('00000000-0000-0000-0000-0000000000' || p_team)::uuid) $$;
create or replace function pg_temp.choices() returns text language sql as
$$ select coalesce(string_agg(c ->> 'name', ', ' order by c ->> 'name'), '')
   from jsonb_array_elements(public.tour_bring_in_choices((select id from ids where name = 'tour'), '00000000-0000-0000-0000-0000000000a2')) c $$;
create or replace function pg_temp.in_team(p_team text, p_member text) returns text language sql as
$$ select coalesce(string_agg(case when temporary_place_id is null then 'permanent' else 'temporary' end, ','), 'none')
   from public.team_members
   where team_id = ('00000000-0000-0000-0000-0000000000' || p_team)::uuid
     and profile_id = ('00000000-0000-0000-0000-0000000000' || p_member)::uuid and team_role = 'athlete' $$;

insert into public.club_settings (id) values (true) on conflict do nothing;
update public.club_settings set features = features || '{"tours": true}'::jsonb where id;

-- Sample Squad (a1) has Sample Team (a2, Casey head coach, Emery manager,
-- Jordan 14) and two more teams: Team B (a3, Kai) and Team C (a4, Riley).
-- Sky plays in Other Squad (b1). Logan is Jordan's parent.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000051', 'riley@example.test', now()),
  ('00000000-0000-0000-0000-000000000052', 'sky@example.test', now());
update public.profiles set status = 'approved', role = 'athlete', full_name = 'Riley Reserve',
  date_of_birth = public.club_today() - interval '20 years', verified_at = now() where id = pg_temp.m('51');
update public.profiles set status = 'approved', role = 'athlete', full_name = 'Sky Outside',
  date_of_birth = public.club_today() - interval '22 years', verified_at = now() where id = pg_temp.m('52');
insert into public.teams (id, name, kind, squad_id, sort_order) values
  ('00000000-0000-0000-0000-0000000000a3', 'Team B', 'team', '00000000-0000-0000-0000-0000000000a1', 3),
  ('00000000-0000-0000-0000-0000000000a4', 'Team C', 'team', '00000000-0000-0000-0000-0000000000a1', 4);
insert into public.teams (id, name, kind, sort_order) values
  ('00000000-0000-0000-0000-0000000000b1', 'Other Squad', 'squad', 5);
insert into public.team_members (team_id, profile_id, team_role, selection) values
  (pg_temp.m('a2'), pg_temp.m('13'), 'manager', null),
  (pg_temp.m('a3'), pg_temp.m('32'), 'athlete', 'touring'),
  (pg_temp.m('a1'), pg_temp.m('51'), 'athlete', null),
  (pg_temp.m('a4'), pg_temp.m('51'), 'athlete', 'touring'),
  (pg_temp.m('b1'), pg_temp.m('52'), 'athlete', null)
on conflict do nothing;

-- Nothing is read or written directly.
select pg_temp.ok('members cannot read temporary places directly', has_table_privilege('authenticated', 'public.team_temporary_places', 'select,insert,update,delete'), false);
select pg_temp.ok('members cannot read who isn''t touring directly', has_table_privilege('authenticated', 'public.tour_not_touring', 'select,insert,update,delete'), false);
select pg_temp.ok('signed-out visitors cannot bring anyone in', has_function_privilege('anon', 'public.bring_in_for_tour(uuid, uuid, uuid)', 'execute'), false);
select pg_temp.ok('members cannot run the sync themselves', has_function_privilege('authenticated', 'public.sync_temporary_places()', 'execute'), false);

-- A tour for Sample Team and Team B, today and the next two days, with no
-- bringing in.
select pg_temp.as_member('01');
insert into ids select 'tour', public.admin_save_tour(null, 'Diamonds weekend', public.club_today(), public.club_today() + 2,
  array[pg_temp.m('a2'), pg_temp.m('a3')]);
select pg_temp.ok('a new tour brings nobody in', (select bring_in or bring_in_outside from public.tours where id = pg_temp.get('tour')), false);

select pg_temp.as_member('11');
select pg_temp.fails('the head coach cannot bring anyone in while the tour doesn''t allow it',
  $$select public.bring_in_for_tour(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('51'))$$);
select pg_temp.ok('and is offered nobody', public.tour_bring_in_choices(pg_temp.get('tour'), pg_temp.m('a2')) is null, true);

-- The admin lets the tour bring athletes in, from the squad only.
select pg_temp.as_member('01');
select pg_temp.works('an admin turns on Bring in athletes',
  $$select public.admin_save_tour(pg_temp.get('tour'), 'Diamonds weekend', public.club_today(), public.club_today() + 2,
    array[pg_temp.m('a2'), pg_temp.m('a3')], true, 2, 1, false)$$);

select pg_temp.as_member('11');
select pg_temp.ok('the head coach is offered the squad''s Riley only (not Kai, touring with Team B; not Sky, outside the squad; not Jordan, already in)',
  pg_temp.choices() = 'Riley Reserve', true);
select pg_temp.ok('the head coach can bring in', (pg_temp.roster('a2') ->> 'can_bring_in')::boolean, true);
select pg_temp.as_member('13');
select pg_temp.fails('the manager cannot bring anyone in',
  $$select public.bring_in_for_tour(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('51'))$$);
select pg_temp.ok('the manager is not offered the button', (pg_temp.roster('a2') ->> 'can_bring_in')::boolean, false);
select pg_temp.as_member('12');
select pg_temp.fails('an assistant coach of the squad cannot bring anyone in',
  $$select public.bring_in_for_tour(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('51'))$$);
select pg_temp.as_member('31');
select pg_temp.fails('an athlete cannot bring anyone in',
  $$select public.bring_in_for_tour(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('51'))$$);
select pg_temp.as_member('22');
select pg_temp.fails('the committee cannot bring anyone in',
  $$select public.bring_in_for_tour(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('51'))$$);
select pg_temp.as_member('11');
select pg_temp.fails('nobody moves between touring teams: Kai can''t be brought in from Team B',
  $$select public.bring_in_for_tour(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('32'))$$);
select pg_temp.fails('Sky, outside the squad, can''t be brought in yet',
  $$select public.bring_in_for_tour(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('52'))$$);

-- Riley is brought in.
select pg_temp.works('the head coach brings Riley in',
  $$select public.bring_in_for_tour(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('51'))$$);
select pg_temp.ok('Riley''s place runs from 2 days before the tour to 1 day after',
  (select starts_on = public.club_today() - 2 and ends_on = public.club_today() + 3
   from public.team_temporary_places where profile_id = pg_temp.m('51')), true);
select pg_temp.ok('Riley is in Sample Team now, on a temporary place', pg_temp.in_team('a2', '51') = 'temporary', true);
select pg_temp.ok('and keeps Team C, her own team', pg_temp.in_team('a4', '51') = 'permanent', true);
select pg_temp.ok('the place says its last day',
  (select temporary_until = public.club_today() + 3 from public.team_members where team_id = pg_temp.m('a2') and profile_id = pg_temp.m('51')), true);
select pg_temp.ok('Riley is on the roster, marked brought in',
  exists (select 1 from jsonb_array_elements(pg_temp.roster('a2') -> 'people') p
          where p ->> 'id' = pg_temp.m('51')::text and (p ->> 'brought_in')::boolean), true);
select pg_temp.ok('Riley is offered no more', position('Riley' in pg_temp.choices()) = 0, true);

select pg_temp.as_member('51');
select pg_temp.ok('Riley sees the tour and the roster', pg_temp.roster('a2') is not null
  and jsonb_array_length(public.tour_list()) = 1, true);

-- The manager gives Riley a task.
select pg_temp.as_member('13');
insert into ids select 'task', public.save_tour_task(pg_temp.get('tour'), pg_temp.m('a2'), null, 'Collect the team bag', 'once', public.club_today(), null);
insert into ids select 'bag', d.id from public.tour_task_days d where d.task_id = pg_temp.get('task');
select pg_temp.works('the manager gives Riley a task',
  $$select public.assign_tour_task_day(pg_temp.get('bag'), pg_temp.m('51'))$$);

-- The admin also allows athletes from outside the squad.
select pg_temp.as_member('01');
select pg_temp.works('an admin allows athletes from outside the squad',
  $$select public.admin_save_tour(pg_temp.get('tour'), 'Diamonds weekend', public.club_today(), public.club_today() + 2,
    array[pg_temp.m('a2'), pg_temp.m('a3')], true, 2, 1, true)$$);
select pg_temp.as_member('11');
select pg_temp.ok('now Sky is offered, still not Kai', pg_temp.choices() = 'Sky Outside', true);

-- Moving the tour's days moves Riley's place.
select pg_temp.as_member('01');
select pg_temp.works('an admin makes the tour a day longer',
  $$select public.admin_save_tour(pg_temp.get('tour'), 'Diamonds weekend', public.club_today(), public.club_today() + 3,
    array[pg_temp.m('a2'), pg_temp.m('a3')], true, 2, 1, true)$$);
select pg_temp.ok('Riley''s place moves with it',
  (select starts_on = public.club_today() - 2 and ends_on = public.club_today() + 4
   from public.team_temporary_places where profile_id = pg_temp.m('51')), true);
select pg_temp.fails('Bring in athletes can''t be turned off while Riley is brought in',
  $$select public.admin_save_tour(pg_temp.get('tour'), 'Diamonds weekend', public.club_today(), public.club_today() + 3,
    array[pg_temp.m('a2'), pg_temp.m('a3')], false)$$);
select pg_temp.fails('Sample Team can''t come off the tour while Riley is brought in',
  $$select public.admin_save_tour(pg_temp.get('tour'), 'Diamonds weekend', public.club_today(), public.club_today() + 3,
    array[pg_temp.m('a3')])$$);
select pg_temp.works('saving with the old five values keeps the options',
  $$select public.admin_save_tour(pg_temp.get('tour'), 'Diamonds weekend', public.club_today(), public.club_today() + 3,
    array[pg_temp.m('a2'), pg_temp.m('a3')])$$);
select pg_temp.ok('Bring in athletes and outside the squad are still on',
  (select bring_in and bring_in_outside from public.tours where id = pg_temp.get('tour')), true);

-- Naming the teams and saving Riley leave her temporary place alone.
select pg_temp.works('an admin names Sample Team without Riley',
  $$select public.admin_set_team_members(pg_temp.m('a2'), jsonb_build_array(
    jsonb_build_object('profile_id', pg_temp.m('31')), jsonb_build_object('profile_id', pg_temp.m('11')),
    jsonb_build_object('profile_id', pg_temp.m('13'))))$$);
select pg_temp.ok('Riley is still in Sample Team, temporary', pg_temp.in_team('a2', '51') = 'temporary', true);
select pg_temp.works('an admin names Team C with Riley',
  $$select public.admin_set_team_members(pg_temp.m('a4'), jsonb_build_array(jsonb_build_object('profile_id', pg_temp.m('51'))))$$);
select pg_temp.ok('naming her own team leaves the temporary place', pg_temp.in_team('a2', '51') = 'temporary'
  and pg_temp.in_team('a4', '51') = 'permanent', true);
select pg_temp.ok('the one-team rule still holds for permanent places',
  pg_temp.fails('x', $$insert into public.team_members (team_id, profile_id, team_role, selection)
    values (pg_temp.m('a3'), pg_temp.m('51'), 'athlete', 'touring')$$) like 'PASS%', true);

-- Not touring: Jordan can't make it.
select pg_temp.as_member('31');
select pg_temp.fails('an athlete cannot mark anyone Not touring',
  $$select public.set_not_touring(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('31'), true)$$);
select pg_temp.as_member('14');
select pg_temp.fails('a physio cannot mark anyone Not touring',
  $$select public.set_not_touring(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('31'), true)$$);
select pg_temp.as_member('13');
select pg_temp.works('the manager gives Jordan a task first',
  $$select public.assign_tour_task_day(pg_temp.get('bag'), pg_temp.m('31'))$$);
select pg_temp.works('the manager marks Jordan Not touring',
  $$select public.set_not_touring(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('31'), true)$$);
select pg_temp.ok('Jordan''s task goes back to be given out',
  (select assignee_id is null from public.tour_task_days where id = pg_temp.get('bag')), true);
select pg_temp.ok('Jordan is off the roster and listed as not touring',
  not exists (select 1 from jsonb_array_elements(pg_temp.roster('a2') -> 'people') p where p ->> 'id' = pg_temp.m('31')::text)
  and (pg_temp.roster('a2') -> 'not_touring') @> jsonb_build_array(jsonb_build_object('id', pg_temp.m('31'))), true);
select pg_temp.fails('Jordan can''t be given a task now',
  $$select public.assign_tour_task_day(pg_temp.get('bag'), pg_temp.m('31'))$$);
select pg_temp.fails('a brought-in athlete can''t be marked Not touring (take them off instead)',
  $$select public.set_not_touring(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('51'), true)$$);
select pg_temp.as_member('31');
select pg_temp.ok('Jordan no longer sees the tour', pg_temp.roster('a2') is null and public.tour_list() = '[]'::jsonb, true);
select pg_temp.as_member('41');
select pg_temp.ok('nor does Logan, his parent', pg_temp.roster('a2') is null, true);
select pg_temp.as_member('31');
select pg_temp.ok('Jordan is still in Sample Team', pg_temp.in_team('a2', '31') = 'permanent', true);
select pg_temp.as_member('11');
select pg_temp.works('the head coach puts Jordan back on the tour',
  $$select public.set_not_touring(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('31'), false)$$);
select pg_temp.as_member('31');
select pg_temp.ok('Jordan sees the tour again', pg_temp.roster('a2') is not null, true);
select pg_temp.as_member('01');
select pg_temp.works('an admin can mark Not touring too',
  $$select public.set_not_touring(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('31'), true)$$);
select public.set_not_touring(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('31'), false);

-- The place ends by itself.
reset request.jwt.claim.sub;
update public.team_temporary_places set starts_on = public.club_today() - 9, ends_on = public.club_today() - 1
where profile_id = pg_temp.m('51');
select pg_temp.ok('after its last day the sync takes Riley out of Sample Team', public.sync_temporary_places() >= 1
  and pg_temp.in_team('a2', '51') = 'none', true);
select pg_temp.ok('and Team C is still hers', pg_temp.in_team('a4', '51') = 'permanent', true);
update public.team_temporary_places set starts_on = public.club_today() + 1, ends_on = public.club_today() + 4
where profile_id = pg_temp.m('51');
select pg_temp.ok('a place not started yet adds nothing', public.sync_temporary_places() = 0
  and pg_temp.in_team('a2', '51') = 'none', true);
select pg_temp.as_member('13');
select pg_temp.ok('but Riley can be given tasks ahead', exists (
  select 1 from jsonb_array_elements(pg_temp.roster('a2') -> 'people') p where p ->> 'id' = pg_temp.m('51')::text), true);
reset request.jwt.claim.sub;
update public.team_temporary_places set starts_on = public.club_today() - 1 where profile_id = pg_temp.m('51');
select pg_temp.ok('once it starts the sync adds her', public.sync_temporary_places() = 1
  and pg_temp.in_team('a2', '51') = 'temporary', true);

-- Taking Riley off.
select pg_temp.as_member('13');
select public.assign_tour_task_day(pg_temp.get('bag'), pg_temp.m('51'));
select pg_temp.fails('the manager cannot take a brought-in athlete off',
  $$select public.take_off_tour(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('51'))$$);
select pg_temp.as_member('11');
select pg_temp.works('the head coach takes Riley off',
  $$select public.take_off_tour(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('51'))$$);
select pg_temp.ok('her place and her row in Sample Team are gone', pg_temp.in_team('a2', '51') = 'none'
  and not exists (select 1 from public.team_temporary_places where profile_id = pg_temp.m('51')), true);
select pg_temp.ok('her task goes back to be given out',
  (select assignee_id is null from public.tour_task_days where id = pg_temp.get('bag')), true);

-- Squads tour too.
select pg_temp.as_member('01');
insert into ids select 'camp', public.admin_save_tour(null, 'Squad camp', public.club_today(), public.club_today() + 1,
  array[pg_temp.m('a1')], true);
select pg_temp.ok('a squad tours', exists (select 1 from public.tour_teams where tour_id = pg_temp.get('camp') and team_id = pg_temp.m('a1')), true);
select pg_temp.as_member('32');
select pg_temp.ok('Kai, in the squad, sees the squad''s roster',
  public.tour_roster(pg_temp.get('camp'), pg_temp.m('a1')) is not null, true);
select pg_temp.as_member('01');
select pg_temp.ok('nobody is brought into a squad', public.can_bring_in_for_tour(pg_temp.get('camp'), pg_temp.m('a1')), false);

-- Off again: nothing new.
update public.club_settings set features = features || '{"tours": false}'::jsonb where id;
select pg_temp.as_member('11');
select pg_temp.fails('while Tours is off nobody is brought in',
  $$select public.bring_in_for_tour(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('51'))$$);
