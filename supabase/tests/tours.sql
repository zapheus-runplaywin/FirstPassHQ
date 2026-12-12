-- Tests for 20261212900000_tours.sql: tour rosters and tasks
-- (docs/specs/tours.md). Who sets up tours, who runs a team's tasks, who can
-- be given one, who sees the roster, accepting, handing back, done and
-- skipped days, and the to-dos, for every kind of member, both ways. Run on
-- a fresh database with the migrations and seed-members.sql loaded. Prints
-- one line per check.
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
create or replace function pg_temp.feature(p_on boolean) returns void language sql as
$$ update public.club_settings set features = features || jsonb_build_object('tours', p_on) where id $$;
create temp table ids (name text primary key, id uuid);
grant all on ids to public;
create or replace function pg_temp.get(n text) returns uuid language sql as $$ select id from ids where name = n $$;
-- The roster as the signed-in member sees it.
create or replace function pg_temp.roster() returns jsonb language sql as
$$ select public.tour_roster((select id from ids where name = 'tour'), '00000000-0000-0000-0000-0000000000a2') $$;
-- One day of a task, by its title and how many days into the tour.
create or replace function pg_temp.day_of(p_title text, p_offset int) returns uuid language sql as
$$ select d.id from public.tour_task_days d join public.tour_tasks k on k.id = d.task_id
   where k.title = p_title and d.day = public.club_today() + p_offset $$;
create or replace function pg_temp.todo_keys(n text) returns text language sql as
$$ select coalesce(string_agg(todo_key, ' ' order by todo_key), '')
   from public.member_todos(('00000000-0000-0000-0000-0000000000' || n)::uuid) where todo_key like 'tour-%' $$;
create or replace function pg_temp.todo_titles(n text) returns text language sql as
$$ select coalesce(string_agg(title, ' | ' order by title), '')
   from public.member_todos(('00000000-0000-0000-0000-0000000000' || n)::uuid) where todo_key like 'tour-%' $$;

insert into public.club_settings (id) values (true) on conflict do nothing;

-- Sample Team tours: Emery manages it, Casey coaches it, Jordan (14) and
-- Kai (25) play in it, Finley is its physio. Logan is Jordan's parent.
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000013', 'manager'),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000014', 'physio'),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000032', 'athlete')
on conflict do nothing;
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000041', 'guardian')
on conflict do nothing;
-- A second team, not on the tour, with its own manager (Drew stands in).
insert into public.teams (id, name, kind, squad_id, sort_order) values
  ('00000000-0000-0000-0000-0000000000a3', 'Other Team', 'team', '00000000-0000-0000-0000-0000000000a1', 3);

-- Nothing can be read or written directly, and signed-out visitors call nothing.
select pg_temp.ok('members cannot read tours directly', has_table_privilege('authenticated', 'public.tours', 'select,insert,update,delete'), false);
select pg_temp.ok('members cannot read tour tasks directly', has_table_privilege('authenticated', 'public.tour_tasks', 'select,insert,update,delete'), false);
select pg_temp.ok('members cannot read who has which day directly', has_table_privilege('authenticated', 'public.tour_task_days', 'select,insert,update,delete'), false);
select pg_temp.ok('members cannot read the touring teams directly', has_table_privilege('authenticated', 'public.tour_teams', 'select,insert,update,delete'), false);
select pg_temp.ok('signed-out visitors cannot read a roster', has_function_privilege('anon', 'public.tour_roster(uuid, uuid)', 'execute'), false);
select pg_temp.ok('signed-out visitors cannot save a tour', has_function_privilege('anon', 'public.admin_save_tour(uuid, text, date, date, uuid[], boolean, integer, integer, boolean)', 'execute'), false);
select pg_temp.ok('members cannot call the access helpers', has_function_privilege('authenticated', 'public.can_run_tour_team(uuid, uuid)', 'execute'), false);

-- Off until an admin turns it on.
select pg_temp.as_member('01');
select pg_temp.fails('off by default: an admin cannot set up a tour',
  $$select public.admin_save_tour(null, 'Diamonds weekend', public.club_today(), public.club_today() + 2, array['00000000-0000-0000-0000-0000000000a2'::uuid])$$);
