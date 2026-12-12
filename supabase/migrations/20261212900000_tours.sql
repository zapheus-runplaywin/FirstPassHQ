-- Tours: rosters and tasks for touring teams (Matt, 12 December 2026, thread
-- "Add tour rosters and tasks for managers"). docs/specs/tours.md holds the
-- rules.
--
-- An admin sets up a tour for the season (a name, first and last day) and
-- picks the touring teams. Each touring team's managers add
-- tasks: one-off on a day, or daily for every day of the tour. "Add meals"
-- adds breakfast, lunch and dinner, each split into prep and cleanup. Each
-- day of a task is one row the manager gives to someone in the team, or
-- shares out across the team. The person accepts it, marks it done, or hands
-- it back with no text. The team's managers mark one day of a task
-- skipped (the team eats out, so no prep or cleanup).
--
-- Who reads what: the touring team's people (athletes, coaches, managers,
-- physios) and the team's parents and guardians see the team's roster;
-- admins see every tour. Nobody else sees a tour. There are no comments,
-- replies or free text from members on a task: it's a roster, not a chat.
--
-- Members under 18: a verified parent sees their child's tasks on the roster
-- and gets a to-do (and its notification) when their child has tasks to
-- accept and on a day their child has a task.
--
-- The feature is a Club features switch, "tours", off until an admin turns
-- it on (pilot teams included). While it's off every function below returns
-- nothing or refuses.
--
-- The tables are read and written only through the functions below.
-- Additive only: four tables, new functions, and member_todos gains the
-- tour to-dos (its old body is kept under a new name, as before).

begin;

create table if not exists public.tours (
  id uuid primary key default gen_random_uuid(),
  season integer not null,
  name text not null check (length(btrim(name)) between 1 and 60),
  starts_on date not null,
  ends_on date not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Up to 31 days: nationals is about 10.
  constraint tour_days check (ends_on >= starts_on and ends_on - starts_on <= 30)
);

-- The touring teams.
create table if not exists public.tour_teams (
  tour_id uuid not null references public.tours (id) on delete cascade,
  team_id uuid not null references public.teams (id) on delete cascade,
  primary key (tour_id, team_id)
);
create index if not exists tour_teams_team_idx on public.tour_teams (team_id);

-- A task for one touring team: one-off on a day, or daily for every day of
-- the tour. An optional time, such as 07:00, is only shown.
create table if not exists public.tour_tasks (
  id uuid primary key default gen_random_uuid(),
  tour_id uuid not null,
  team_id uuid not null,
  title text not null check (length(btrim(title)) between 1 and 60),
  repeats text not null default 'once' check (repeats in ('once', 'daily')),
  on_day date,
  at_time text check (at_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  sort_order integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (tour_id, team_id) references public.tour_teams (tour_id, team_id) on delete cascade,
  constraint tour_task_day check ((repeats = 'once') = (on_day is not null))
);
create index if not exists tour_tasks_tour_team_idx on public.tour_tasks (tour_id, team_id);

-- One day of a task: who has it, and where it's up to.
create table if not exists public.tour_task_days (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tour_tasks (id) on delete cascade,
  day date not null,
  assignee_id uuid references public.profiles (id) on delete set null,
  assigned_by uuid references public.profiles (id) on delete set null,
  assigned_at timestamptz,
  accepted_at timestamptz,
  done_at timestamptz,
  done_by uuid references public.profiles (id) on delete set null,
  -- The last person who handed it back, until the manager gives it out again.
  handed_back_by uuid references public.profiles (id) on delete set null,
  handed_back_at timestamptz,
  skipped_at timestamptz,
  skipped_by uuid references public.profiles (id) on delete set null,
  unique (task_id, day)
);
create index if not exists tour_task_days_assignee_idx on public.tour_task_days (assignee_id) where assignee_id is not null;

alter table public.tours enable row level security;
alter table public.tour_teams enable row level security;
alter table public.tour_tasks enable row level security;
alter table public.tour_task_days enable row level security;

-- An AI assistant's sign-in reads no table (AI-1).
drop policy if exists "no AI assistant sign-ins" on public.tours;
create policy "no AI assistant sign-ins" on public.tours as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.tour_teams;
create policy "no AI assistant sign-ins" on public.tour_teams as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.tour_tasks;
create policy "no AI assistant sign-ins" on public.tour_tasks as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.tour_task_days;
create policy "no AI assistant sign-ins" on public.tour_task_days as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
revoke all on public.tours from public, anon, authenticated;
revoke all on public.tour_teams from public, anon, authenticated;
revoke all on public.tour_tasks from public, anon, authenticated;
revoke all on public.tour_task_days from public, anon, authenticated;
grant all on public.tours to service_role;
grant all on public.tour_teams to service_role;
grant all on public.tour_tasks to service_role;
grant all on public.tour_task_days to service_role;

-- ---------------------------------------------------------------------------
-- Who may do what
-- ---------------------------------------------------------------------------

-- The club has turned Tours on for the signed-in member (pilot teams
-- included), and they're approved (a locked child isn't).
create or replace function public.tours_on()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_approved()
    and coalesce((public.member_features() ->> 'tours')::boolean, false);
