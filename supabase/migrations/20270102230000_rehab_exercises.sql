-- Physio rehab exercises (Matt, 2 January 2027: "Physio rehab is a great
-- idea"; "Go, build it" on the design).
--
-- While an injury is open, one of the athlete's physios (can_acknowledge_injury:
-- their squad's or team's physio or the Head Physio, for an under 18 only with
-- a parent's health consent, never as the athlete or their parent) sets
-- exercises to do on chosen days. The athlete, or their verified parent, can
-- add exercises an outside physio gave them, kept apart and marked as the
-- family's. The athlete, or a parent for them, ticks them off, today or
-- yesterday.
--
-- Who sees the exercises and the ticks: the athlete, their verified parents
-- and the physios who look after them. Nobody else: coaches, managers, the
-- committee and admins get one history line, that a plan is set. Once the
-- athlete has left, the committee members and admins who hold the injury
-- record read the exercises, never the ticks, which go with the account.
--
-- Each of the two plans (the physio's, the family's) has a review date. Once
-- it passes, its exercises stop until someone keeps the plan. Clearing the
-- injury stops them too, and a clearance sent back starts them again; the days
-- between are gaps, never missed days. Nothing here decides a clearance.
--
-- Changing an exercise ends the old wording and starts a new one, so what was
-- done before is never rewritten.
--
-- Off until an admin turns on Rehab exercises (features.rehabExercises).
-- Turning it off hides everything and deletes nothing.
--
-- Additive: four new tables reached only through functions, a history kind,
-- and two functions made again around the ones before them (member_todos,
-- purge_expired_records). No stored row changes.

begin;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- At most two to an injury: the club physios' ('club') and the family's.
create table if not exists public.rehab_plans (
  injury_id uuid not null references public.injuries (id) on delete cascade,
  source text not null check (source in ('club', 'family')),
  -- The last day the exercises show without someone keeping the plan.
  review_on date not null,
  set_by uuid references public.profiles (id) on delete set null,
  set_by_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (injury_id, source)
);

drop trigger if exists rehab_plans_touch_updated_at on public.rehab_plans;
create trigger rehab_plans_touch_updated_at
  before update on public.rehab_plans
  for each row execute function public.touch_updated_at();

create table if not exists public.rehab_exercises (
  id uuid primary key default gen_random_uuid(),
  injury_id uuid not null,
  source text not null,
  name text not null check (length(btrim(name)) between 1 and 100),
  how text check (length(how) <= 500),
  -- The days of the week it is done on: 1 is Monday, 7 is Sunday.
  days smallint[] not null
    check (cardinality(days) between 1 and 7 and days <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  starts_on date not null default public.club_today(),
  -- The first day it no longer counts; null while it's in the plan.
  stopped_on date,
  stopped_by_name text,
  stop_reason text check (length(stop_reason) <= 500),
  -- It was changed: a newer wording took its place.
  replaced boolean not null default false,
  added_by uuid references public.profiles (id) on delete set null,
  added_by_name text,
  created_at timestamptz not null default now(),
  foreign key (injury_id, source) references public.rehab_plans (injury_id, source) on delete cascade
);

create index if not exists rehab_exercises_injury_idx on public.rehab_exercises (injury_id, source);

create table if not exists public.rehab_ticks (
  exercise_id uuid not null references public.rehab_exercises (id) on delete cascade,
  -- The club's day it was done on.
  day date not null,
  ticked_by uuid references public.profiles (id) on delete set null,
  ticked_by_name text,
  ticked_at timestamptz not null default now(),
  primary key (exercise_id, day)
);

-- Days that don't count: while the injury was cleared (both plans, source
-- null), or after a plan's review date until it was kept.
create table if not exists public.rehab_gaps (
  id uuid primary key default gen_random_uuid(),
  injury_id uuid not null references public.injuries (id) on delete cascade,
  source text check (source in ('club', 'family')),
  from_on date not null,
  -- The last day of the gap; null while it lasts.
  to_on date
);

create index if not exists rehab_gaps_injury_idx on public.rehab_gaps (injury_id);

-- Reached only through the functions below. There is no read rule on purpose:
-- the injury's own rules are wider than these.
alter table public.rehab_plans enable row level security;
alter table public.rehab_exercises enable row level security;
alter table public.rehab_ticks enable row level security;
alter table public.rehab_gaps enable row level security;
revoke all on table public.rehab_plans, public.rehab_exercises, public.rehab_ticks, public.rehab_gaps
  from public, anon, authenticated;
grant all on table public.rehab_plans, public.rehab_exercises, public.rehab_ticks, public.rehab_gaps
  to service_role;

-- An AI assistant's sign-in is refused here as on every table.
drop policy if exists "no AI assistant sign-ins" on public.rehab_plans;
create policy "no AI assistant sign-ins" on public.rehab_plans
  as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.rehab_exercises;
create policy "no AI assistant sign-ins" on public.rehab_exercises
  as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.rehab_ticks;
create policy "no AI assistant sign-ins" on public.rehab_ticks
  as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.rehab_gaps;
create policy "no AI assistant sign-ins" on public.rehab_gaps
  as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));