select pg_temp.ok('off by default: no tours', public.tour_list() = '[]'::jsonb, true);
select pg_temp.as_member('13');
select pg_temp.ok('off by default: nothing for Today', public.tours_home() is null, true);

select pg_temp.feature(true);

-- Tours: admins only.
select pg_temp.as_member('13');
select pg_temp.fails('a manager cannot set up a tour',
  $$select public.admin_save_tour(null, 'Diamonds weekend', public.club_today(), public.club_today() + 2, array['00000000-0000-0000-0000-0000000000a2'::uuid])$$);
select pg_temp.as_member('22');
select pg_temp.fails('the committee cannot set up a tour',
  $$select public.admin_save_tour(null, 'Diamonds weekend', public.club_today(), public.club_today() + 2, array['00000000-0000-0000-0000-0000000000a2'::uuid])$$);
select pg_temp.as_member('01');
select pg_temp.fails('a tour needs a touring team',
  $$select public.admin_save_tour(null, 'Diamonds weekend', public.club_today(), public.club_today() + 2, array[]::uuid[])$$);
-- A squad can tour too (TOUR-12, Matt, 12 December 2026); this one is set
-- up and deleted again so the checks below see one tour.
select pg_temp.works('a squad can tour',
  $$select public.admin_delete_tour(public.admin_save_tour(null, 'Squad camp', public.club_today(), public.club_today() + 2,
    array['00000000-0000-0000-0000-0000000000a1'::uuid]))$$);
select pg_temp.fails('a squad from another season cannot tour',
  $$select public.admin_save_tour(null, 'Old camp', public.club_today(), public.club_today() + 2, array[(select id from public.teams where kind = 'squad' and season <> public.conduct_season() limit 1)])$$);
select pg_temp.fails('the last day cannot come first',
  $$select public.admin_save_tour(null, 'Diamonds weekend', public.club_today(), public.club_today() - 1, array['00000000-0000-0000-0000-0000000000a2'::uuid])$$);
select pg_temp.fails('a tour is at most 31 days',
  $$select public.admin_save_tour(null, 'Season', public.club_today(), public.club_today() + 31, array['00000000-0000-0000-0000-0000000000a2'::uuid])$$);
select pg_temp.fails('a tour needs a name',
  $$select public.admin_save_tour(null, '  ', public.club_today(), public.club_today() + 2, array['00000000-0000-0000-0000-0000000000a2'::uuid])$$);
insert into ids select 'tour', public.admin_save_tour(null, ' Diamonds weekend ', public.club_today(), public.club_today() + 2,
  array['00000000-0000-0000-0000-0000000000a2'::uuid]);
select pg_temp.ok('an admin sets up a three-day tour for Sample Team',
  (select count(*) from public.tours where name = 'Diamonds weekend' and season = public.conduct_season()) = 1
  and (select count(*) from public.tour_teams where tour_id = pg_temp.get('tour')) = 1, true);

-- Who sees the tour.
select pg_temp.ok('the admin sees it', jsonb_array_length(public.tour_list()) = 1, true);
select pg_temp.ok('an admin reads the roster', pg_temp.roster() is not null, true);
select pg_temp.ok('an admin does not run the team''s tasks', (pg_temp.roster() ->> 'can_run')::boolean, false);
select pg_temp.as_member('13');
select pg_temp.ok('the team''s manager sees it', jsonb_array_length(public.tour_list()) = 1, true);
select pg_temp.ok('the team''s manager runs it', (pg_temp.roster() ->> 'can_run')::boolean and (pg_temp.roster() ->> 'can_skip')::boolean, true);
select pg_temp.as_member('11');
select pg_temp.ok('the team''s coach sees the roster', pg_temp.roster() is not null, true);
select pg_temp.ok('a coach does not run it', (pg_temp.roster() ->> 'can_run')::boolean or (pg_temp.roster() ->> 'can_skip')::boolean, false);
select pg_temp.as_member('31');
select pg_temp.ok('Jordan, in the team, sees the roster', pg_temp.roster() is not null, true);
select pg_temp.ok('an athlete does not run it', (pg_temp.roster() ->> 'can_run')::boolean, false);
select pg_temp.as_member('41');
select pg_temp.ok('Logan, Jordan''s parent in the team, sees the roster', pg_temp.roster() is not null, true);
select pg_temp.ok('Logan''s child is marked as theirs', pg_temp.roster() -> 'my_children' ? '00000000-0000-0000-0000-000000000031', true);
select pg_temp.as_member('22');
select pg_temp.ok('the committee does not see it', pg_temp.roster() is null and public.tour_list() = '[]'::jsonb, true);
select pg_temp.as_member('12');
select pg_temp.ok('a coach of the squad only does not see it', pg_temp.roster() is null, true);

