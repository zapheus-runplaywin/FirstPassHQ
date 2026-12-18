-- Training partners stay off a tour unless they are elevated for it
-- (docs/specs/tours.md, TOUR-2 and TOUR-13; Matt, 18 December 2026, thread
-- "Hide tour items from training partners": "With tours don't show this for
-- training partners unless they are elevated for the tour").
--
-- A team's athletes are picked as touring athletes or training partners.
-- Until now every athlete in a touring team was on the tour. Now a training
-- partner is left off it: off the roster, given no tasks, and the tour,
-- its to-dos and its calendar entry are hidden from them and their parents.
-- The team's head coach or an admin can elevate a training partner for one
-- tour, which puts them on it like a touring athlete, and take that back.
--
-- Additive only: one new table, new functions, and new versions of
-- tour_people and tour_roster. No row is changed. A task day already given
-- to a training partner keeps its assignee; the roster shows it as not
-- given out (so the manager gives it to someone on the tour), and if the
-- training partner is elevated it is theirs again.

begin;

create table if not exists public.tour_elevated (
  tour_id uuid not null references public.tours (id) on delete cascade,
  team_id uuid not null references public.teams (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  elevated_by uuid references public.profiles (id) on delete set null,
  elevated_at timestamptz not null default now(),
  primary key (tour_id, team_id, profile_id)
);
create index if not exists tour_elevated_profile_idx on public.tour_elevated (profile_id);
alter table public.tour_elevated enable row level security;
drop policy if exists "no AI assistant sign-ins" on public.tour_elevated;
create policy "no AI assistant sign-ins" on public.tour_elevated
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
revoke all on public.tour_elevated from public, anon, authenticated;
grant all on public.tour_elevated to service_role;

-- Whether a training partner of the team was elevated for this tour.
create or replace function public.tour_elevated_of(p_tour_id uuid, p_team_id uuid, p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.tour_elevated e
    where e.tour_id = p_tour_id and e.team_id = p_team_id and e.profile_id = p_profile_id
  );
$$;
revoke execute on function public.tour_elevated_of(uuid, uuid, uuid) from public, anon, authenticated;

-- The people on a touring team for this tour: its athletes, coaches,
-- managers and physios, less athletes marked Not touring and training
-- partners not elevated for the tour, plus the athletes brought in.
create or replace function public.tour_people(p_tour_id uuid, p_team_id uuid)
returns table (profile_id uuid, full_name text, team_role text, is_minor boolean, brought_in boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select x.profile_id, x.full_name, x.team_role, x.is_minor, x.brought_in
  from (
    select distinct on (p.id) p.id as profile_id, public.member_display_name(p.id) as full_name,
      tm.team_role::text as team_role,
      public.is_minor(coalesce(p.date_of_birth, p.declared_date_of_birth), p.under_17) as is_minor,
      false as brought_in
    from public.team_members tm
    join public.profiles p on p.id = tm.profile_id
    where tm.team_id = p_team_id
      and tm.team_role in ('athlete', 'coach', 'manager', 'physio')
      and tm.temporary_place_id is null
      and p.status = 'approved'
      and not (tm.team_role = 'athlete' and public.tour_not_touring_of(p_tour_id, p_team_id, p.id))
      and not (tm.team_role = 'athlete' and tm.selection is not distinct from 'training_partner'
        and not public.tour_elevated_of(p_tour_id, p_team_id, p.id))
    order by p.id,
      case tm.team_role when 'manager' then 0 when 'coach' then 1 when 'physio' then 2 else 3 end
  ) x
  union all
  select p.id, public.member_display_name(p.id), 'athlete',
    public.is_minor(coalesce(p.date_of_birth, p.declared_date_of_birth), p.under_17), true
  from public.team_temporary_places tp
  join public.profiles p on p.id = tp.profile_id and p.status = 'approved'
  where tp.tour_id = p_tour_id and tp.team_id = p_team_id
    and not exists (
      select 1 from public.team_members tm
      where tm.team_id = p_team_id and tm.profile_id = p.id and tm.temporary_place_id is null
        and tm.team_role in ('athlete', 'coach', 'manager', 'physio')
    );
$$;
revoke execute on function public.tour_people(uuid, uuid) from public, anon, authenticated;

-- Admins and the team's head coach, while they hold the coach role, the
-- same people who bring athletes in (TOUR-10), on any tour of a team.
create or replace function public.can_elevate_for_tour(p_tour_id uuid, p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.tours_on()
    and public.tour_has_team(p_tour_id, p_team_id)
    and (select g.kind from public.teams g where g.id = p_team_id) = 'team'
    and (
      public.is_admin()
      or (public.has_role('coach') and exists (
        select 1 from public.team_members tm
        join public.teams t on t.id = tm.team_id
        where tm.team_id = p_team_id and tm.profile_id = auth.uid()
          and tm.team_role = 'coach' and tm.coach_title = 'head_coach'
          and tm.temporary_place_id is null and not t.archived
      ))
    );
$$;
revoke execute on function public.can_elevate_for_tour(uuid, uuid) from public, anon;
grant execute on function public.can_elevate_for_tour(uuid, uuid) to authenticated;

-- Elevates one of the team's training partners for this tour, or takes it
-- back. Taking it back hands back their tasks not done, as Not touring does.
create or replace function public.set_tour_elevated(p_tour_id uuid, p_team_id uuid, p_profile_id uuid, p_elevated boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_elevate_for_tour(p_tour_id, p_team_id) then
    raise exception 'Only an admin or the team''s head coach takes a training partner on a tour.'
      using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.team_members tm
    where tm.team_id = p_team_id and tm.profile_id = p_profile_id
      and tm.team_role = 'athlete' and tm.selection = 'training_partner'
      and tm.temporary_place_id is null
  ) then
    raise exception 'Only the team''s own training partners are taken on a tour this way.';
  end if;
  if p_elevated then
    insert into public.tour_elevated (tour_id, team_id, profile_id, elevated_by)
    values (p_tour_id, p_team_id, p_profile_id, auth.uid())
    on conflict do nothing;
  else
    delete from public.tour_elevated
    where tour_id = p_tour_id and team_id = p_team_id and profile_id = p_profile_id;
    perform public.unassign_from_tour(p_tour_id, p_team_id, p_profile_id);
  end if;
end;
$$;
revoke execute on function public.set_tour_elevated(uuid, uuid, uuid, boolean) from public, anon;
grant execute on function public.set_tour_elevated(uuid, uuid, uuid, boolean) to authenticated;

-- The roster now says who is a training partner elevated for the tour, and
-- lists the training partners left at home for whoever elevates them. A day
-- given to someone no longer on the tour, and not done, shows as not given
-- out, so nobody off the tour is named against it.
create or replace function public.tour_roster(p_tour_id uuid, p_team_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with on_tour as (
    select coalesce(array_agg(x.profile_id), '{}'::uuid[]) as ids
    from public.tour_people(p_tour_id, p_team_id) x
  )
  select case when public.can_see_tour_team(p_tour_id, p_team_id) then jsonb_build_object(
    'tour', (select jsonb_build_object('id', t.id, 'name', t.name, 'starts_on', t.starts_on, 'ends_on', t.ends_on,
               'bring_in', t.bring_in, 'bring_in_outside', t.bring_in_outside)
             from public.tours t where t.id = p_tour_id),
    'team', (select jsonb_build_object('id', g.id, 'name', g.name, 'kind', g.kind) from public.teams g where g.id = p_team_id),
    'can_run', public.can_run_tour_team(p_tour_id, p_team_id),
    'can_skip', public.can_skip_tour_task(p_tour_id, p_team_id),
    'can_bring_in', public.can_bring_in_for_tour(p_tour_id, p_team_id),
    'can_mark_touring', public.can_mark_not_touring(p_tour_id, p_team_id),
    'can_elevate', public.can_elevate_for_tour(p_tour_id, p_team_id),
    'is_admin', public.is_admin(),
    'me', auth.uid(),
    'my_children', coalesce((
      select jsonb_agg(g.athlete_id)
      from public.guardianships g
      where g.guardian_id = auth.uid() and public.tour_parent_of(g.athlete_id)
    ), '[]'::jsonb),
    'people', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.profile_id, 'name', p.full_name, 'role', p.team_role,
        'brought_in', p.brought_in,
        'elevated', public.tour_elevated_of(p_tour_id, p_team_id, p.profile_id))
        order by p.full_name)
      from public.tour_people(p_tour_id, p_team_id) p
    ), '[]'::jsonb),
    -- Who isn't touring, for whoever marks it (names only, no reason).
    'not_touring', case when public.can_mark_not_touring(p_tour_id, p_team_id) then coalesce((
      select jsonb_agg(jsonb_build_object('id', n.profile_id, 'name', public.member_display_name(n.profile_id))
        order by public.member_display_name(n.profile_id))
      from public.tour_not_touring n
      where n.tour_id = p_tour_id and n.team_id = p_team_id
    ), '[]'::jsonb) else '[]'::jsonb end,
    -- The team's training partners not on the tour, for whoever elevates
    -- them (names only).
    'training_partners', case when public.can_elevate_for_tour(p_tour_id, p_team_id) then coalesce((
      select jsonb_agg(jsonb_build_object('id', tm.profile_id, 'name', public.member_display_name(tm.profile_id))
        order by public.member_display_name(tm.profile_id))
      from public.team_members tm
      join public.profiles p on p.id = tm.profile_id and p.status = 'approved'
      where tm.team_id = p_team_id and tm.team_role = 'athlete' and tm.selection = 'training_partner'
        and tm.temporary_place_id is null
        and not public.tour_elevated_of(p_tour_id, p_team_id, tm.profile_id)
    ), '[]'::jsonb) else '[]'::jsonb end,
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
        'assignee_id', d.shown_assignee,
        'assignee_name', case when d.shown_assignee is null then null else public.member_display_name(d.shown_assignee) end,
        'accepted', d.shown_assignee is not null and d.accepted_at is not null,
        'done', d.done_at is not null,
        'skipped', d.skipped_at is not null,
        'handed_back', d.handed_back_at is not null and d.assignee_id is null
      ) order by d.day)
      from (
        select d.*, case
            when d.assignee_id is null then null
            when d.done_at is null and not (d.assignee_id = any (o.ids)) then null
            else d.assignee_id end as shown_assignee
        from public.tour_task_days d
        join public.tour_tasks k on k.id = d.task_id
        cross join on_tour o
        where k.tour_id = p_tour_id and k.team_id = p_team_id
      ) d
    ), '[]'::jsonb)
  ) end
  from on_tour;
$$;

-- Today's tour to-dos count only tasks of people on the tour, so a task day
-- given to a training partner before this change tells nobody, not even a
-- parent with another child on the tour.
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
      and public.tour_is_on(k.tour_id, k.team_id, d.assignee_id)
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

commit;
