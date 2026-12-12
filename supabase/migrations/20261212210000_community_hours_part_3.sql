-- Community hours, part 3: a waiting list for full opportunities, what the
-- calendar needs, and the season's report (Matt, 12 December 2026, "Go for
-- part 3"; design https://claude.ai/artifact/GKLozeZeoef3Y3TZxoURNn, build
-- order), and a reminder an admin sends to athletes short of their target
-- (Matt, 12 December 2026). docs/specs/community-hours.md holds the rules
-- (CH-17 to CH-20).
--
-- The waiting list:
--   - signing up to a full opportunity puts the athlete on its waiting list,
--     in the order they joined, instead of refusing them;
--   - a child joins it only once a verified parent has said yes (the parent's
--     yes covers the place when it comes), or when the parent signs them up;
--   - when a place opens before it starts (someone withdraws or leaves the
--     club, or the committee adds places), the first person waiting gets it
--     at once, and is told by one to-do that goes when they open the list;
--   - a child waiting on an opportunity that no longer takes under 18s is
--     passed over, and keeps their turn;
--   - nobody is moved up once it has started or been cancelled.
-- Who reads the waiting list is who reads the sign-ups (CH-14); everyone else
-- sees a count, and their own or their child's turn.
--
-- The calendar: community_opportunities() says whether the member is the club
-- adult named on each one, so the app can show theirs on their calendar.
--
-- The report: one row per opportunity this season with counts only, for the
-- committee (with a current check) and admins.
--
-- The reminder: an admin sends it when they choose, to show for 1 to 90 days.
-- While it shows, each athlete with hours left to log (their goal less what
-- is approved and what waits for the committee) has one to-do, and so do a
-- child's verified parents. It goes when the hours are logged, after its last
-- day, or when an admin stops it or sends a newer one. Admins only.
--
-- Additive only: three new nullable columns, one new table closed to the app,
-- three triggers, new and replaced functions, and member_todos gains two
-- to-dos (its old body is kept under a new name, as before). No rows are
-- changed or removed.

begin;

alter table public.community_opportunity_signups
  add column if not exists waiting_since timestamptz,
  add column if not exists promoted_at timestamptz;

-- The season an opportunity counts in: the club's season when it was posted.
alter table public.community_opportunities
  add column if not exists season integer;

create or replace function public.community_opportunity_set_season()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.season is null then
    new.season := public.conduct_season();
  end if;
  return new;
end;
$$;
revoke execute on function public.community_opportunity_set_season() from public, anon, authenticated;

drop trigger if exists community_opportunity_season on public.community_opportunities;
create trigger community_opportunity_season
  before insert on public.community_opportunities
  for each row execute function public.community_opportunity_set_season();

-- ---------------------------------------------------------------------------
-- The waiting list
-- ---------------------------------------------------------------------------