-- Who can be given a task: the team's athletes, coaches, managers, physios.
select pg_temp.as_member('13');
select pg_temp.ok('athletes, coach, manager and physio can be given tasks, never a parent',
  (select array_agg(p ->> 'id' order by p ->> 'id') from jsonb_array_elements(pg_temp.roster() -> 'people') p)
  = array['00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000014',
          '00000000-0000-0000-0000-000000000031', '00000000-0000-0000-0000-000000000032'], true);

-- Tasks: the team's managers only.
select pg_temp.as_member('01');
select pg_temp.fails('an admin cannot add a task',
  format($$select public.save_tour_task(%L, '00000000-0000-0000-0000-0000000000a2', null, 'Team bag', 'once', public.club_today(), '09:30')$$, pg_temp.get('tour')));
select pg_temp.fails('an admin cannot add meals', format($$select public.add_tour_meals(%L, '00000000-0000-0000-0000-0000000000a2')$$, pg_temp.get('tour')));
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot add a task',
  format($$select public.save_tour_task(%L, '00000000-0000-0000-0000-0000000000a2', null, 'Team bag', 'once', public.club_today(), '09:30')$$, pg_temp.get('tour')));
select pg_temp.as_member('32');
select pg_temp.fails('an athlete cannot add a task',
  format($$select public.save_tour_task(%L, '00000000-0000-0000-0000-0000000000a2', null, 'Team bag', 'once', public.club_today(), '09:30')$$, pg_temp.get('tour')));
select pg_temp.as_member('13');
select pg_temp.fails('a manager cannot add tasks for a team not on the tour',
  format($$select public.save_tour_task(%L, '00000000-0000-0000-0000-0000000000a3', null, 'Team bag', 'once', public.club_today(), null)$$, pg_temp.get('tour')));
select pg_temp.fails('a one-off task must be on a day of the tour',
  format($$select public.save_tour_task(%L, '00000000-0000-0000-0000-0000000000a2', null, 'Team bag', 'once', public.club_today() + 5, null)$$, pg_temp.get('tour')));
select pg_temp.fails('a time must be hours and minutes',
  format($$select public.save_tour_task(%L, '00000000-0000-0000-0000-0000000000a2', null, 'Team bag', 'once', public.club_today(), '9.30am')$$, pg_temp.get('tour')));
insert into ids select 'bag', public.save_tour_task(pg_temp.get('tour'), '00000000-0000-0000-0000-0000000000a2', null, 'Collect the team bag', 'once', public.club_today(), '09:30');
select pg_temp.ok('a one-off task has one day', (select count(*) from public.tour_task_days where task_id = pg_temp.get('bag')) = 1, true);
insert into ids select 'ice', public.save_tour_task(pg_temp.get('tour'), '00000000-0000-0000-0000-0000000000a2', null, 'Pick up ice', 'daily', null, null);
select pg_temp.ok('a daily task has every day of the tour', (select count(*) from public.tour_task_days where task_id = pg_temp.get('ice')) = 3, true);
select pg_temp.ok('Add meals adds six daily tasks', public.add_tour_meals(pg_temp.get('tour'), '00000000-0000-0000-0000-0000000000a2') = 6, true);
select pg_temp.ok('Add meals again adds nothing', public.add_tour_meals(pg_temp.get('tour'), '00000000-0000-0000-0000-0000000000a2') = 0, true);
select pg_temp.ok('the meals are split into prep and cleanup',
  (select count(*) from public.tour_tasks where title in ('Breakfast prep', 'Breakfast cleanup', 'Lunch prep', 'Lunch cleanup', 'Dinner prep', 'Dinner cleanup')) = 6, true);
