-- Tests for 20261218300000_tour_training_partners.sql: a touring team's
-- training partners stay off the tour unless they are elevated for it
-- (docs/specs/tours.md, TOUR-2 and TOUR-13). Who sees the tour, its roster,
-- its to-dos and its calendar list, both ways; who may elevate; tasks; and
-- a task given out before the change. Run on a fresh database with the
-- migrations and seed-members.sql loaded. Prints one line per check.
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
create or replace function pg_temp.roster() returns jsonb language sql as
$$ select public.tour_roster((select id from ids where name = 'tour'), '00000000-0000-0000-0000-0000000000a2'::uuid) $$;
create or replace function pg_temp.on_roster(p_member text) returns boolean language sql as
$$ select exists (select 1 from jsonb_array_elements(pg_temp.roster() -> 'people') p
     where p ->> 'id' = '00000000-0000-0000-0000-0000000000' || p_member) $$;
create or replace function pg_temp.sees_tour() returns boolean language sql as
$$ select pg_temp.roster() is not null
     and jsonb_array_length(public.tour_list()) > 0
     and (public.tours_home() ->> 'has_tours')::boolean $$;
create or replace function pg_temp.tour_todos(p_member text) returns int language sql as
$$ select count(*)::int from public.member_todos(('00000000-0000-0000-0000-0000000000' || p_member)::uuid) where todo_key like 'tour-%' $$;

insert into public.club_settings (id) values (true) on conflict do nothing;
update public.club_settings set features = features || '{"tours": true}'::jsonb where id;

-- Sample Team (a2): Casey head coach, Emery manager, Jordan (14) touring.
-- Toni (15) is a training partner in it, and Pat is Toni's verified parent.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000061', 'toni@example.test', now()),
  ('00000000-0000-0000-0000-000000000062', 'pat@example.test', now());
update public.profiles set status = 'approved', role = 'athlete', full_name = 'Toni Partner',
  date_of_birth = public.club_today() - interval '15 years', verified_at = now() where id = pg_temp.m('61');
update public.profiles set status = 'approved', role = 'guardian', full_name = 'Pat Parent',
  verified_at = now() where id = pg_temp.m('62');
insert into public.team_members (team_id, profile_id, team_role, selection) values
  (pg_temp.m('a2'), pg_temp.m('13'), 'manager', null),
  (pg_temp.m('a1'), pg_temp.m('61'), 'athlete', null),
  (pg_temp.m('a2'), pg_temp.m('61'), 'athlete', 'training_partner')
on conflict do nothing;
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.m('62'), pg_temp.m('61'));

select pg_temp.ok('members cannot read who is elevated directly',
  has_table_privilege('authenticated', 'public.tour_elevated', 'select,insert,update,delete'), false);
select pg_temp.ok('signed-out visitors cannot elevate anyone',
  has_function_privilege('anon', 'public.set_tour_elevated(uuid, uuid, uuid, boolean)', 'execute'), false);

-- A tour for Sample Team, today and the next two days.
select pg_temp.as_member('01');
insert into ids select 'tour', public.admin_save_tour(null, 'Diamonds weekend', public.club_today(), public.club_today() + 2,
  array[pg_temp.m('a2')]);

-- Before anyone elevates Toni.
select pg_temp.as_member('31');
select pg_temp.ok('Jordan, a touring athlete, sees the tour', pg_temp.sees_tour(), true);
select pg_temp.as_member('61');
select pg_temp.ok('Toni, a training partner, does not see the roster', pg_temp.roster() is null, true);
select pg_temp.ok('nor the tour on the calendar', jsonb_array_length(public.tour_list()) = 0, true);
select pg_temp.ok('nor the Tours card', (public.tours_home() ->> 'has_tours')::boolean, false);
select pg_temp.as_member('62');
select pg_temp.ok('Pat, Toni''s parent, does not see it either', pg_temp.roster() is null
  and jsonb_array_length(public.tour_list()) = 0, true);
select pg_temp.as_member('41');
select pg_temp.ok('Logan, Jordan''s parent, still sees it', pg_temp.roster() is not null, true);

select pg_temp.as_member('13');
select pg_temp.ok('Toni is not on the roster', pg_temp.on_roster('61'), false);
select pg_temp.ok('Jordan is', pg_temp.on_roster('31'), true);
select pg_temp.ok('the manager is not shown the training partners left at home',
  jsonb_array_length(pg_temp.roster() -> 'training_partners') = 0, true);
insert into ids select 'task', public.save_tour_task(pg_temp.get('tour'), pg_temp.m('a2'), null, 'Collect the team bag', 'once', public.club_today(), null);
insert into ids select 'bag', d.id from public.tour_task_days d where d.task_id = pg_temp.get('task');
select pg_temp.fails('the manager cannot give Toni a task',
  $$select public.assign_tour_task_day(pg_temp.get('bag'), pg_temp.m('61'))$$);
select pg_temp.fails('nor share one out to Toni',
  $$select public.share_out_tour_task(pg_temp.get('task'), array[pg_temp.m('61')])$$);

-- Who can elevate a training partner.
select pg_temp.as_member('13');
select pg_temp.ok('the manager is not offered elevating', (pg_temp.roster() ->> 'can_elevate')::boolean, false);
select pg_temp.fails('the manager cannot elevate Toni',
  $$select public.set_tour_elevated(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('61'), true)$$);
select pg_temp.as_member('12');
select pg_temp.fails('an assistant coach of the squad cannot elevate Toni',
  $$select public.set_tour_elevated(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('61'), true)$$);
select pg_temp.as_member('31');
select pg_temp.fails('an athlete cannot elevate Toni',
  $$select public.set_tour_elevated(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('61'), true)$$);