$$;
revoke execute on function public.tours_on() from public, anon, authenticated;

-- The team is touring on this tour.
create or replace function public.tour_has_team(p_tour_id uuid, p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.tour_teams tt where tt.tour_id = p_tour_id and tt.team_id = p_team_id);
$$;
revoke execute on function public.tour_has_team(uuid, uuid) from public, anon, authenticated;

-- Setting up a team's tasks and giving them out: the team's managers only,
-- while they hold the manager role (a current check, not stood down). Not
-- admins, not coaches: they see the roster but don't run it (Matt, 12
-- December 2026, "Make it just managers").
create or replace function public.can_run_tour_team(p_tour_id uuid, p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.tours_on()
    and public.tour_has_team(p_tour_id, p_team_id)
    and public.has_role('manager')
    and exists (
      select 1 from public.team_members tm
      join public.teams t on t.id = tm.team_id
      where tm.team_id = p_team_id and tm.profile_id = auth.uid()
        and tm.team_role = 'manager' and not t.archived
    );
$$;
revoke execute on function public.can_run_tour_team(uuid, uuid) from public, anon, authenticated;

-- Marking one day of a task skipped: the team's managers only (Matt, 12
-- December 2026, "yes managers are the most important. Make it just
-- managers"), kept as its own check so the rule has one place.
create or replace function public.can_skip_tour_task(p_tour_id uuid, p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.can_run_tour_team(p_tour_id, p_team_id);
$$;
revoke execute on function public.can_skip_tour_task(uuid, uuid) from public, anon, authenticated;

-- Reading a team's roster: admins, and anyone in the team (athletes,
-- coaches, managers, physios, and the parents placed with their children).
create or replace function public.can_see_tour_team(p_tour_id uuid, p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.tours_on()
    and public.tour_has_team(p_tour_id, p_team_id)
    and (
      public.is_admin()
      or exists (
        select 1 from public.team_members tm
        join public.teams t on t.id = tm.team_id
        where tm.team_id = p_team_id and tm.profile_id = auth.uid() and not t.archived
      )
    );
$$;
revoke execute on function public.can_see_tour_team(uuid, uuid) from public, anon, authenticated;

-- The signed-in member is a verified parent or guardian of this child
-- under 18.
create or replace function public.tour_parent_of(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_verified_guardian_of(p_profile_id) and coalesce((
    select public.is_minor(coalesce(p.date_of_birth, p.declared_date_of_birth), p.under_17)
    from public.profiles p where p.id = p_profile_id
  ), false);
$$;
revoke execute on function public.tour_parent_of(uuid) from public, anon, authenticated;

-- Who can be given a task: the team's approved athletes, coaches, managers
-- and physios. Parents aren't, even ones who travel.
create or replace function public.tour_team_people(p_team_id uuid)
returns table (profile_id uuid, full_name text, team_role text, is_minor boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct on (p.id) p.id, public.member_display_name(p.id), tm.team_role::text,
    public.is_minor(coalesce(p.date_of_birth, p.declared_date_of_birth), p.under_17)
  from public.team_members tm
  join public.profiles p on p.id = tm.profile_id
  where tm.team_id = p_team_id
    and tm.team_role in ('athlete', 'coach', 'manager', 'physio')
    and p.status = 'approved'
  order by p.id,
    case tm.team_role when 'manager' then 0 when 'coach' then 1 when 'physio' then 2 else 3 end;
$$;
revoke execute on function public.tour_team_people(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Tours (admins)
-- ---------------------------------------------------------------------------

-- Fills in a daily task's days to match its tour, and drops days outside it.
create or replace function public.sync_tour_task_days(p_task_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task public.tour_tasks;
  v_tour public.tours;
begin
  select * into v_task from public.tour_tasks where id = p_task_id;
  if not found then return; end if;
  select * into v_tour from public.tours where id = v_task.tour_id;
  if v_task.repeats = 'daily' then
    insert into public.tour_task_days (task_id, day)
    select v_task.id, d::date
    from generate_series(v_tour.starts_on, v_tour.ends_on, interval '1 day') d
    on conflict (task_id, day) do nothing;
    delete from public.tour_task_days
    where task_id = v_task.id and (day < v_tour.starts_on or day > v_tour.ends_on);
  else
    insert into public.tour_task_days (task_id, day) values (v_task.id, v_task.on_day)
    on conflict (task_id, day) do nothing;
    delete from public.tour_task_days where task_id = v_task.id and day <> v_task.on_day;
  end if;
end;
$$;
revoke execute on function public.sync_tour_task_days(uuid) from public, anon, authenticated;

-- An admin adds or changes a tour: its name, days and touring teams (teams
-- of the current season). Moving the days fills in daily tasks for new days
-- and drops days that are no longer in the tour; a one-off task left outside
-- the new days stops the save. Taking a team off a tour that has tasks for
-- it stops the save: its manager deletes them first.
create or replace function public.admin_save_tour(
  p_id uuid,
  p_name text,
  p_starts_on date,
  p_ends_on date,
  p_team_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := p_id;
  v_season integer := public.conduct_season();
  v_task uuid;
begin
  if not (public.tours_on() and public.is_admin()) then
    raise exception 'Only admins set up tours.' using errcode = '42501';
  end if;
  if p_name is null or length(btrim(p_name)) not between 1 and 60 then
    raise exception 'Give the tour a name of up to 60 characters.';
  end if;
  if p_starts_on is null or p_ends_on is null or p_ends_on < p_starts_on then
    raise exception 'The last day can''t be before the first day.';
  end if;
  if p_ends_on - p_starts_on > 30 then
    raise exception 'A tour is at most 31 days.';
  end if;
  if coalesce(cardinality(p_team_ids), 0) = 0 then
    raise exception 'Choose at least one touring team.';
  end if;
  if exists (
    select 1 from unnest(p_team_ids) x(team_id)
    where not exists (
      select 1 from public.teams t
      where t.id = x.team_id and t.kind = 'team' and not t.archived and t.season = v_season
    )
  ) then
    raise exception 'Touring teams must be this season''s teams.';
  end if;

  if v_id is null then
    insert into public.tours (season, name, starts_on, ends_on, created_by)
    values (v_season, btrim(p_name), p_starts_on, p_ends_on, auth.uid())
    returning id into v_id;
  else
    if not exists (select 1 from public.tours where id = v_id) then
      raise exception 'That tour no longer exists.';
    end if;
    if exists (
      select 1 from public.tour_tasks k
      where k.tour_id = v_id and k.repeats = 'once' and (k.on_day < p_starts_on or k.on_day > p_ends_on)
    ) then
      raise exception 'A one-off task falls outside these days. Move or delete it first.';
    end if;
    if exists (
      select 1 from public.tour_tasks k
      where k.tour_id = v_id and not (k.team_id = any (p_team_ids))
    ) then
      raise exception 'A team you took off has tasks. Its manager deletes them first.';
    end if;
    update public.tours
    set name = btrim(p_name), starts_on = p_starts_on, ends_on = p_ends_on, updated_at = now()
    where id = v_id;
    delete from public.tour_teams where tour_id = v_id and not (team_id = any (p_team_ids));
  end if;

  insert into public.tour_teams (tour_id, team_id)
  select v_id, x from unnest(p_team_ids) x
  on conflict do nothing;

  for v_task in select k.id from public.tour_tasks k where k.tour_id = v_id loop
    perform public.sync_tour_task_days(v_task);
  end loop;
  return v_id;
end;
$$;
revoke execute on function public.admin_save_tour(uuid, text, date, date, uuid[]) from public, anon;
grant execute on function public.admin_save_tour(uuid, text, date, date, uuid[]) to authenticated;

-- An admin deletes a tour, with its tasks and roster.
create or replace function public.admin_delete_tour(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.tours_on() and public.is_admin()) then
    raise exception 'Only admins delete tours.' using errcode = '42501';
  end if;
  delete from public.tours where id = p_id;
end;
$$;
revoke execute on function public.admin_delete_tour(uuid) from public, anon;
grant execute on function public.admin_delete_tour(uuid) to authenticated;

-- The tours the signed-in member sees, newest first, each with the touring
-- teams they see (an admin sees them all) and whether they run each one.
create or replace function public.tour_list()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(x.tour order by x.starts_on desc, x.name), '[]'::jsonb)
  from (
    select t.starts_on, t.name, jsonb_build_object(
      'id', t.id,
      'name', t.name,
      'season', t.season,
      'starts_on', t.starts_on,
      'ends_on', t.ends_on,
      'teams', (
        select jsonb_agg(jsonb_build_object(
          'id', g.id, 'name', g.name,
          'can_run', public.can_run_tour_team(t.id, g.id)
        ) order by g.sort_order, g.name)
        from public.tour_teams tt join public.teams g on g.id = tt.team_id
        where tt.tour_id = t.id and public.can_see_tour_team(t.id, g.id)
      )
    ) as tour
    from public.tours t
    where public.tours_on()
      and exists (
        select 1 from public.tour_teams tt
        where tt.tour_id = t.id and public.can_see_tour_team(t.id, tt.team_id)
      )
  ) x;
$$;
revoke execute on function public.tour_list() from public, anon;
grant execute on function public.tour_list() to authenticated;

-- ---------------------------------------------------------------------------
-- The roster
-- ---------------------------------------------------------------------------

-- One team's roster for a tour: its tasks, every day of each with who has it
-- and where it's up to, who can be given a task, and what the signed-in
-- member may do. Null when they can't see it.
create or replace function public.tour_roster(p_tour_id uuid, p_team_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.can_see_tour_team(p_tour_id, p_team_id) then jsonb_build_object(
    'tour', (select jsonb_build_object('id', t.id, 'name', t.name, 'starts_on', t.starts_on, 'ends_on', t.ends_on)
             from public.tours t where t.id = p_tour_id),
    'team', (select jsonb_build_object('id', g.id, 'name', g.name) from public.teams g where g.id = p_team_id),
    'can_run', public.can_run_tour_team(p_tour_id, p_team_id),
    'can_skip', public.can_skip_tour_task(p_tour_id, p_team_id),
    'is_admin', public.is_admin(),
    'me', auth.uid(),
    'my_children', coalesce((
      select jsonb_agg(g.athlete_id)
      from public.guardianships g
      where g.guardian_id = auth.uid() and public.tour_parent_of(g.athlete_id)
    ), '[]'::jsonb),
    'people', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.profile_id, 'name', p.full_name, 'role', p.team_role)
        order by p.full_name)
      from public.tour_team_people(p_team_id) p
    ), '[]'::jsonb),
    'tasks', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', k.id, 'title', k.title, 'repeats', k.repeats, 'on_day', k.on_day, 'at_time', k.at_time
      ) order by k.sort_order, k.at_time nulls last, k.created_at)
      from public.tour_tasks k where k.tour_id = p_tour_id and k.team_id = p_team_id
    ), '[]'::jsonb),
    'days', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id,
        'task_id', d.task_id,
        'day', d.day,
        'assignee_id', d.assignee_id,
        'assignee_name', case when d.assignee_id is null then null else public.member_display_name(d.assignee_id) end,
        'accepted', d.accepted_at is not null,
        'done', d.done_at is not null,
        'skipped', d.skipped_at is not null,
        'handed_back', d.handed_back_at is not null and d.assignee_id is null
      ) order by d.day)
      from public.tour_task_days d join public.tour_tasks k on k.id = d.task_id
      where k.tour_id = p_tour_id and k.team_id = p_team_id
    ), '[]'::jsonb)
  ) end;