select pg_temp.ok('the roster lists 8 tasks and 22 days', jsonb_array_length(pg_temp.roster() -> 'tasks') = 8 and jsonb_array_length(pg_temp.roster() -> 'days') = 22, true);

-- Giving out tasks.
select pg_temp.fails('a parent cannot be given a task', format($$select public.assign_tour_task_day(%L, %L)$$, pg_temp.day_of('Collect the team bag', 0), pg_temp.id('41')));
select pg_temp.fails('someone outside the team cannot be given a task', format($$select public.assign_tour_task_day(%L, %L)$$, pg_temp.day_of('Collect the team bag', 0), pg_temp.id('12')));
select pg_temp.works('the manager gives Kai the team bag', format($$select public.assign_tour_task_day(%L, %L)$$, pg_temp.day_of('Collect the team bag', 0), pg_temp.id('32')));
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot give out a task', format($$select public.assign_tour_task_day(%L, %L)$$, pg_temp.day_of('Pick up ice', 0), pg_temp.id('32')));
select pg_temp.as_member('01');
select pg_temp.fails('an admin cannot give out a task', format($$select public.assign_tour_task_day(%L, %L)$$, pg_temp.day_of('Pick up ice', 0), pg_temp.id('32')));
select pg_temp.fails('an admin cannot share out a task', format($$select public.share_out_tour_task(%L, array[%L, %L]::uuid[])$$, pg_temp.get('ice'), pg_temp.id('31'), pg_temp.id('32')));
select pg_temp.as_member('13');
select pg_temp.ok('share out gives out the three days of ice',
  public.share_out_tour_task(pg_temp.get('ice'), array[pg_temp.id('31'), pg_temp.id('32')]) = 3, true);
select pg_temp.ok('to Jordan, Kai, Jordan, in turn',
  (select array_agg(assignee_id order by day) from public.tour_task_days where task_id = pg_temp.get('ice'))
    = array[pg_temp.id('31'), pg_temp.id('32'), pg_temp.id('31')], true);
select pg_temp.fails('share out needs someone', format($$select public.share_out_tour_task(%L, array[]::uuid[])$$, pg_temp.get('ice')));

-- To-dos: the person, and a child's parent.
select pg_temp.ok('Kai is asked to accept one tour task', pg_temp.todo_titles('32') like '%Accept 2 tour tasks%', true);
select pg_temp.ok('Kai is told about today''s task', pg_temp.todo_titles('32') like '%You have a tour task today%', true);
select pg_temp.ok('Logan is told Jordan has tasks to accept', pg_temp.todo_titles('41') like '%Jordan Junior has 2 tour tasks to accept%', true);
select pg_temp.ok('Logan is told Jordan has a task today', pg_temp.todo_titles('41') like '%Jordan Junior has a tour task today%', true);
select pg_temp.ok('Morgan, Jordan''s other parent, is told too', pg_temp.todo_titles('42') like '%Jordan Junior has 2 tour tasks to accept%', true);
select pg_temp.ok('the coach has no tour to-dos', pg_temp.todo_keys('11') = '', true);
select pg_temp.ok('no to-do says what the task is', pg_temp.todo_titles('32') not like '%bag%' and pg_temp.todo_titles('32') not like '%ice%', true);

-- The person with the task.
select pg_temp.as_member('31');
select pg_temp.fails('Jordan cannot accept Kai''s task', format($$select public.tour_task_day_action(%L, 'accept')$$, pg_temp.day_of('Collect the team bag', 0)));
select pg_temp.fails('Jordan cannot mark Kai''s task done', format($$select public.tour_task_day_action(%L, 'done')$$, pg_temp.day_of('Collect the team bag', 0)));
select pg_temp.fails('Jordan cannot give himself a task', format($$select public.assign_tour_task_day(%L, %L)$$, pg_temp.day_of('Lunch prep', 0), pg_temp.id('31')));
select pg_temp.as_member('41');
select pg_temp.fails('Logan cannot accept for Jordan', format($$select public.tour_task_day_action(%L, 'accept')$$, pg_temp.day_of('Pick up ice', 0)));
select pg_temp.as_member('32');
select pg_temp.works('Kai accepts the team bag', format($$select public.tour_task_day_action(%L, 'accept')$$, pg_temp.day_of('Collect the team bag', 0)));
select pg_temp.works('Kai marks it done', format($$select public.tour_task_day_action(%L, 'done')$$, pg_temp.day_of('Collect the team bag', 0)));
select pg_temp.ok('it shows done on the roster',
  (select (d ->> 'done')::boolean from jsonb_array_elements(pg_temp.roster() -> 'days') d where d ->> 'id' = pg_temp.day_of('Collect the team bag', 0)::text), true);