select pg_temp.as_member('61');
select pg_temp.fails('Toni cannot elevate herself',
  $$select public.set_tour_elevated(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('61'), true)$$);
select pg_temp.as_member('62');
select pg_temp.fails('Pat cannot elevate Toni',
  $$select public.set_tour_elevated(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('61'), true)$$);
select pg_temp.as_member('22');
select pg_temp.fails('the committee cannot elevate Toni',
  $$select public.set_tour_elevated(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('61'), true)$$);

select pg_temp.as_member('11');
select pg_temp.ok('the head coach is offered elevating', (pg_temp.roster() ->> 'can_elevate')::boolean, true);
select pg_temp.ok('and sees Toni among the training partners left at home',
  exists (select 1 from jsonb_array_elements(pg_temp.roster() -> 'training_partners') t
          where t ->> 'id' = pg_temp.m('61')::text), true);
select pg_temp.fails('only the team''s training partners are elevated: not Jordan, touring already',
  $$select public.set_tour_elevated(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('31'), true)$$);
select pg_temp.fails('nor Kai, who isn''t in the team',
  $$select public.set_tour_elevated(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('32'), true)$$);
select pg_temp.works('the head coach elevates Toni for the tour',
  $$select public.set_tour_elevated(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('61'), true)$$);
select pg_temp.ok('Toni is on the roster, marked elevated',
  exists (select 1 from jsonb_array_elements(pg_temp.roster() -> 'people') p
          where p ->> 'id' = pg_temp.m('61')::text and (p ->> 'elevated')::boolean), true);
select pg_temp.ok('and no longer listed as left at home',
  jsonb_array_length(pg_temp.roster() -> 'training_partners') = 0, true);

select pg_temp.as_member('61');
select pg_temp.ok('Toni now sees the tour, its card and its calendar entry', pg_temp.sees_tour(), true);
select pg_temp.as_member('62');
select pg_temp.ok('and so does Pat', pg_temp.roster() is not null and jsonb_array_length(public.tour_list()) = 1, true);

-- Elevated, Toni can be given tasks, and Pat gets the to-do copy.
select pg_temp.as_member('13');
select pg_temp.works('the manager gives Toni the team bag',
  $$select public.assign_tour_task_day(pg_temp.get('bag'), pg_temp.m('61'))$$);
select pg_temp.ok('Toni has tour to-dos', pg_temp.tour_todos('61') > 0, true);
select pg_temp.ok('Pat has a copy', pg_temp.tour_todos('62') > 0, true);

-- Another tour: elevating is for one tour only.
select pg_temp.as_member('01');
insert into ids select 'tour2', public.admin_save_tour(null, 'Nationals', public.club_today() + 10, public.club_today() + 12,
  array[pg_temp.m('a2')]);
select pg_temp.ok('Toni is not on the other tour',
  public.tour_is_on(pg_temp.get('tour2'), pg_temp.m('a2'), pg_temp.m('61')), false);

-- An admin can take the elevation back; Toni's task goes back to be given out.
select pg_temp.works('an admin takes Toni off the tour',
  $$select public.set_tour_elevated(pg_temp.get('tour'), pg_temp.m('a2'), pg_temp.m('61'), false)$$);
select pg_temp.ok('Toni''s task goes back to be given out',
  (select assignee_id is null from public.tour_task_days where id = pg_temp.get('bag')), true);
select pg_temp.as_member('61');
select pg_temp.ok('Toni no longer sees the tour', pg_temp.roster() is null, true);
select pg_temp.ok('and has no tour to-dos', pg_temp.tour_todos('61') = 0, true);
select pg_temp.as_member('62');
select pg_temp.ok('nor does Pat', pg_temp.roster() is null and pg_temp.tour_todos('62') = 0, true);

-- A task day given to a training partner before this change: nobody is told
-- and the roster shows it as not given out, with nothing overwritten.
update public.tour_task_days set assignee_id = pg_temp.m('61'), assigned_at = now() where id = pg_temp.get('bag');
select pg_temp.as_member('13');
select pg_temp.ok('the roster shows the day not given out',
  (select d ->> 'assignee_id' is null from jsonb_array_elements(pg_temp.roster() -> 'days') d
   where d ->> 'id' = pg_temp.get('bag')::text), true);
select pg_temp.ok('the row still names Toni',
  (select assignee_id = pg_temp.m('61') from public.tour_task_days where id = pg_temp.get('bag')), true);
select pg_temp.ok('Toni has no tour to-dos for it', pg_temp.tour_todos('61') = 0, true);
select pg_temp.as_member('61');
select pg_temp.fails('Toni cannot act on it',
  $$select public.tour_task_day_action(pg_temp.get('bag'), 'accept')$$);
select pg_temp.as_member('13');
select pg_temp.works('the manager gives it to Jordan',
  $$select public.assign_tour_task_day(pg_temp.get('bag'), pg_temp.m('31'))$$);

-- A whole squad still tours with everyone in it: squads have no training partners.
select pg_temp.as_member('01');
insert into ids select 'squadtour', public.admin_save_tour(null, 'Squad camp', public.club_today() + 20, public.club_today() + 21,
  array[pg_temp.m('a1')]);
select pg_temp.ok('Toni is on the squad''s tour',
  public.tour_is_on(pg_temp.get('squadtour'), pg_temp.m('a1'), pg_temp.m('61')), true);
select pg_temp.ok('and nobody is elevated in a squad',
  public.tour_roster(pg_temp.get('squadtour'), pg_temp.m('a1')) ->> 'can_elevate' = 'false', true);