$$;
revoke execute on function public.tour_roster(uuid, uuid) from public, anon;
grant execute on function public.tour_roster(uuid, uuid) to authenticated;

-- A manager adds or changes a task. A one-off task's day must be in
-- the tour; a daily task gets every day of the tour. Changing a task's day or
-- whether it repeats keeps the days that still fit, with who has them.
create or replace function public.save_tour_task(
  p_tour_id uuid,
  p_team_id uuid,
  p_id uuid,
  p_title text,
  p_repeats text,
  p_on_day date,
  p_at_time text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := p_id;
  v_tour public.tours;
  v_time text := nullif(btrim(coalesce(p_at_time, '')), '');
begin
  if not public.can_run_tour_team(p_tour_id, p_team_id) then
    raise exception 'Only the team''s managers set up its tour tasks.' using errcode = '42501';
  end if;
  select * into v_tour from public.tours where id = p_tour_id;
  if p_title is null or length(btrim(p_title)) not between 1 and 60 then
    raise exception 'Give the task a name of up to 60 characters.';
  end if;
  if p_repeats not in ('once', 'daily') then
    raise exception 'A task is one-off or daily.';
  end if;
  if p_repeats = 'once' and (p_on_day is null or p_on_day < v_tour.starts_on or p_on_day > v_tour.ends_on) then
    raise exception 'Choose a day of the tour.';
  end if;
  if v_time is not null and v_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    raise exception 'Give the time as hours and minutes, such as 07:30.';
  end if;

  if v_id is null then
    insert into public.tour_tasks (tour_id, team_id, title, repeats, on_day, at_time, sort_order, created_by)
    values (p_tour_id, p_team_id, btrim(p_title), p_repeats,
      case when p_repeats = 'once' then p_on_day end, v_time,
      coalesce((select max(k.sort_order) + 1 from public.tour_tasks k where k.tour_id = p_tour_id and k.team_id = p_team_id), 0),
      auth.uid())
    returning id into v_id;
  else
    update public.tour_tasks
    set title = btrim(p_title), repeats = p_repeats,
      on_day = case when p_repeats = 'once' then p_on_day end, at_time = v_time
    where id = v_id and tour_id = p_tour_id and team_id = p_team_id;
    if not found then
      raise exception 'That task no longer exists.';
    end if;
  end if;
  perform public.sync_tour_task_days(v_id);
  return v_id;
end;
$$;
revoke execute on function public.save_tour_task(uuid, uuid, uuid, text, text, date, text) from public, anon;
grant execute on function public.save_tour_task(uuid, uuid, uuid, text, text, date, text) to authenticated;

-- "Add meals": breakfast, lunch and dinner, each as a prep and a cleanup
-- task, every day. A meal task the team already has isn't added again.
create or replace function public.add_tour_meals(p_tour_id uuid, p_team_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
  v_added integer := 0;
begin
  if not public.can_run_tour_team(p_tour_id, p_team_id) then
    raise exception 'Only the team''s managers set up its tour tasks.' using errcode = '42501';
  end if;
  foreach v_title in array array[
    'Breakfast prep', 'Breakfast cleanup', 'Lunch prep', 'Lunch cleanup', 'Dinner prep', 'Dinner cleanup'
  ] loop
    if not exists (
      select 1 from public.tour_tasks k
      where k.tour_id = p_tour_id and k.team_id = p_team_id and lower(k.title) = lower(v_title)
    ) then
      perform public.save_tour_task(p_tour_id, p_team_id, null, v_title, 'daily', null, null);
      v_added := v_added + 1;
    end if;
  end loop;
  return v_added;
end;
$$;
revoke execute on function public.add_tour_meals(uuid, uuid) from public, anon;
grant execute on function public.add_tour_meals(uuid, uuid) to authenticated;

-- A manager deletes a task, with every day of it.
create or replace function public.delete_tour_task(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task public.tour_tasks;
begin
  select * into v_task from public.tour_tasks where id = p_id;
  if not found or not public.can_run_tour_team(v_task.tour_id, v_task.team_id) then
    raise exception 'Only the team''s managers delete its tour tasks.' using errcode = '42501';
  end if;
  delete from public.tour_tasks where id = p_id;
end;
$$;
revoke execute on function public.delete_tour_task(uuid) from public, anon;
grant execute on function public.delete_tour_task(uuid) to authenticated;

-- The task a day belongs to, for the checks below.
create or replace function public.tour_task_of_day(p_day_id uuid)
returns public.tour_tasks
language sql
stable
security definer
set search_path = ''
as $$
  select k.* from public.tour_task_days d join public.tour_tasks k on k.id = d.task_id where d.id = p_day_id;
$$;
revoke execute on function public.tour_task_of_day(uuid) from public, anon, authenticated;

-- A manager gives one day of a task to someone in the team, gives
-- it to someone else (reassigning starts it afresh: they accept it again),
-- or takes it back (null). A skipped day can't be given out.
create or replace function public.assign_tour_task_day(p_day_id uuid, p_assignee_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task public.tour_tasks := public.tour_task_of_day(p_day_id);
  v_day public.tour_task_days;
begin
  if v_task.id is null or not public.can_run_tour_team(v_task.tour_id, v_task.team_id) then
    raise exception 'Only the team''s managers give out its tour tasks.' using errcode = '42501';
  end if;
  select * into v_day from public.tour_task_days where id = p_day_id;
  if v_day.skipped_at is not null then
    raise exception 'That day is skipped. Put it back first.';
  end if;
  if p_assignee_id is not null and not exists (
    select 1 from public.tour_team_people(v_task.team_id) p where p.profile_id = p_assignee_id
  ) then
    raise exception 'Tour tasks go to the team''s athletes, coaches, managers and physios.';
  end if;
  if v_day.assignee_id is not distinct from p_assignee_id then
    return;
  end if;
  update public.tour_task_days
  set assignee_id = p_assignee_id,
    assigned_by = case when p_assignee_id is null then null else auth.uid() end,
    assigned_at = case when p_assignee_id is null then null else now() end,
    accepted_at = null, done_at = null, done_by = null,
    handed_back_by = case when p_assignee_id is null then handed_back_by end,
    handed_back_at = case when p_assignee_id is null then handed_back_at end
  where id = p_day_id;
end;
$$;
revoke execute on function public.assign_tour_task_day(uuid, uuid) from public, anon;
grant execute on function public.assign_tour_task_day(uuid, uuid) to authenticated;

-- "Share out": the task's days that aren't done or skipped go to the chosen
-- people in turn, day by day, starting with the first. Days someone already
-- has are given out again, so the turns stay even.
create or replace function public.share_out_tour_task(p_task_id uuid, p_people uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task public.tour_tasks;
  v_day record;
  v_n integer := coalesce(cardinality(p_people), 0);
  v_i integer := 0;
begin
  select * into v_task from public.tour_tasks where id = p_task_id;
  if not found or not public.can_run_tour_team(v_task.tour_id, v_task.team_id) then
    raise exception 'Only the team''s managers give out its tour tasks.' using errcode = '42501';
  end if;
  if v_n = 0 then
    raise exception 'Choose who to share it out to.';
  end if;
  for v_day in
    select d.id from public.tour_task_days d
    where d.task_id = p_task_id and d.done_at is null and d.skipped_at is null
    order by d.day
  loop
    perform public.assign_tour_task_day(v_day.id, p_people[(v_i % v_n) + 1]);
    v_i := v_i + 1;
  end loop;
  return v_i;
end;
$$;
revoke execute on function public.share_out_tour_task(uuid, uuid[]) from public, anon;
grant execute on function public.share_out_tour_task(uuid, uuid[]) to authenticated;

-- The team's managers skip one day of a task (the team eats out),
-- or put it back. A skipped day keeps who had it, but nobody needs to do it.
create or replace function public.skip_tour_task_day(p_day_id uuid, p_skip boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task public.tour_tasks := public.tour_task_of_day(p_day_id);
begin
  if v_task.id is null or not public.can_skip_tour_task(v_task.tour_id, v_task.team_id) then
    raise exception 'Only the team''s managers skip a tour task.' using errcode = '42501';
  end if;
  update public.tour_task_days
  set skipped_at = case when p_skip then coalesce(skipped_at, now()) end,
    skipped_by = case when p_skip then coalesce(skipped_by, auth.uid()) end
  where id = p_day_id;
end;
$$;
revoke execute on function public.skip_tour_task_day(uuid, boolean) from public, anon;
grant execute on function public.skip_tour_task_day(uuid, boolean) to authenticated;

-- The person with the task: accept it, mark it done (or not done), or hand
-- it back with no text, so the manager gives it to someone else. The
-- team's managers can mark it done or not done too. Nothing on a skipped day.
create or replace function public.tour_task_day_action(p_day_id uuid, p_action text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task public.tour_tasks := public.tour_task_of_day(p_day_id);
  v_day public.tour_task_days;
  v_mine boolean;
  v_runs boolean;
begin
  if v_task.id is null or not public.can_see_tour_team(v_task.tour_id, v_task.team_id) then
    raise exception 'That task isn''t yours.' using errcode = '42501';
  end if;
  select * into v_day from public.tour_task_days where id = p_day_id;
  v_mine := v_day.assignee_id = auth.uid();
  v_runs := public.can_run_tour_team(v_task.tour_id, v_task.team_id);
  if v_day.skipped_at is not null then
    raise exception 'That day is skipped: nobody needs to do it.';
  end if;
  if p_action = 'accept' and v_mine then
    update public.tour_task_days set accepted_at = coalesce(accepted_at, now()) where id = p_day_id;
  elsif p_action = 'hand_back' and v_mine and v_day.done_at is null then
    update public.tour_task_days
    set assignee_id = null, assigned_by = null, assigned_at = null, accepted_at = null,
      handed_back_by = auth.uid(), handed_back_at = now()
    where id = p_day_id;
  elsif p_action = 'done' and v_day.assignee_id is not null and (v_mine or v_runs) then
    update public.tour_task_days
    set done_at = coalesce(done_at, now()), done_by = coalesce(done_by, auth.uid()),
      accepted_at = coalesce(accepted_at, now())
    where id = p_day_id;
  elsif p_action = 'undone' and (v_mine or v_runs) then
    update public.tour_task_days set done_at = null, done_by = null where id = p_day_id;
  else
    raise exception 'That task isn''t yours.' using errcode = '42501';
  end if;
end;
$$;
revoke execute on function public.tour_task_day_action(uuid, text) from public, anon;
grant execute on function public.tour_task_day_action(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- To-dos
-- ---------------------------------------------------------------------------

-- What Today needs: tasks waiting for the member (or their child under 18)
-- to accept, their tasks today, and for the team's managers the days
-- handed back. Never what anyone wrote, since nobody writes anything.
create or replace function public.tours_home()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with mine as (
    -- The member's own tasks and their children's (verified, under 18).
    select d.id, d.day, d.accepted_at, d.done_at, d.assignee_id, k.title, k.at_time, k.tour_id, k.team_id,
      case when d.assignee_id = auth.uid() then 'self' else 'guardian' end as relation
    from public.tour_task_days d
    join public.tour_tasks k on k.id = d.task_id
    join public.tours t on t.id = k.tour_id
    where d.skipped_at is null and d.done_at is null
      and d.day >= public.club_today()
      and (d.assignee_id = auth.uid()
        or public.tour_parent_of(d.assignee_id))
      and public.can_see_tour_team(k.tour_id, k.team_id)
  )
  select case when public.tours_on() then jsonb_build_object(
    'to_accept', coalesce((
      select jsonb_agg(jsonb_build_object(
        'profile_id', m.assignee_id,
        'full_name', public.member_display_name(m.assignee_id),
        'relation', m.relation,
        'tour_id', m.tour_id,
        'team_id', m.team_id,
        'count', m.n
      ) order by m.relation desc, m.tour_id)
      from (
        select assignee_id, relation, tour_id, team_id, count(*)::int as n
        from mine where accepted_at is null
        group by assignee_id, relation, tour_id, team_id
      ) m
    ), '[]'::jsonb),
    'today', coalesce((
      select jsonb_agg(jsonb_build_object(
        'day_id', m.id,
        'profile_id', m.assignee_id,
        'full_name', public.member_display_name(m.assignee_id),
        'relation', m.relation,
        'title', m.title,
        'at_time', m.at_time,
        'tour_id', m.tour_id,
        'team_id', m.team_id
      ) order by m.relation desc, m.at_time nulls last, m.title)
      from mine m where m.day = public.club_today()
    ), '[]'::jsonb),
    'handed_back', coalesce((
      select jsonb_agg(jsonb_build_object('tour_id', h.tour_id, 'team_id', h.team_id, 'count', h.n))
      from (
        select k.tour_id, k.team_id, count(*)::int as n
        from public.tour_task_days d join public.tour_tasks k on k.id = d.task_id
        where d.assignee_id is null and d.handed_back_at is not null and d.skipped_at is null
          and d.day >= public.club_today()
          and public.can_run_tour_team(k.tour_id, k.team_id)
        group by k.tour_id, k.team_id
      ) h
    ), '[]'::jsonb),
    'has_tours', exists (
      select 1 from public.tours t join public.tour_teams tt on tt.tour_id = t.id
      where t.ends_on >= public.club_today() and public.can_see_tour_team(t.id, tt.team_id)
    )
  ) end;
$$;
revoke execute on function public.tours_home() from public, anon;
grant execute on function public.tours_home() to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'member_todos_before_tours'
  ) then
    alter function public.member_todos(uuid, timestamptz) rename to member_todos_before_tours;
  end if;
end;
$$;

revoke execute on function public.member_todos_before_tours(uuid, timestamptz) from public, anon, authenticated;

create or replace function public.member_todos(p_profile_id uuid, p_now timestamptz default now())
returns table (todo_key text, title text, detail text, href text)
language plpgsql
set search_path = ''
as $$
declare
  v_old_claims text;
  v_old_sub text;
  r record;
  v_home jsonb;
  v_today date;
begin
  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);

  for r in select * from public.member_todos_before_tours(p_profile_id, p_now) loop
    todo_key := r.todo_key; title := r.title; detail := r.detail; href := r.href;
    return next;
  end loop;

  perform set_config('request.jwt.claims', json_build_object('sub', p_profile_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_profile_id::text, true);

  v_home := public.tours_home();
  v_today := (p_now at time zone public.club_timezone())::date;
  if v_home is not null then
    -- Tasks to accept: one to-do per person and tour, its key changing with
    -- the count, so a new task tells them again. A parent gets their child's.
    for r in select * from jsonb_array_elements(v_home -> 'to_accept') loop
      todo_key := 'tour-accept:' || (r.value ->> 'profile_id') || ':' || (r.value ->> 'tour_id') || ':' || (r.value ->> 'count');
      title := case when r.value ->> 'relation' = 'self'
        then 'Accept ' || (r.value ->> 'count') || case when (r.value ->> 'count')::int = 1 then ' tour task' else ' tour tasks' end
        else coalesce(r.value ->> 'full_name', 'Your child') || ' has ' || (r.value ->> 'count')
          || case when (r.value ->> 'count')::int = 1 then ' tour task' else ' tour tasks' end || ' to accept' end;
      detail := 'Your team manager gave out tour tasks';
      href := '/tours/roster?tour=' || (r.value ->> 'tour_id') || '&team=' || (r.value ->> 'team_id');
      return next;
    end loop;

    -- Today's tasks: one to-do a day for the member, one for each child.
    for r in
      select x.value ->> 'profile_id' as profile_id, x.value ->> 'relation' as relation,
        x.value ->> 'full_name' as full_name, min(x.value ->> 'tour_id') as tour_id,
        min(x.value ->> 'team_id') as team_id, count(*)::int as n
      from jsonb_array_elements(v_home -> 'today') x
      group by 1, 2, 3
    loop
      todo_key := 'tour-today:' || r.profile_id || ':' || to_char(v_today, 'YYYY-MM-DD');
      title := case when r.relation = 'self'
        then case when r.n = 1 then 'You have a tour task today' else 'You have ' || r.n || ' tour tasks today' end
        else coalesce(r.full_name, 'Your child') || case when r.n = 1 then ' has a tour task today' else ' has ' || r.n || ' tour tasks today' end end;
      detail := 'Mark it done when it''s done';
      href := '/tours/roster?tour=' || r.tour_id || '&team=' || r.team_id;
      return next;
    end loop;

    -- Days handed back, for the team's managers.
    for r in select * from jsonb_array_elements(v_home -> 'handed_back') loop
      todo_key := 'tour-handed-back:' || (r.value ->> 'tour_id') || ':' || (r.value ->> 'team_id') || ':' || (r.value ->> 'count');
      title := 'Give out ' || (r.value ->> 'count')
        || case when (r.value ->> 'count')::int = 1 then ' tour task' else ' tour tasks' end || ' again';
      detail := 'Someone handed a task back';
      href := '/tours/roster?tour=' || (r.value ->> 'tour_id') || '&team=' || (r.value ->> 'team_id');
      return next;
    end loop;
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
end;
$$;

revoke execute on function public.member_todos(uuid, timestamptz) from public, anon, authenticated;

commit;