select pg_temp.fails('a done task cannot be handed back', format($$select public.tour_task_day_action(%L, 'hand_back')$$, pg_temp.day_of('Collect the team bag', 0)));
select pg_temp.works('Kai hands back tomorrow''s ice', format($$select public.tour_task_day_action(%L, 'hand_back')$$, pg_temp.day_of('Pick up ice', 1)));
select pg_temp.ok('nobody has it now', (select assignee_id is null and handed_back_by = pg_temp.id('32') from public.tour_task_days where id = pg_temp.day_of('Pick up ice', 1)), true);
select pg_temp.ok('Kai has nothing left to accept', pg_temp.todo_titles('32') not like '%Accept%', true);
select pg_temp.ok('the manager is told to give it out again', pg_temp.todo_titles('13') like '%Give out 1 tour task again%', true);
select pg_temp.ok('the admin is not', pg_temp.todo_keys('01') = '', true);
select pg_temp.as_member('13');
select pg_temp.works('the manager gives it to Finley', format($$select public.assign_tour_task_day(%L, %L)$$, pg_temp.day_of('Pick up ice', 1), pg_temp.id('14')));
select pg_temp.ok('the handed-back to-do goes', pg_temp.todo_titles('13') not like '%again%', true);
select pg_temp.works('the manager reassigns today''s ice from Jordan to Kai', format($$select public.assign_tour_task_day(%L, %L)$$, pg_temp.day_of('Pick up ice', 0), pg_temp.id('32')));
select pg_temp.ok('Kai must accept it afresh', (select accepted_at is null and assignee_id = pg_temp.id('32') from public.tour_task_days where id = pg_temp.day_of('Pick up ice', 0)), true);
select pg_temp.works('the manager marks it done for Kai', format($$select public.tour_task_day_action(%L, 'done')$$, pg_temp.day_of('Pick up ice', 0)));
select pg_temp.works('and not done again', format($$select public.tour_task_day_action(%L, 'undone')$$, pg_temp.day_of('Pick up ice', 0)));

-- Skipping a day: the team's managers only.
select pg_temp.works('the manager gives Jordan tomorrow''s dinner prep', format($$select public.assign_tour_task_day(%L, %L)$$, pg_temp.day_of('Dinner prep', 1), pg_temp.id('31')));
select pg_temp.as_member('01');
select pg_temp.fails('an admin cannot skip a day', format($$select public.skip_tour_task_day(%L, true)$$, pg_temp.day_of('Dinner prep', 1)));
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot skip a day', format($$select public.skip_tour_task_day(%L, true)$$, pg_temp.day_of('Dinner prep', 1)));
select pg_temp.as_member('31');
select pg_temp.fails('Jordan cannot skip his own task', format($$select public.skip_tour_task_day(%L, true)$$, pg_temp.day_of('Dinner prep', 1)));
select pg_temp.as_member('13');
select pg_temp.works('the manager skips tomorrow''s dinner prep (the team eats out)', format($$select public.skip_tour_task_day(%L, true)$$, pg_temp.day_of('Dinner prep', 1)));
select pg_temp.ok('only that day is skipped', (select count(*) from public.tour_task_days d join public.tour_tasks k on k.id = d.task_id where k.title = 'Dinner prep' and d.skipped_at is not null) = 1, true);
select pg_temp.fails('a skipped day cannot be given out', format($$select public.assign_tour_task_day(%L, %L)$$, pg_temp.day_of('Dinner prep', 1), pg_temp.id('32')));
select pg_temp.as_member('31');
select pg_temp.fails('Jordan cannot accept a skipped day', format($$select public.tour_task_day_action(%L, 'accept')$$, pg_temp.day_of('Dinner prep', 1)));
select pg_temp.as_member('13');
select pg_temp.ok('a skipped day leaves Jordan''s to-dos', pg_temp.todo_titles('41') like '%Jordan Junior has 1 tour task to accept%', true);
select pg_temp.ok('share out skips a skipped day',
  public.share_out_tour_task((select id from public.tour_tasks where title = 'Dinner prep'), array[pg_temp.id('32')]) = 2, true);
