-- Daily streaks on a member's own tasks (Matt, 2 January 2027: "Add a feature
-- for streaks (daily actions) which works with the todos"; "Leave it as
-- streaks in todo").
--
-- A daily action is one of a member's own tasks that comes back on the days of
-- the week they choose. Ticking it off on those days builds a streak. Like
-- personal tasks it is private: only the member who added it reads or changes
-- it. No parent, coach, committee member or admin has a way to, nothing is
-- ranked or shared, and nothing about it is sent as a notification.
--
-- The streak is worked out from the ticks each time, by the club's day:
--   - a day that isn't one of the action's days is a rest day and never counts
--     against it, and today isn't missed until it is over;
--   - one missed day in any 7 is forgiven. A second within 7 days, or the
--     action's next day missed as well, starts the count again at 0;
--   - a pause holds the streak: no day while paused is missed.
--
-- Changing an action's days, or carrying on after a pause, must not change
-- what earlier days were worth. So the streak up to then is carried in
-- carried_*, and days are counted afresh from counted_from.
--
-- Off until an admin turns on Daily streaks (features.dailyStreaks). Turning
-- it off hides daily actions and deletes nothing.
--
-- Additive: two new tables reached only through functions. No stored row
-- changes, and an app from before this sees nothing new.

begin;

create table if not exists public.daily_actions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 200),
  -- The days of the week it is done on: 1 is Monday, 7 is Sunday.
  days smallint[] not null
    check (cardinality(days) between 1 and 7 and days <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  -- The first day counted from the ticks; earlier days are in carried_*.
  counted_from date not null default public.club_today(),
  carried_streak integer not null default 0 check (carried_streak >= 0),
  carried_best integer not null default 0 check (carried_best >= 0),
  -- The last missed day that was forgiven before counted_from.
  carried_miss date,
  -- The day it was paused; null while it isn't.
  paused_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists daily_actions_profile_idx on public.daily_actions (profile_id);

drop trigger if exists daily_actions_touch_updated_at on public.daily_actions;
create trigger daily_actions_touch_updated_at
  before update on public.daily_actions
  for each row execute function public.touch_updated_at();

create table if not exists public.daily_action_ticks (
  action_id uuid not null references public.daily_actions (id) on delete cascade,
  -- The club's day it was ticked off.
  day date not null,
  primary key (action_id, day)
);

-- Reached only through the functions below. There is no read rule on purpose:
-- nobody but the member is ever given a daily action, admins included.
alter table public.daily_actions enable row level security;
alter table public.daily_action_ticks enable row level security;
revoke all on table public.daily_actions, public.daily_action_ticks from public, anon, authenticated;
grant all on table public.daily_actions, public.daily_action_ticks to service_role;

-- An AI assistant's sign-in is refused here as on every table.
drop policy if exists "no AI assistant sign-ins" on public.daily_actions;
create policy "no AI assistant sign-ins" on public.daily_actions
  as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.daily_action_ticks;
create policy "no AI assistant sign-ins" on public.daily_action_ticks
  as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));

-- The streak from every day before p_until: the count, the best it has been
-- and the last missed day forgiven. Not for the app to call.
create or replace function public.daily_action_streak(p_action public.daily_actions, p_until date)
returns table (streak integer, best integer, forgiven date)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_day record;
  v_missed_last boolean := false;
begin
  streak := p_action.carried_streak;
  best := p_action.carried_best;
  forgiven := p_action.carried_miss;
  for v_day in
    select g.day::date as day, t.day is not null as done
    from generate_series(p_action.counted_from::timestamp, (p_until - 1)::timestamp, interval '1 day') g(day)
    left join public.daily_action_ticks t on t.action_id = p_action.id and t.day = g.day::date
    where t.day is not null or extract(isodow from g.day)::smallint = any (p_action.days)
    order by g.day
  loop
    if v_day.done then
      streak := streak + 1;
      best := greatest(best, streak);
      v_missed_last := false;
    elsif streak > 0 then
      if v_missed_last or v_day.day - forgiven < 7 then
        streak := 0;
        forgiven := null;
        v_missed_last := false;
      else
        forgiven := v_day.day;
        v_missed_last := true;
      end if;
    end if;
  end loop;
  return next;
end;
$$;

revoke execute on function public.daily_action_streak(public.daily_actions, date) from public, anon, authenticated;

-- Whether the signed-in member has daily actions now: an approved member, in a
-- club with Daily streaks on for them. Not for the app to call.
create or replace function public.has_daily_streaks()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_approved() and public.feature_on_for(auth.uid(), 'dailyStreaks', false);
$$;

revoke execute on function public.has_daily_streaks() from public, anon, authenticated;