-- ---------------------------------------------------------------------------
-- Who may do what. Not for the app to call.
-- ---------------------------------------------------------------------------

-- Rehab exercises (and Injuries, which they are part of) are on for the athlete.
create or replace function public.rehab_on(p_athlete_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.feature_on_for(p_athlete_id, 'injuries')
    and public.feature_on_for(p_athlete_id, 'rehabExercises', false);
$$;
revoke execute on function public.rehab_on(uuid) from public, anon, authenticated;

-- Whose exercises the signed-in member writes for this athlete: 'family' for
-- the athlete and their parents, 'club' for the athlete's physios, or null.
-- A physio who is the athlete or their parent is family here.
create or replace function public.rehab_side(p_athlete_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when not public.rehab_on(p_athlete_id) then null
    when public.can_report_for(p_athlete_id) then 'family'
    when public.can_acknowledge_injury(p_athlete_id) then 'club'
  end;
$$;
revoke execute on function public.rehab_side(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- The days an exercise counts on. Not for the app to call.
-- ---------------------------------------------------------------------------

-- Each day from p_from to p_to the exercise was to be done, or was done, and
-- whether it was.
create or replace function public.rehab_days(p_exercise public.rehab_exercises, p_from date, p_to date)
returns table (day date, done boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select g.day::date, t.day is not null
  from generate_series(
    greatest(p_exercise.starts_on, p_from)::timestamp, p_to::timestamp, interval '1 day'
  ) g(day)
  join public.rehab_plans p
    on p.injury_id = p_exercise.injury_id and p.source = p_exercise.source
  left join public.rehab_ticks t on t.exercise_id = p_exercise.id and t.day = g.day::date
  where t.day is not null
    or (
      extract(isodow from g.day)::smallint = any (p_exercise.days)
      and (p_exercise.stopped_on is null or g.day::date < p_exercise.stopped_on)
      and g.day::date <= p.review_on
      and not exists (
        select 1 from public.rehab_gaps x
        where x.injury_id = p_exercise.injury_id
          and (x.source is null or x.source = p_exercise.source)
          and g.day::date >= x.from_on and (x.to_on is null or g.day::date <= x.to_on)
      )
    );
$$;
revoke execute on function public.rehab_days(public.rehab_exercises, date, date)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Clearing stops the exercises; sending a clearance back starts them again
-- ---------------------------------------------------------------------------

create or replace function public.rehab_follows_clearance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.rehab_plans where injury_id = new.id) then
    return new;
  end if;
  if new.status = 'cleared' and old.status <> 'cleared' then
    insert into public.rehab_gaps (injury_id, from_on) values (new.id, public.club_today());
  elsif new.status <> 'cleared' and old.status = 'cleared' then
    delete from public.rehab_gaps
    where injury_id = new.id and source is null and to_on is null
      and from_on >= public.club_today();
    update public.rehab_gaps set to_on = public.club_today() - 1
    where injury_id = new.id and source is null and to_on is null;
  end if;
  return new;
end;
$$;
revoke execute on function public.rehab_follows_clearance() from public, anon, authenticated;

drop trigger if exists injuries_rehab_follows_clearance on public.injuries;
create trigger injuries_rehab_follows_clearance
  after update of status on public.injuries
  for each row execute function public.rehab_follows_clearance();

-- ---------------------------------------------------------------------------
-- Reading
-- ---------------------------------------------------------------------------

-- One injury's rehab, for its page: each plan, its exercises (stopped ones
-- too), and how many of its days so far were done. A day is done when
-- everything for it was. Null for anyone who may not see it, and when there
-- is nothing to see or set.
create or replace function public.injury_rehab(p_injury_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_injury public.injuries;
  v_side text;
  v_today date := public.club_today();
  v_left boolean;
begin
  select * into v_injury from public.injuries where id = p_injury_id;
  if v_injury.id is null then return null; end if;
  v_left := v_injury.athlete_left_at is not null;
  if v_left then
    -- The record the club keeps after someone leaves: exercises, no ticks.
    if not public.is_approved() or not public.committee_sees_injuries_of(v_injury.athlete_id)
       or not public.rehab_on(auth.uid()) then
      return null;
    end if;
  else
    v_side := public.rehab_side(v_injury.athlete_id);
    if v_side is null then return null; end if;
  end if;

  return jsonb_build_object(
    'injury_id', v_injury.id,
    'athlete_id', v_injury.athlete_id,
    'athlete_name', case when v_left then v_injury.athlete_name else public.member_display_name(v_injury.athlete_id) end,
    'side', v_side,
    'open', not v_left and v_injury.status <> 'cleared',
    'can_start', not v_left and v_injury.status = 'injured',
    'plans', coalesce((
      select jsonb_agg(jsonb_build_object(
        'source', p.source,
        'review_on', p.review_on,
        'set_by_name', p.set_by_name,
        'due', case when v_left then 0 else c.due end,
        'done', case when v_left then 0 else c.done end,
        'exercises', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', e.id, 'name', e.name, 'how', e.how, 'days', e.days,
            'starts_on', e.starts_on, 'stopped_on', e.stopped_on,
            'stopped_by_name', e.stopped_by_name, 'stop_reason', e.stop_reason,
            'replaced', e.replaced, 'added_by_name', e.added_by_name,
            -- The last two weeks, day by day. Today only once it's done.
            'recent', case when v_left then '[]'::jsonb else coalesce((
              select jsonb_agg(jsonb_build_object('day', d.day, 'done', d.done,
                'by', (select t.ticked_by_name from public.rehab_ticks t
                       where t.exercise_id = e.id and t.day = d.day
                         and t.ticked_by is distinct from v_injury.athlete_id)) order by d.day)
              from public.rehab_days(e, v_today - 13, v_today) d
              where d.day < v_today or d.done
            ), '[]'::jsonb) end
          ) order by e.stopped_on is not null, e.created_at, e.id)
          from public.rehab_exercises e
          where e.injury_id = p.injury_id and e.source = p.source
        ), '[]'::jsonb)
      ) order by p.source)
      from public.rehab_plans p
      cross join lateral (
        select count(*)::int as due, count(*) filter (where x.done)::int as done
        from (
          select d.day, bool_and(d.done) as done
          from public.rehab_exercises e
          cross join lateral public.rehab_days(e, e.starts_on, v_today) d
          where e.injury_id = p.injury_id and e.source = p.source
          group by d.day
        ) x
        where x.day < v_today or x.done
      ) c
      where p.injury_id = v_injury.id
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.injury_rehab(uuid) from public, anon;
grant execute on function public.injury_rehab(uuid) to authenticated;

-- What the signed-in athlete, and each child a parent looks after, has to do
-- today: every open injury's exercises together, yesterday's for a late tick,
-- and the week's days done. One row per person with a plan that is running.
-- acts: this is the member's own job (it's theirs, or the child has no
-- sign-in), so it's on their to-do list.
create or replace function public.my_rehab()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with today as (select public.club_today() as day),
  mine as (
    select auth.uid() as athlete_id
    union
    select g.athlete_id from public.guardianships g where g.guardian_id = auth.uid()
  ),
  running as (
    select m.athlete_id, e, p.review_on
    from mine m
    join public.injuries i
      on i.athlete_id = m.athlete_id and i.status <> 'cleared' and i.athlete_left_at is null
    join public.rehab_plans p on p.injury_id = i.id
    join public.rehab_exercises e on e.injury_id = p.injury_id and e.source = p.source
    where public.rehab_side(m.athlete_id) = 'family'
  ),
  days as (
    select r.athlete_id, (r.e).id as exercise_id, (r.e).name, (r.e).how, (r.e).source, (r.e).injury_id,
      (r.e).created_at, d.day, d.done
    from running r cross join today t
    -- From yesterday or Monday, whichever is earlier, to Sunday.
    cross join lateral public.rehab_days(r.e,
      least(t.day - 1, date_trunc('week', t.day::timestamp)::date),
      date_trunc('week', t.day::timestamp)::date + 6) d
  )
  select coalesce(jsonb_agg(x.person order by x.acts desc, x.name), '[]'::jsonb)
  from (
    select public.member_display_name(p.id) as name,
      (p.id = auth.uid() or p.no_sign_in) as acts,
      jsonb_build_object(
        'athlete_id', p.id,
        'athlete_name', public.member_display_name(p.id),
        'acts', p.id = auth.uid() or p.no_sign_in,
        'today_on', t.day,
        'today', coalesce((select jsonb_agg(jsonb_build_object('id', d.exercise_id, 'injury_id', d.injury_id,
            'name', d.name, 'how', d.how, 'source', d.source, 'done', d.done) order by d.source, d.created_at, d.exercise_id)
          from days d where d.athlete_id = p.id and d.day = t.day), '[]'::jsonb),
        'yesterday', coalesce((select jsonb_agg(jsonb_build_object('id', d.exercise_id, 'injury_id', d.injury_id,
            'name', d.name, 'how', d.how, 'source', d.source, 'done', d.done) order by d.source, d.created_at, d.exercise_id)
          from days d where d.athlete_id = p.id and d.day = t.day - 1), '[]'::jsonb),
        'week_due', (select count(distinct d.day) from days d
          where d.athlete_id = p.id and d.day >= date_trunc('week', t.day::timestamp)::date),
        'week_done', (select count(*) from (
          select d.day from days d
          where d.athlete_id = p.id and d.day >= date_trunc('week', t.day::timestamp)::date
          group by d.day having bool_and(d.done)) w)
      ) as person
    from public.profiles p cross join today t
    where exists (
      select 1 from running r
      where r.athlete_id = p.id and (r.e).stopped_on is null and r.review_on >= t.day
    )
  ) x;
$$;
revoke execute on function public.my_rehab() from public, anon;
grant execute on function public.my_rehab() to authenticated;

-- The plans the signed-in member should keep, change or end: a physio's for
-- the club's, the family's for their own. From 3 days before the review date
-- until someone does.
create or replace function public.my_rehab_reviews()
returns table (injury_id uuid, athlete_id uuid, athlete_name text, source text, review_on date)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.athlete_id, public.member_display_name(i.athlete_id), p.source, p.review_on
  from public.rehab_plans p
  join public.injuries i on i.id = p.injury_id
  where i.status <> 'cleared' and i.athlete_left_at is null
    and p.review_on <= public.club_today() + 3
    and exists (
      select 1 from public.rehab_exercises e
      where e.injury_id = p.injury_id and e.source = p.source and e.stopped_on is null
    )
    and public.rehab_side(i.athlete_id) = p.source
  order by p.review_on, i.id;
$$;
revoke execute on function public.my_rehab_reviews() from public, anon;
grant execute on function public.my_rehab_reviews() to authenticated;

-- Both lists in one trip, for Today and the Family tab.
create or replace function public.rehab_home()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'people', public.my_rehab(),
    'reviews', coalesce((select jsonb_agg(to_jsonb(r) order by r.review_on) from public.my_rehab_reviews() r), '[]'::jsonb)
  );