select pg_temp.works('the manager puts the day back', format($$select public.skip_tour_task_day(%L, false)$$, pg_temp.day_of('Dinner prep', 1)));

-- Changing the tour's days.
select pg_temp.as_member('01');
select pg_temp.fails('moving the days past a one-off task is refused',
  format($$select public.admin_save_tour(%L, 'Diamonds weekend', public.club_today() + 1, public.club_today() + 3, array['00000000-0000-0000-0000-0000000000a2'::uuid])$$, pg_temp.get('tour')));
select pg_temp.fails('taking a team with tasks off the tour is refused',
  format($$select public.admin_save_tour(%L, 'Diamonds weekend', public.club_today(), public.club_today() + 2, array['00000000-0000-0000-0000-0000000000a3'::uuid])$$, pg_temp.get('tour')));
select pg_temp.works('adding a day',
  format($$select public.admin_save_tour(%L, 'Diamonds weekend', public.club_today(), public.club_today() + 3, array['00000000-0000-0000-0000-0000000000a2'::uuid])$$, pg_temp.get('tour')));
select pg_temp.ok('daily tasks gain the new day', (select count(*) from public.tour_task_days where task_id = pg_temp.get('ice')) = 4, true);
select pg_temp.works('taking two days away',
  format($$select public.admin_save_tour(%L, 'Diamonds weekend', public.club_today(), public.club_today() + 1, array['00000000-0000-0000-0000-0000000000a2'::uuid])$$, pg_temp.get('tour')));
select pg_temp.ok('daily tasks lose them', (select count(*) from public.tour_task_days where task_id = pg_temp.get('ice')) = 2, true);

-- Deleting.
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot delete a task', format($$select public.delete_tour_task(%L)$$, pg_temp.get('ice')));
select pg_temp.as_member('01');
select pg_temp.fails('an admin cannot delete a task', format($$select public.delete_tour_task(%L)$$, pg_temp.get('ice')));
select pg_temp.as_member('13');
select pg_temp.works('the manager deletes the ice task', format($$select public.delete_tour_task(%L)$$, pg_temp.get('ice')));
select pg_temp.ok('its days go with it', (select count(*) from public.tour_task_days where task_id = pg_temp.get('ice')) = 0, true);
select pg_temp.fails('a manager cannot delete the tour', format($$select public.admin_delete_tour(%L)$$, pg_temp.get('tour')));

-- A stood-down manager stops running it.
update public.profiles set stood_down_at = now() where id = pg_temp.id('13');
select pg_temp.ok('a stood-down manager no longer runs the roster', (pg_temp.roster() ->> 'can_run')::boolean, false);
update public.profiles set stood_down_at = null where id = pg_temp.id('13');

-- Turning it off pauses it and loses nothing.
select pg_temp.feature(false);
select pg_temp.ok('off again: the manager sees nothing', pg_temp.roster() is null and public.tours_home() is null, true);
select pg_temp.ok('off again: no tour to-dos', pg_temp.todo_keys('32') = '', true);
select pg_temp.ok('off again: nothing is lost', (select count(*) from public.tour_tasks where tour_id = pg_temp.get('tour')) = 7, true);
select pg_temp.feature(true);

select pg_temp.as_member('01');
select pg_temp.works('an admin deletes the tour', format($$select public.admin_delete_tour(%L)$$, pg_temp.get('tour')));
select pg_temp.ok('its tasks go with it', (select count(*) from public.tour_tasks) = 0, true);