-- The signed-in member's own daily actions, oldest first.
create or replace function public.my_daily_actions()
returns table (
  id uuid,
  title text,
  days smallint[],
  due_today boolean,
  done_today boolean,
  paused boolean,
  streak integer,
  best integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.title, a.days,
    a.paused_on is null and extract(isodow from c.today)::smallint = any (a.days),
    exists (select 1 from public.daily_action_ticks t where t.action_id = a.id and t.day = c.today),
    a.paused_on is not null,
    s.streak + l.ticked,
    greatest(s.best, s.streak + l.ticked)
  from (select public.club_today() as today) c
  join public.daily_actions a on a.profile_id = auth.uid()
  -- While it's paused, the day it was paused is the last that counts.
  cross join lateral (
    select count(*)::integer as ticked from public.daily_action_ticks t
    where t.action_id = a.id and t.day = coalesce(a.paused_on, c.today) and t.day >= a.counted_from
  ) l
  cross join lateral public.daily_action_streak(a, coalesce(a.paused_on, c.today)) s
  where (select public.has_daily_streaks())
  order by a.created_at, a.id;
$$;

revoke execute on function public.my_daily_actions() from public, anon;
grant execute on function public.my_daily_actions() to authenticated;

-- The member's own action, locked for a change. Not for the app to call.
create or replace function public.own_daily_action(p_id uuid)
returns public.daily_actions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_action public.daily_actions;
begin
  if not public.has_daily_streaks() then
    raise exception 'Daily streaks aren''t turned on for you';
  end if;
  select * into v_action from public.daily_actions
  where id = p_id and profile_id = auth.uid() for update;
  if not found then
    raise exception 'This daily action has been deleted';
  end if;
  return v_action;
end;
$$;

revoke execute on function public.own_daily_action(uuid) from public, anon, authenticated;

-- Adds a daily action (p_id null), or changes its name or days. New days count
-- from today (or from the day it was paused); the streak so far is kept.
create or replace function public.save_daily_action(p_id uuid, p_title text, p_days integer[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text := btrim(coalesce(p_title, ''));
  v_days smallint[] := array(select distinct d::smallint from unnest(p_days) d where d between 1 and 7 order by 1);
  v_action public.daily_actions;
  v_from date;
  v_so_far record;
begin
  if not public.has_daily_streaks() then
    raise exception 'Daily streaks aren''t turned on for you';
  end if;
  if length(v_title) not between 1 and 200 then
    raise exception 'Say what the task is, in up to 200 characters';
  end if;
  if cardinality(v_days) = 0 then
    raise exception 'Pick at least one day';
  end if;

  if p_id is null then
    -- One at a time for each member, so two saves at once can't pass the limit.
    perform 1 from public.profiles where id = auth.uid() for update;
    if (select count(*) from public.daily_actions where profile_id = auth.uid()) >= 20 then
      raise exception 'You have 20 daily actions already. Delete one first.';
    end if;
    insert into public.daily_actions (profile_id, title, days)
    values (auth.uid(), v_title, v_days)
    returning * into v_action;
    return v_action.id;
  end if;

  v_action := public.own_daily_action(p_id);
  if v_action.days <> v_days then
    v_from := greatest(coalesce(v_action.paused_on, public.club_today()), v_action.counted_from);
    select * into v_so_far from public.daily_action_streak(v_action, v_from);
    update public.daily_actions
    set days = v_days, counted_from = v_from, carried_streak = v_so_far.streak,
      carried_best = v_so_far.best, carried_miss = v_so_far.forgiven
    where id = v_action.id;
  end if;
  update public.daily_actions set title = v_title where id = v_action.id;
  return v_action.id;
end;
$$;

revoke execute on function public.save_daily_action(uuid, text, integer[]) from public, anon;
grant execute on function public.save_daily_action(uuid, text, integer[]) to authenticated;

-- Ticks an action off for today, or takes today's tick back. Only ever today:
-- a past day can't be filled in.
create or replace function public.tick_daily_action(p_id uuid, p_done boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_action public.daily_actions := public.own_daily_action(p_id);
  v_today date := public.club_today();
begin
  if v_action.paused_on is not null then
    raise exception 'This daily action is paused';
  end if;
  if not coalesce(p_done, false) then
    delete from public.daily_action_ticks where action_id = v_action.id and day = v_today;
    return;
  end if;
  if not extract(isodow from v_today)::smallint = any (v_action.days) then
    raise exception 'Today is a rest day for this one';
  end if;
  insert into public.daily_action_ticks (action_id, day) values (v_action.id, v_today)
  on conflict do nothing;
end;
$$;

revoke execute on function public.tick_daily_action(uuid, boolean) from public, anon;
grant execute on function public.tick_daily_action(uuid, boolean) to authenticated;

-- Pauses an action, holding its streak, or carries on with it.
create or replace function public.pause_daily_action(p_id uuid, p_paused boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_action public.daily_actions := public.own_daily_action(p_id);
  v_today date := public.club_today();
  v_so_far record;
begin
  if coalesce(p_paused, false) then
    update public.daily_actions set paused_on = v_today where id = v_action.id and paused_on is null;
    return;
  end if;
  if v_action.paused_on is null then return; end if;
  if v_today > v_action.paused_on then
    -- The day it was paused counts if it was ticked and is never a miss.
    select * into v_so_far from public.daily_action_streak(v_action, v_action.paused_on);
    if exists (
      select 1 from public.daily_action_ticks
      where action_id = v_action.id and day = v_action.paused_on and day >= v_action.counted_from
    ) then
      v_so_far.streak := v_so_far.streak + 1;
      v_so_far.best := greatest(v_so_far.best, v_so_far.streak);
    end if;
    update public.daily_actions
    set counted_from = v_today, carried_streak = v_so_far.streak,
      carried_best = v_so_far.best, carried_miss = v_so_far.forgiven
    where id = v_action.id;
  end if;
  update public.daily_actions set paused_on = null where id = v_action.id;
end;
$$;

revoke execute on function public.pause_daily_action(uuid, boolean) from public, anon;
grant execute on function public.pause_daily_action(uuid, boolean) to authenticated;

-- Deletes an action with its ticks and its streak.
create or replace function public.delete_daily_action(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_action public.daily_actions := public.own_daily_action(p_id);
begin
  delete from public.daily_actions where id = v_action.id;
end;
$$;

revoke execute on function public.delete_daily_action(uuid) from public, anon;
grant execute on function public.delete_daily_action(uuid) to authenticated;

commit;