-- How many are on the waiting list.
create or replace function public.community_opportunity_waiting_count(p_opportunity_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.community_opportunity_signups s
  where s.opportunity_id = p_opportunity_id and s.status = 'waiting';
$$;
revoke execute on function public.community_opportunity_waiting_count(uuid) from public, anon, authenticated;

-- A sign-up's turn on the waiting list, from 1, or null when it isn't on it.
create or replace function public.community_signup_turn(p_signup_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select (
    select count(*)::integer from public.community_opportunity_signups w
    where w.opportunity_id = s.opportunity_id and w.status = 'waiting'
      and (w.waiting_since, w.id) <= (s.waiting_since, s.id)
  )
  from public.community_opportunity_signups s
  where s.id = p_signup_id and s.status = 'waiting';
$$;
revoke execute on function public.community_signup_turn(uuid) from public, anon, authenticated;

-- Gives open places to the people waiting, first come first served. Nothing
-- happens once the opportunity has started or been cancelled. A child is
-- passed over while the opportunity doesn't take under 18s, and keeps their
-- turn. Internal: the triggers and functions below call it.
create or replace function public.community_opportunity_fill(p_opportunity_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_o public.community_opportunities;
  v_next uuid;
begin
  select * into v_o from public.community_opportunities o where o.id = p_opportunity_id for update;
  if not found or v_o.cancelled_at is not null or v_o.starts_at <= now() then
    return;
  end if;
  loop
    exit when v_o.places is not null and public.community_opportunity_taken(v_o.id) >= v_o.places;
    select s.id into v_next
    from public.community_opportunity_signups s
    where s.opportunity_id = v_o.id and s.status = 'waiting'
      and (not public.community_hours_child(s.profile_id)
           or public.community_opportunity_takes_minors(v_o.outside, v_o.supervisor_id))
    order by s.waiting_since, s.id
    limit 1;
    exit when v_next is null;
    update public.community_opportunity_signups s
    set status = 'confirmed', promoted_at = now(), waiting_since = null, updated_at = now()
    where s.id = v_next;
  end loop;
end;
$$;
revoke execute on function public.community_opportunity_fill(uuid) from public, anon, authenticated;

-- A place given up, or a sign-up removed with its member's account, goes to
-- the next person waiting.
create or replace function public.community_signup_freed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.status = 'confirmed' then
      perform public.community_opportunity_fill(old.opportunity_id);
    end if;
    return old;
  end if;
  if old.status = 'confirmed' and new.status <> 'confirmed' then
    perform public.community_opportunity_fill(new.opportunity_id);
  end if;
  return new;
end;
$$;
revoke execute on function public.community_signup_freed() from public, anon, authenticated;

drop trigger if exists community_signup_freed on public.community_opportunity_signups;
create trigger community_signup_freed
  after update of status or delete on public.community_opportunity_signups
  for each row execute function public.community_signup_freed();

-- More places, or a club adult named so under 18s can come: the people
-- waiting move up.
create or replace function public.community_opportunity_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.places is distinct from old.places
     or new.supervisor_id is distinct from old.supervisor_id
     or new.outside is distinct from old.outside then
    perform public.community_opportunity_fill(new.id);
  end if;
  return new;
end;
$$;
revoke execute on function public.community_opportunity_changed() from public, anon, authenticated;

drop trigger if exists community_opportunity_changed on public.community_opportunities;
create trigger community_opportunity_changed
  after update on public.community_opportunities
  for each row execute function public.community_opportunity_changed();

-- An athlete signs up, or a verified parent signs their child up. A child who
-- signs up themselves waits for a parent's yes and holds no place until then.
-- When it's full, the athlete joins the waiting list instead.
create or replace function public.sign_up_for_community_opportunity(p_opportunity_id uuid, p_profile_id uuid)
returns public.community_signup_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_o public.community_opportunities;
  v_child boolean;
  v_status public.community_signup_status;
  v_existing public.community_opportunity_signups;
begin
  if not public.can_log_community_hours_for(p_profile_id) then
    raise exception 'You can’t sign this person up.';
  end if;
  select * into v_o from public.community_opportunities o where o.id = p_opportunity_id for update;
  if not found or v_o.cancelled_at is not null then
    raise exception 'This opportunity isn’t open any more.';
  end if;
  if v_o.starts_at <= now() then
    raise exception 'It has started, so sign-ups are closed.';
  end if;

  v_child := public.community_hours_child(p_profile_id);
  if v_child and not public.community_opportunity_takes_minors(v_o.outside, v_o.supervisor_id) then
    raise exception 'This one is for athletes 18 and over.';
  end if;
  -- A parent signing their child up has said yes. A child waits for one.
  v_status := case when v_child and p_profile_id = auth.uid() then 'awaiting_parent' else 'confirmed' end;

  select * into v_existing from public.community_opportunity_signups s
  where s.opportunity_id = p_opportunity_id and s.profile_id = p_profile_id;
  if found and v_existing.status = 'confirmed' then
    raise exception 'They already have a place.';
  end if;
  if found and v_existing.status = 'waiting' then
    raise exception 'They’re already on the waiting list.';
  end if;
  if found and v_existing.status = 'awaiting_parent' and v_status = 'awaiting_parent' then
    raise exception 'You’ve already asked. A parent or guardian needs to say yes.';
  end if;
  -- Full: wait in line. Anyone already waiting goes first, even if a place
  -- has just opened for someone the opportunity couldn't take.
  if v_status = 'confirmed' and v_o.places is not null
     and public.community_opportunity_taken(p_opportunity_id) >= v_o.places then
    v_status := 'waiting';
  end if;

  insert into public.community_opportunity_signups
    (opportunity_id, profile_id, status, signed_by, parent_id, parent_at, waiting_since)
  values
    (p_opportunity_id, p_profile_id, v_status, auth.uid(),
     case when v_child and v_status <> 'awaiting_parent' then auth.uid() end,
     case when v_child and v_status <> 'awaiting_parent' then now() end,
     case when v_status = 'waiting' then now() end)
  on conflict (opportunity_id, profile_id) do update set
    status = excluded.status,
    signed_by = excluded.signed_by,
    parent_id = excluded.parent_id,
    parent_at = excluded.parent_at,
    waiting_since = excluded.waiting_since,
    promoted_at = null,
    attended = null, decided_by = null, decided_at = null,
    updated_at = now();
  return v_status;
end;
$$;
revoke execute on function public.sign_up_for_community_opportunity(uuid, uuid) from public, anon;
grant execute on function public.sign_up_for_community_opportunity(uuid, uuid) to authenticated;

-- A verified parent says yes or no to their child's sign-up. A yes when it's
-- full puts the child on the waiting list.
create or replace function public.answer_community_signup(p_signup_id uuid, p_yes boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.community_opportunity_signups;
  v_o public.community_opportunities;
  v_full boolean := false;
begin
  select * into v_s from public.community_opportunity_signups s where s.id = p_signup_id;
  if not found or not (public.community_hours_on() and public.community_hours_parent_of(v_s.profile_id)) then
    raise exception 'Only a verified parent or guardian answers this.';
  end if;
  if v_s.status <> 'awaiting_parent' then
    raise exception 'This has been answered already.';
  end if;
  select * into v_o from public.community_opportunities o where o.id = v_s.opportunity_id for update;
  if p_yes then
    if v_o.cancelled_at is not null or v_o.starts_at <= now() then
      raise exception 'This opportunity isn’t open any more.';
    end if;
    if not public.community_opportunity_takes_minors(v_o.outside, v_o.supervisor_id) then
      raise exception 'This one is for athletes 18 and over now.';
    end if;
    v_full := v_o.places is not null and public.community_opportunity_taken(v_o.id) >= v_o.places;
  end if;
  update public.community_opportunity_signups s
  set status = case when not p_yes then 'declined' when v_full then 'waiting' else 'confirmed' end::public.community_signup_status,
      waiting_since = case when p_yes and v_full then now() end,
      parent_id = auth.uid(), parent_at = now(), updated_at = now()
  where s.id = p_signup_id;
end;
$$;
revoke execute on function public.answer_community_signup(uuid, boolean) from public, anon;
grant execute on function public.answer_community_signup(uuid, boolean) to authenticated;

-- Withdraw before it starts, or leave the waiting list: the athlete, or a
-- verified parent for a child. A place given up goes to the next person
-- waiting (the trigger above).
create or replace function public.withdraw_from_community_opportunity(p_signup_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.community_opportunity_signups;
begin
  select * into v_s from public.community_opportunity_signups s where s.id = p_signup_id;
  if not found or not public.can_log_community_hours_for(v_s.profile_id) then
    raise exception 'You can’t withdraw this sign-up.';
  end if;
  if v_s.status not in ('awaiting_parent', 'confirmed', 'waiting') then
    raise exception 'This sign-up was withdrawn already.';
  end if;
  if exists (select 1 from public.community_opportunities o where o.id = v_s.opportunity_id and o.starts_at <= now()) then
    raise exception 'It has started. Tell the committee if you can’t make it.';
  end if;
  update public.community_opportunity_signups s
  set status = 'withdrawn', waiting_since = null, promoted_at = null, updated_at = now()
  where s.id = p_signup_id;
end;
$$;
revoke execute on function public.withdraw_from_community_opportunity(uuid) from public, anon;
grant execute on function public.withdraw_from_community_opportunity(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Reading
-- ---------------------------------------------------------------------------

-- As before, and: how many are waiting, each of the member's people's turn
-- on the waiting list, and whether the member is the club adult named on it.
create or replace function public.community_opportunities()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.community_hours_on() then null else jsonb_build_object(
    'can_post', public.is_committee(),
    'opportunities', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', o.id,
        'title', o.title,
        'details', o.details,
        'place', o.place,
        'starts_at', o.starts_at,
        'ends_at', o.ends_at,
        'day', (o.starts_at at time zone public.club_timezone())::date,
        'start_time', to_char(o.starts_at at time zone public.club_timezone(), 'HH24:MI'),
        'end_time', to_char(o.ends_at at time zone public.club_timezone(), 'HH24:MI'),
        'hours', o.hours,
        'places', o.places,
        'taken', public.community_opportunity_taken(o.id),
        'waiting', public.community_opportunity_waiting_count(o.id),
        'outside', o.outside,
        'organiser', o.organiser,
        'supervisor_name', public.member_display_name(o.supervisor_id),
        'supervising', o.supervisor_id is not null and o.supervisor_id = auth.uid(),
        'takes_minors', public.community_opportunity_takes_minors(o.outside, o.supervisor_id),
        'cancelled', o.cancelled_at is not null,
        'started', o.starts_at <= now(),
        'ended', o.ends_at <= now(),
        'sees_names', public.sees_community_signups(o.id),
        'to_confirm', case when public.is_committee() and o.cancelled_at is null and o.ends_at <= now() then (
          select count(*)::integer from public.community_opportunity_signups s
          where s.opportunity_id = o.id and s.status = 'confirmed' and s.attended is null
            and public.can_decide_community_hours(s.profile_id, null)
        ) else 0 end,
        'people', coalesce((
          select jsonb_agg(jsonb_build_object(
            'profile_id', p.id,
            'full_name', public.member_display_name(p.id),
            'relation', case when p.id = auth.uid() then 'self' else 'guardian' end,
            'is_child', public.community_hours_child(p.id),
            'signup_id', s.id,
            'status', s.status,
            'attended', s.attended,
            'turn', public.community_signup_turn(s.id)
          ) order by (p.id = auth.uid()) desc, public.member_display_name(p.id))
          from public.profiles p
          left join public.community_opportunity_signups s on s.opportunity_id = o.id and s.profile_id = p.id
          where public.can_log_community_hours_for(p.id)
        ), '[]'::jsonb)
      ) order by o.starts_at, o.id)
      from public.community_opportunities o
      where o.ends_at > now() - interval '30 days'
    ), '[]'::jsonb)
  ) end;
$$;
revoke execute on function public.community_opportunities() from public, anon;
grant execute on function public.community_opportunities() to authenticated;

-- Who signed up, for the committee, admins and the named club adult: now with
-- the waiting list after the places, in the order they joined.
create or replace function public.community_opportunity_signups_of(p_opportunity_id uuid)
returns table (
  id uuid,
  profile_id uuid,
  full_name text,
  is_child boolean,
  status public.community_signup_status,
  signed_by_name text,
  attended boolean,
  can_decide boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    s.id,
    s.profile_id,
    public.member_display_name(s.profile_id),
    public.community_hours_child(s.profile_id),
    s.status,
    case when s.signed_by is distinct from s.profile_id then public.member_display_name(s.signed_by) end,
    s.attended,
    s.status = 'confirmed' and s.attended is null and o.cancelled_at is null and o.starts_at <= now()
      and public.can_decide_community_hours(s.profile_id, null)
  from public.community_opportunity_signups s
  join public.community_opportunities o on o.id = s.opportunity_id
  where s.opportunity_id = p_opportunity_id
    and s.status in ('awaiting_parent', 'confirmed', 'waiting')
    and public.sees_community_signups(p_opportunity_id)
  order by (s.status = 'waiting'), s.waiting_since, public.member_display_name(s.profile_id), s.id;
$$;
revoke execute on function public.community_opportunity_signups_of(uuid) from public, anon;
grant execute on function public.community_opportunity_signups_of(uuid) to authenticated;

-- What waits for the signed-in member: as before, and the places that opened
-- for them or their child from the waiting list since they last opened the
-- list.
create or replace function public.community_opportunity_waiting()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'asks', coalesce((
      select jsonb_agg(jsonb_build_object(
        'signup_id', s.id, 'opportunity_id', s.opportunity_id,
        'full_name', public.member_display_name(s.profile_id)) order by s.created_at, s.id)
      from public.community_opportunity_signups s
      join public.community_opportunities o on o.id = s.opportunity_id
      where s.status = 'awaiting_parent' and o.cancelled_at is null and o.starts_at > now()
        and public.community_hours_parent_of(s.profile_id)
    ), '[]'::jsonb),
    'came', coalesce((
      select jsonb_agg(o.id order by o.ends_at, o.id)
      from public.community_opportunities o
      where o.cancelled_at is null and o.ends_at <= now() and public.is_committee()
        and exists (
          select 1 from public.community_opportunity_signups s
          where s.opportunity_id = o.id and s.status = 'confirmed' and s.attended is null
            and public.can_decide_community_hours(s.profile_id, null)
        )
    ), '[]'::jsonb),
    'places', coalesce((
      select jsonb_agg(jsonb_build_object(
        'signup_id', s.id, 'opportunity_id', s.opportunity_id,
        'full_name', case when s.profile_id = auth.uid() then null
          else public.member_display_name(s.profile_id) end) order by s.promoted_at, s.id)
      from public.community_opportunity_signups s
      join public.community_opportunities o on o.id = s.opportunity_id
      where s.status = 'confirmed' and s.promoted_at is not null
        and o.cancelled_at is null and o.starts_at > now()
        and public.can_log_community_hours_for(s.profile_id)
        and s.promoted_at > coalesce(
          (select l.looked_at from public.community_opportunity_looks l where l.profile_id = auth.uid()),
          '-infinity'::timestamptz)
    ), '[]'::jsonb),
    'new_count', n.new_count,
    'newest_id', n.newest_id
  )
  from (
    select count(*)::integer as new_count, (array_agg(o.id order by o.created_at desc, o.id))[1] as newest_id
    from public.community_opportunities o
    where o.cancelled_at is null and o.starts_at > now()
      and o.created_by is distinct from auth.uid()
      and o.created_at > coalesce(
        (select l.looked_at from public.community_opportunity_looks l where l.profile_id = auth.uid()),
        '-infinity'::timestamptz)
      and exists (select 1 from public.profiles p where public.can_log_community_hours_for(p.id))
  ) n;
$$;
revoke execute on function public.community_opportunity_waiting() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- The season's report
-- ---------------------------------------------------------------------------

-- This season's opportunities in numbers, for the committee (with a current
-- check) and admins, who already read every athlete's hours and sign-ups.
-- Counts only: the athletes' hours come from community_hours_progress.
create or replace function public.community_opportunities_report()
returns table (
  id uuid,
  title text,
  place text,
  day date,
  hours numeric,
  places integer,
  outside boolean,
  cancelled boolean,
  ended boolean,
  signed_up integer,
  waiting integer,
  came integer,
  absent integer,
  unconfirmed integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    o.id, o.title, o.place,
    (o.starts_at at time zone public.club_timezone())::date,
    o.hours, o.places, o.outside, o.cancelled_at is not null, o.ends_at <= now(),
    count(*) filter (where s.status = 'confirmed')::integer,
    count(*) filter (where s.status = 'waiting')::integer,
    count(*) filter (where s.status = 'confirmed' and s.attended)::integer,
    count(*) filter (where s.status = 'confirmed' and s.attended = false)::integer,
    count(*) filter (where s.status = 'confirmed' and s.attended is null)::integer
  from public.community_opportunities o
  left join public.community_opportunity_signups s on s.opportunity_id = o.id
  where public.community_hours_on() and public.is_committee()
    and coalesce(
      o.season,
      (select max(e.season) from public.community_opportunity_signups x
       join public.community_hour_entries e on e.id = x.entry_id
       where x.opportunity_id = o.id),
      public.conduct_season()
    ) = public.conduct_season()
  group by o.id
  order by o.starts_at, o.id;
$$;
revoke execute on function public.community_opportunities_report() from public, anon;
grant execute on function public.community_opportunities_report() to authenticated;

-- ---------------------------------------------------------------------------
-- To-dos
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- A reminder an admin sends to athletes short of their target (CH-20)
-- ---------------------------------------------------------------------------

-- One row each time an admin sends a reminder: who sent it, the season it is
-- for, and the last day it shows. A newer reminder, or the admin stopping it,
-- ends the one before. Kept as the record of when athletes were reminded.
create table if not exists public.community_hour_reminders (
  id uuid primary key default gen_random_uuid(),
  season integer not null,
  sent_by uuid references public.profiles (id) on delete set null,
  sent_at timestamptz not null default now(),
  ends_on date not null,
  stopped_at timestamptz
);
create index if not exists community_hour_reminders_season_idx
  on public.community_hour_reminders (season, sent_at desc);

alter table public.community_hour_reminders enable row level security;
drop policy if exists "no AI assistant sign-ins" on public.community_hour_reminders;
create policy "no AI assistant sign-ins" on public.community_hour_reminders as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
revoke all on public.community_hour_reminders from public, anon, authenticated;
grant all on public.community_hour_reminders to service_role;

-- The reminder showing at a moment: this season's newest that hasn't been
-- stopped and whose last day hasn't passed in the club's time.
create or replace function public.community_hours_reminder_at(p_now timestamptz default now())
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select r.id from public.community_hour_reminders r
  where r.season = public.conduct_season()
    and r.stopped_at is null
    and r.ends_on >= public.club_day(p_now)
  order by r.sent_at desc, r.id
  limit 1;
$$;
revoke execute on function public.community_hours_reminder_at(timestamptz) from public, anon, authenticated;

-- The hours an athlete still has to log this season: their goal less what is
-- approved and what waits for the committee. Nothing while no target is set.
create or replace function public.community_hours_left_to_log(p_profile_id uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.is_club_athlete(p_profile_id)
    then greatest(0, s.target_hours + s.extra_hours - s.approved_hours - s.pending_hours)
    else 0 end
  from public.community_hours_totals(p_profile_id, public.conduct_season()) s;
$$;
revoke execute on function public.community_hours_left_to_log(uuid) from public, anon, authenticated;

-- What the admin's card shows: whether a reminder is showing, until when and
-- who sent it, and how many athletes have hours left to log. Null for
-- everyone but admins.
create or replace function public.community_hours_reminder()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not (public.community_hours_on() and public.is_admin()) then null else jsonb_build_object(
    'id', r.id,
    'ends_on', r.ends_on,
    'sent_on', public.club_day(r.sent_at),
    'sent_by_name', public.member_display_name(r.sent_by),
    'athletes', (
      select count(*)::integer from public.profiles p
      where public.is_club_athlete(p.id) and public.community_hours_left_to_log(p.id) > 0
    )
  ) end
  from (select public.community_hours_reminder_at() as id) a
  left join public.community_hour_reminders r on r.id = a.id;
$$;
revoke execute on function public.community_hours_reminder() from public, anon;
grant execute on function public.community_hours_reminder() to authenticated;

-- An admin sends the reminder, to show for 1 to 90 days. It replaces one
-- still showing. Only admins: not the committee, coaches or managers.
create or replace function public.admin_send_community_hours_reminder(p_days integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.is_admin() and public.community_hours_on()) then
    raise exception 'Only an admin sends a community hours reminder.';
  end if;
  if p_days is null or p_days < 1 or p_days > 90 then
    raise exception 'Show the reminder for 1 to 90 days.';
  end if;
  if not exists (
    select 1 from public.profiles p
    where public.is_club_athlete(p.id) and public.community_hours_left_to_log(p.id) > 0
  ) then
    raise exception 'No athlete has hours left to log, so there’s nobody to remind.';
  end if;

  update public.community_hour_reminders set stopped_at = now()
  where season = public.conduct_season() and stopped_at is null;

  insert into public.community_hour_reminders (season, sent_by, ends_on)
  values (public.conduct_season(), auth.uid(), public.club_today() + p_days);
end;
$$;
revoke execute on function public.admin_send_community_hours_reminder(integer) from public, anon;
grant execute on function public.admin_send_community_hours_reminder(integer) to authenticated;

-- An admin stops the reminder early: the to-do goes for everyone.
create or replace function public.admin_stop_community_hours_reminder()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.is_admin() and public.community_hours_on()) then
    raise exception 'Only an admin stops a community hours reminder.';
  end if;
  update public.community_hour_reminders set stopped_at = now()
  where season = public.conduct_season() and stopped_at is null;
end;
$$;
revoke execute on function public.admin_stop_community_hours_reminder() from public, anon;
grant execute on function public.admin_stop_community_hours_reminder() to authenticated;

-- The tabs' summary gains "reminders": the member's own people who have the
-- reminder now, with the hours each has left to log.
do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'community_hours_home_before_reminders'
  ) then
    alter function public.community_hours_home() rename to community_hours_home_before_reminders;
  end if;
end;
$$;
revoke execute on function public.community_hours_home_before_reminders() from public, anon, authenticated;

create or replace function public.community_hours_home()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when h.home is null then null
    else h.home || jsonb_build_object('reminders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'reminder_id', a.id,
        'profile_id', p.id,
        'full_name', case when p.id = auth.uid() then null else public.member_display_name(p.id) end,
        'hours', public.community_hours_left_to_log(p.id)
      ) order by (p.id = auth.uid()) desc, public.member_display_name(p.id), p.id)
      from public.profiles p
      where a.id is not null
        and public.can_log_community_hours_for(p.id)
        and public.community_hours_left_to_log(p.id) > 0
    ), '[]'::jsonb)) end
  from (select public.community_hours_home_before_reminders() as home) h
  cross join (select public.community_hours_reminder_at() as id) a;
