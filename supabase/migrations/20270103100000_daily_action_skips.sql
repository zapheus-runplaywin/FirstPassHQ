-- A member can say they won't do one of their daily actions today (Matt,
-- 2 January 2027: "Allow a habit to be marked as won't do or not completed so
-- it disappears from the todo list if the member has no intention or is
-- unable to complete it").
--
-- It leaves today's list and the daily reminder, and comes back on its next
-- day. For the streak it is a rest day: it adds nothing and is never a missed
-- day (docs/specs/to-dos-and-session-plans.md, TODO-9 and TODO-11). Like the
-- rest of a daily action, only the member sees it.
--
-- Additive: one new table reached only through functions, and new versions of
-- three functions. No stored row changes. Apps from before this show such an
-- action as a rest day, because due_today is false for it.

begin;

create table if not exists public.daily_action_skips (
  action_id uuid not null references public.daily_actions (id) on delete cascade,
  -- The club's day the member said they won't do it.
  day date not null,
  primary key (action_id, day)
);

-- Reached only through the functions below, like the ticks.
alter table public.daily_action_skips enable row level security;
revoke all on table public.daily_action_skips from public, anon, authenticated;
grant all on table public.daily_action_skips to service_role;

drop policy if exists "no AI assistant sign-ins" on public.daily_action_skips;
create policy "no AI assistant sign-ins" on public.daily_action_skips
  as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));

-- As in 20270102100000, with a day the member said they won't do left out, so
-- it counts as a rest day.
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
    left join public.daily_action_skips s on s.action_id = p_action.id and s.day = g.day::date
    where t.day is not null
      or (extract(isodow from g.day)::smallint = any (p_action.days) and s.day is null)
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

-- The return type gains a column, so it's dropped and made again.
drop function if exists public.my_daily_actions();
create or replace function public.my_daily_actions()
returns table (
  id uuid,
  title text,
  days smallint[],
  due_today boolean,
  done_today boolean,
  paused boolean,
  streak integer,
  best integer,
  -- One of its days, but the member said they won't do it; due_today is false.
  skipped_today boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.title, a.days,
    d.its_day and not k.skipped,
    exists (select 1 from public.daily_action_ticks t where t.action_id = a.id and t.day = c.today),
    a.paused_on is not null,
    s.streak + l.ticked,
    greatest(s.best, s.streak + l.ticked),
    d.its_day and k.skipped
  from (select public.club_today() as today) c
  join public.daily_actions a on a.profile_id = auth.uid()
  cross join lateral (
    select a.paused_on is null and extract(isodow from c.today)::smallint = any (a.days) as its_day
  ) d
  cross join lateral (
    select exists (
      select 1 from public.daily_action_skips x where x.action_id = a.id and x.day = c.today
    ) as skipped
  ) k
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

-- As in 20270102100000; ticking one off also takes back "won't do".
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
  delete from public.daily_action_skips where action_id = v_action.id and day = v_today;
  insert into public.daily_action_ticks (action_id, day) values (v_action.id, v_today)
  on conflict do nothing;
end;
$$;

revoke execute on function public.tick_daily_action(uuid, boolean) from public, anon;
grant execute on function public.tick_daily_action(uuid, boolean) to authenticated;

-- Says the member won't do an action today, or takes that back. Only ever
-- today, like a tick: a past day can't be changed afterwards.
create or replace function public.skip_daily_action(p_id uuid, p_skipped boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_action public.daily_actions := public.own_daily_action(p_id);
  v_today date := public.club_today();
begin
  if not coalesce(p_skipped, false) then
    delete from public.daily_action_skips where action_id = v_action.id and day = v_today;
    return;
  end if;
  if v_action.paused_on is not null then
    raise exception 'This daily action is paused';
  end if;
  if not extract(isodow from v_today)::smallint = any (v_action.days) then
    raise exception 'Today is a rest day for this one';
  end if;
  if exists (select 1 from public.daily_action_ticks where action_id = v_action.id and day = v_today) then
    raise exception 'You''ve already ticked this one off today';
  end if;
  insert into public.daily_action_skips (action_id, day) values (v_action.id, v_today)
  on conflict do nothing;
end;
$$;

revoke execute on function public.skip_daily_action(uuid, boolean) from public, anon;
grant execute on function public.skip_daily_action(uuid, boolean) to authenticated;

commit;