$$;
revoke execute on function public.rehab_home() from public, anon;
grant execute on function public.rehab_home() to authenticated;

-- ---------------------------------------------------------------------------
-- Changing
-- ---------------------------------------------------------------------------

-- The injury, locked for a change to its exercises, and the side the member
-- writes. Not for the app to call.
create or replace function public.rehab_injury_to_change(p_injury_id uuid)
returns table (injury public.injuries, side text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_injury public.injuries;
begin
  select * into v_injury from public.injuries i where i.id = p_injury_id for update;
  if v_injury.id is null or v_injury.athlete_left_at is not null then
    raise exception 'This injury isn''t available';
  end if;
  side := public.rehab_side(v_injury.athlete_id);
  if side is null then
    raise exception 'Only the athlete''s physios, the athlete and their parents can change rehab exercises';
  end if;
  if v_injury.status = 'cleared' then
    raise exception 'This injury is cleared, so its rehab exercises have finished';
  end if;
  injury := v_injury;
  return next;
end;
$$;
revoke execute on function public.rehab_injury_to_change(uuid) from public, anon, authenticated;

-- Keeps a plan running to a new review date. The days since an old one passed
-- become a gap. Not for the app to call.
create or replace function public.rehab_keep_until(p_injury_id uuid, p_source text, p_review_on date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := public.club_today();
  v_old date;
begin
  if p_review_on is null or p_review_on <= v_today or p_review_on > v_today + 42 then
    raise exception 'Choose a review date within the next 6 weeks';
  end if;
  select review_on into v_old from public.rehab_plans
  where injury_id = p_injury_id and source = p_source;
  if v_old < v_today - 1 then
    insert into public.rehab_gaps (injury_id, source, from_on, to_on)
    values (p_injury_id, p_source, v_old + 1, v_today - 1);
  end if;
  update public.rehab_plans set review_on = p_review_on
  where injury_id = p_injury_id and source = p_source;
end;
$$;
revoke execute on function public.rehab_keep_until(uuid, text, date) from public, anon, authenticated;

-- Adds an exercise (p_exercise_id null) or changes one. A physio adds to the
-- club's plan, the family to theirs; nobody changes the other's. A new plan
-- can only start while the injury is still open, not waiting for sign-off.
create or replace function public.save_rehab_exercise(
  p_injury_id uuid,
  p_exercise_id uuid,
  p_name text,
  p_how text,
  p_days integer[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v record;
  v_old public.rehab_exercises;
  v_name text := btrim(coalesce(p_name, ''));
  v_how text := nullif(btrim(coalesce(p_how, '')), '');
  v_days smallint[] := array(select distinct d::smallint from unnest(p_days) d where d between 1 and 7 order by 1);
  v_today date := public.club_today();
  v_review date;
  v_active int;
  v_id uuid;
begin
  select * into v from public.rehab_injury_to_change(p_injury_id);
  if length(v_name) not between 1 and 100 then
    raise exception 'Name the exercise, in up to 100 characters';
  end if;
  if length(v_how) > 500 then
    raise exception 'Keep how to do it under 500 characters';
  end if;
  if cardinality(v_days) = 0 then
    raise exception 'Pick at least one day';
  end if;

  select review_on into v_review from public.rehab_plans
  where injury_id = p_injury_id and source = v.side;
  select count(*) into v_active from public.rehab_exercises
  where injury_id = p_injury_id and source = v.side and stopped_on is null;

  if p_exercise_id is not null then
    select * into v_old from public.rehab_exercises
    where id = p_exercise_id and injury_id = p_injury_id and stopped_on is null;
    if v_old.id is null then
      raise exception 'This exercise has been stopped or changed. Go back and look again';
    end if;
    if v_old.source <> v.side then
      raise exception 'You can''t change an exercise someone else gave';
    end if;
    if v_old.name = v_name and v_old.how is not distinct from v_how and v_old.days = v_days then
      return v_old.id;
    end if;
    if v_old.starts_on >= v_today then
      -- Added today, so nothing before it to keep.
      update public.rehab_exercises set name = v_name, how = v_how, days = v_days where id = v_old.id;
      return v_old.id;
    end if;
    update public.rehab_exercises
    set stopped_on = v_today, replaced = true, stopped_by_name = public.my_display_name()
    where id = v_old.id;
  else
    if v_active >= 8 then
      raise exception 'There are 8 exercises already. Stop one first';
    end if;
    if v_active = 0 then
      if (v.injury).status <> 'injured' then
        raise exception 'This injury is waiting for sign-off, so new exercises can''t be started now';
      end if;
      if v_review is null then
        insert into public.rehab_plans (injury_id, source, review_on, set_by, set_by_name)
        values (p_injury_id, v.side, v_today + 14, auth.uid(), public.my_display_name());
      else
        -- A plan that ended starts again, with its own two weeks.
        perform public.rehab_keep_until(p_injury_id, v.side, v_today + 14);
        update public.rehab_plans set set_by = auth.uid(), set_by_name = public.my_display_name()
        where injury_id = p_injury_id and source = v.side;
      end if;
      -- All that anyone else who reads the injury is told.
      insert into public.injury_updates (injury_id, author_id, author_name, author_role, kind, notes)
      values (p_injury_id, auth.uid(), public.my_display_name(),
        case when v.side = 'club' then 'physio' end, 'rehab_set', 'Rehab exercises are set.');
    elsif v_review < v_today then
      perform public.rehab_keep_until(p_injury_id, v.side, v_today + 14);
    end if;
  end if;

  insert into public.rehab_exercises (injury_id, source, name, how, days, starts_on, added_by, added_by_name, created_at)
  values (p_injury_id, v.side, v_name, v_how, v_days, v_today, auth.uid(), public.my_display_name(),
    -- A changed exercise keeps its place in the list.
    coalesce(v_old.created_at, clock_timestamp()))
  returning id into v_id;
  -- Done already today, before it was changed.
  update public.rehab_ticks set exercise_id = v_id where exercise_id = v_old.id and day = v_today;
  return v_id;
end;
$$;
revoke execute on function public.save_rehab_exercise(uuid, uuid, text, text, integer[]) from public, anon;
grant execute on function public.save_rehab_exercise(uuid, uuid, text, text, integer[]) to authenticated;

-- Stops an exercise; what was done is kept. A physio can stop one the family
-- added, saying why, which the family reads. The family can't stop a
-- physio's.
create or replace function public.stop_rehab_exercise(p_exercise_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v record;
  v_exercise public.rehab_exercises;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select * into v_exercise from public.rehab_exercises where id = p_exercise_id;
  if v_exercise.id is null then
    raise exception 'This exercise isn''t available';
  end if;
  select * into v from public.rehab_injury_to_change(v_exercise.injury_id);
  if v.side = 'family' and v_exercise.source = 'club' then
    raise exception 'Talk to the physio who set this exercise about stopping it';
  end if;
  if v.side = 'club' and v_exercise.source = 'family' and v_reason is null then
    raise exception 'Say why you''re stopping it, for the family to read';
  end if;
  if length(v_reason) > 500 then
    raise exception 'Keep the reason under 500 characters';
  end if;
  update public.rehab_exercises
  set stopped_on = public.club_today(), stopped_by_name = public.my_display_name(), stop_reason = v_reason
  where id = p_exercise_id and stopped_on is null;
end;
$$;
revoke execute on function public.stop_rehab_exercise(uuid, text) from public, anon;
grant execute on function public.stop_rehab_exercise(uuid, text) to authenticated;

-- Keeps the member's side of the plan going to a new review date, or ends it
-- (p_review_on null): every exercise in it stops.
create or replace function public.review_rehab_plan(p_injury_id uuid, p_review_on date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v record;
begin
  select * into v from public.rehab_injury_to_change(p_injury_id);
  if not exists (
    select 1 from public.rehab_exercises
    where injury_id = p_injury_id and source = v.side and stopped_on is null
  ) then
    raise exception 'There are no exercises to review';
  end if;
  if p_review_on is null then
    update public.rehab_exercises
    set stopped_on = public.club_today(), stopped_by_name = public.my_display_name()
    where injury_id = p_injury_id and source = v.side and stopped_on is null;
  else
    perform public.rehab_keep_until(p_injury_id, v.side, p_review_on);
  end if;
end;
$$;
revoke execute on function public.review_rehab_plan(uuid, date) from public, anon;
grant execute on function public.review_rehab_plan(uuid, date) to authenticated;

-- Ticks an exercise off for today or yesterday, or takes the tick back: the
-- athlete, or a parent for them. Never a physio.
create or replace function public.tick_rehab_exercise(p_exercise_id uuid, p_day date, p_done boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v record;
  v_exercise public.rehab_exercises;
  v_today date := public.club_today();
begin
  select * into v_exercise from public.rehab_exercises where id = p_exercise_id;
  if v_exercise.id is null then
    raise exception 'This exercise isn''t available';
  end if;
  select * into v from public.rehab_injury_to_change(v_exercise.injury_id);
  if v.side <> 'family' then
    raise exception 'Only the athlete or their parent can tick off an exercise';
  end if;
  if p_day is null or p_day not in (v_today, v_today - 1) then
    raise exception 'You can only tick off today and yesterday';
  end if;
  if not coalesce(p_done, false) then
    delete from public.rehab_ticks where exercise_id = p_exercise_id and day = p_day;
    return;
  end if;
  if not exists (select 1 from public.rehab_days(v_exercise, p_day, p_day)) then
    raise exception 'This exercise isn''t for that day';
  end if;
  insert into public.rehab_ticks (exercise_id, day, ticked_by, ticked_by_name)
  values (p_exercise_id, p_day, auth.uid(), public.my_display_name())
  on conflict do nothing;
end;
$$;
revoke execute on function public.tick_rehab_exercise(uuid, date, boolean) from public, anon;
grant execute on function public.tick_rehab_exercise(uuid, date, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- To-dos and their notifications
-- ---------------------------------------------------------------------------

do $$
begin
  if to_regprocedure('public.member_todos_before_rehab(uuid, timestamptz)') is null then
    alter function public.member_todos(uuid, timestamptz) rename to member_todos_before_rehab;
  end if;
end;
$$;
revoke execute on function public.member_todos_before_rehab(uuid, timestamptz) from public, anon, authenticated;

-- As before, with rehab. Matt (2 January 2027): one a day, worded so that a
-- locked phone never shows it's rehab or an injury. A physio's own, about an
-- athlete's plan, says no more than the physio's other to-dos.
create or replace function public.member_todos(p_profile_id uuid, p_now timestamptz default now())
returns table (todo_key text, title text, detail text, href text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_old_claims text;
  v_old_sub text;
  r record;
begin
  return query select * from public.member_todos_before_rehab(p_profile_id, p_now);

  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_profile_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_profile_id::text, true);

  if public.is_approved() then
    for r in
      select p ->> 'athlete_id' as athlete_id, p ->> 'athlete_name' as athlete_name, p ->> 'today_on' as today_on
      from jsonb_array_elements(public.my_rehab()) p
      where (p ->> 'acts')::boolean
        and exists (select 1 from jsonb_array_elements(p -> 'today') e where not (e ->> 'done')::boolean)
    loop
      todo_key := 'rehab:' || r.athlete_id || ':' || r.today_on;
      if r.athlete_id = p_profile_id::text then
        title := 'You have something to tick off today';
      else
        title := 'You have something to tick off today for ' || coalesce(r.athlete_name, 'your child');
      end if;
      detail := 'Open FirstPass HQ to see what it is';
      href := '/rehab/' || r.athlete_id;
      return next;
    end loop;
    for r in select * from public.my_rehab_reviews() loop
      todo_key := 'rehab-review:' || r.injury_id || ':' || r.source || ':' || r.review_on;
      if r.source = 'club' then
        title := 'Review ' || coalesce(r.athlete_name, 'an athlete') || '’s plan';
        detail := 'Keep it, change it or end it';
      else
        title := 'You have something to check is up to date';
        detail := 'Open FirstPass HQ to see what it is';
      end if;
      href := '/injuries/rehab?id=' || r.injury_id;
      return next;
    end loop;
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
end;
$$;
revoke execute on function public.member_todos(uuid, timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Keeping records
-- ---------------------------------------------------------------------------

-- The ticks go with the account; the exercises stay with the injury record
-- (INJ-10). Nothing about a member on legal hold goes.
create or replace function public.remove_rehab_ticks_of_leaving_athlete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.on_legal_hold(old.id) then
    delete from public.rehab_ticks t
    using public.rehab_exercises e, public.injuries i
    where t.exercise_id = e.id and i.id = e.injury_id and i.athlete_id = old.id;
  end if;
  return old;
end;
$$;
revoke execute on function public.remove_rehab_ticks_of_leaving_athlete() from public, anon, authenticated;

drop trigger if exists profiles_remove_rehab_ticks on public.profiles;
create trigger profiles_remove_rehab_ticks
  before delete on public.profiles
  for each row execute function public.remove_rehab_ticks_of_leaving_athlete();

do $$
begin
  if to_regprocedure('public.purge_expired_records_before_rehab()') is null then
    alter function public.purge_expired_records() rename to purge_expired_records_before_rehab;
  end if;
end;
$$;
revoke execute on function public.purge_expired_records_before_rehab() from public, anon, authenticated;

-- As before, and the ticks of injuries whose files have reached the club's
-- keep period (1 year after clearing by default). The exercises stay until
-- the injury goes.
create or replace function public.purge_expired_records()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
  v_ticks int;
begin
  v_result := public.purge_expired_records_before_rehab();
  if not coalesce((v_result ->> 'enabled')::boolean, false) then
    return v_result;
  end if;
  delete from public.rehab_ticks t
  using public.rehab_exercises e, public.injuries i
  where t.exercise_id = e.id and i.id = e.injury_id and public.injury_documents_expired(i);
  get diagnostics v_ticks = row_count;
  return v_result || jsonb_build_object('rehab_ticks', v_ticks);
end;
$$;
revoke execute on function public.purge_expired_records() from public, anon, authenticated;
grant execute on function public.purge_expired_records() to service_role;

commit;