$$;
revoke execute on function public.community_hours_home() from public, anon;
grant execute on function public.community_hours_home() to authenticated;

-- ---------------------------------------------------------------------------
-- To-dos
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'member_todos_before_community_waiting_list'
  ) then
    alter function public.member_todos(uuid, timestamptz) rename to member_todos_before_community_waiting_list;
  end if;
end;
$$;

revoke execute on function public.member_todos_before_community_waiting_list(uuid, timestamptz) from public, anon, authenticated;

create or replace function public.member_todos(p_profile_id uuid, p_now timestamptz default now())
returns table (todo_key text, title text, detail text, href text)
language plpgsql
set search_path = ''
as $$
declare
  v_old_claims text;
  v_old_sub text;
  r record;
begin
  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);

  for r in select * from public.member_todos_before_community_waiting_list(p_profile_id, p_now) loop
    todo_key := r.todo_key; title := r.title; detail := r.detail; href := r.href;
    return next;
  end loop;

  perform set_config('request.jwt.claims', json_build_object('sub', p_profile_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_profile_id::text, true);

  if public.community_hours_on() then
    -- A place opened from the waiting list, for the athlete or their child.
    -- It goes when they open the list. The opportunity isn't named.
    for r in
      select s.id, s.profile_id, public.member_display_name(s.profile_id) as full_name
      from public.community_opportunity_signups s
      join public.community_opportunities o on o.id = s.opportunity_id
      where s.status = 'confirmed' and s.promoted_at is not null
        and o.cancelled_at is null and o.starts_at > p_now
        and public.can_log_community_hours_for(s.profile_id)
        and s.promoted_at > coalesce(
          (select l.looked_at from public.community_opportunity_looks l where l.profile_id = p_profile_id),
          '-infinity'::timestamptz)
      order by s.promoted_at, s.id
    loop
      todo_key := 'community-opportunity-place:' || r.id;
      title := case when r.profile_id = p_profile_id then 'A place opened up for you'
        else 'A place opened up for ' || coalesce(r.full_name, 'your child') end;
      detail := 'From the waiting list for a community hours opportunity';
      href := '/community-hours?tab=opportunities';
      return next;
    end loop;

    -- The reminder an admin sent, for an athlete with hours left to log and
    -- for a child's verified parents. It goes when the hours are logged, on
    -- the reminder's last day, or when an admin stops it.
    for r in
      select a.id as reminder_id, p.id as profile_id, public.member_display_name(p.id) as full_name,
        public.community_hours_left_to_log(p.id) as hours
      from (select public.community_hours_reminder_at(p_now) as id) a
      join public.profiles p on a.id is not null
        and public.can_log_community_hours_for(p.id)
        and public.community_hours_left_to_log(p.id) > 0
      order by (p.id = p_profile_id) desc, public.member_display_name(p.id), p.id
    loop
      todo_key := 'community-hours-reminder:' || r.reminder_id || ':' || r.profile_id;
      title := case when r.profile_id = p_profile_id then 'Log your community hours'
        else 'Log ' || coalesce(r.full_name, 'your child') || '’s community hours' end;
      detail := trim(trailing '.' from to_char(r.hours, 'FM9990.9'))
        || case when r.hours = 1 then ' hour' else ' hours' end || ' left to reach this season’s target';
      href := '/community-hours/person?profile=' || r.profile_id;
      return next;
    end loop;
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
end;
$$;

revoke execute on function public.member_todos(uuid, timestamptz) from public, anon, authenticated;

commit;
