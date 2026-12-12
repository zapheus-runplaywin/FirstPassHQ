-- Community hours: an admin adjusts an athlete's completed hours by hand,
-- with a reason (Matt, 12 December 2026: "Allow admin to adjust the community
-- hours completed for each athlete manually with a reason. This is where the
-- hours might be done before the season starts or an opportunity is
-- identified and approved after the fact."). docs/specs/community-hours.md
-- holds the rule (CH-21).
--
--   - Only an admin adjusts, never for themselves or their own child, and
--     only for an athlete. The committee, coaches and managers can't.
--   - An adjustment adds or takes away hours in half hours for the current
--     season, and always carries a reason of 3 to 300 characters.
--   - It counts with the athlete's approved hours at once: nobody approves it.
--     Taking hours away can't put the athlete below zero.
--   - The athlete, their verified parents (until 18), the committee and
--     admins read it with the athlete's logs: the hours, the reason, who made
--     it and when. Coaches and managers see totals only, as before.
--   - An admin can remove one. It is kept, marked as removed, and no longer
--     counts or shows.
--
-- Additive only: one new table closed to the app, new functions, and
-- community_hours_totals now adds the adjustments to approved hours. No rows
-- are changed or removed.

begin;

create table if not exists public.community_hour_adjustments (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  season integer not null,
  -- Hours added (above zero) or taken away (below zero), in half hours.
  hours numeric(5, 1) not null
    check (hours <> 0 and hours between -500 and 500 and hours * 2 = floor(hours * 2)),
  reason text not null check (length(btrim(reason)) between 3 and 300),
  adjusted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  removed_by uuid references public.profiles (id) on delete set null,
  removed_at timestamptz
);
create index if not exists community_hour_adjustments_person_idx
  on public.community_hour_adjustments (profile_id, season);

alter table public.community_hour_adjustments enable row level security;
drop policy if exists "no AI assistant sign-ins" on public.community_hour_adjustments;
create policy "no AI assistant sign-ins" on public.community_hour_adjustments as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
revoke all on public.community_hour_adjustments from public, anon, authenticated;
grant all on public.community_hour_adjustments to service_role;

-- An athlete's totals for a season. Approved hours now include what admins
-- added or took away by hand, and never go below zero.
create or replace function public.community_hours_totals(p_profile_id uuid, p_season integer)
returns table (
  target_hours numeric,
  extra_hours numeric,
  approved_hours numeric,
  pending_hours numeric,
  returned_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.target_hours,
    coalesce((
      select x.hours from public.community_hour_extras x
      where x.profile_id = p_profile_id and x.season = p_season
    ), 0),
    greatest(0, coalesce(sum(e.hours) filter (where e.status = 'approved'), 0) + coalesce((
      select sum(a.hours) from public.community_hour_adjustments a
      where a.profile_id = p_profile_id and a.season = p_season and a.removed_at is null
    ), 0)),
    coalesce(sum(e.hours) filter (where e.status = 'pending'), 0),
    (count(*) filter (where e.status = 'returned'))::integer
  from public.community_hours_target(p_season) t
  left join public.community_hour_entries e
    on e.profile_id = p_profile_id and e.season = p_season
  group by t.target_hours;
$$;
revoke execute on function public.community_hours_totals(uuid, integer) from public, anon, authenticated;

-- Who may adjust this athlete's hours: an admin, for an athlete who is not
-- themselves or their own child.
create or replace function public.can_adjust_community_hours_of(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.community_hours_on()
    and public.is_admin()
    and p_profile_id <> auth.uid()
    and not public.is_guardian_of(auth.uid(), p_profile_id)
    and public.is_club_athlete(p_profile_id);
$$;
revoke execute on function public.can_adjust_community_hours_of(uuid) from public, anon, authenticated;

-- An admin adds hours (above zero) or takes hours away (below zero) for an
-- athlete this season, with a reason.
create or replace function public.admin_adjust_community_hours(p_profile_id uuid, p_hours numeric, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := btrim(coalesce(p_reason, ''));
  v_id uuid;
begin
  if not (public.is_admin() and public.community_hours_on()) then
    raise exception 'Only an admin adjusts community hours.';
  end if;
  if p_profile_id = auth.uid() then
    raise exception 'Another admin adjusts your own hours.';
  end if;
  if public.is_guardian_of(auth.uid(), p_profile_id) then
    raise exception 'Another admin adjusts your own child’s hours.';
  end if;
  if not public.is_club_athlete(p_profile_id) then
    raise exception 'Community hours are for athletes.';
  end if;
  if p_hours is null or p_hours = 0 or p_hours < -500 or p_hours > 500 or p_hours * 2 <> floor(p_hours * 2) then
    raise exception 'Enter the hours in half hours, up to 500.';
  end if;
  if length(v_reason) < 3 then
    raise exception 'Say why the hours are being adjusted.';
  end if;
  if length(v_reason) > 300 then
    raise exception 'Keep the reason to 300 letters.';
  end if;
  if p_hours < 0 and (
    select s.approved_hours from public.community_hours_totals(p_profile_id, public.conduct_season()) s
  ) + p_hours < 0 then
    raise exception 'That takes away more hours than they have.';
  end if;

  insert into public.community_hour_adjustments (profile_id, season, hours, reason, adjusted_by)
  values (p_profile_id, public.conduct_season(), p_hours, v_reason, auth.uid())
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.admin_adjust_community_hours(uuid, numeric, text) from public, anon;
grant execute on function public.admin_adjust_community_hours(uuid, numeric, text) to authenticated;

-- An admin removes an adjustment. It is kept, and no longer counts or shows.
create or replace function public.admin_remove_community_hours_adjustment(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile uuid;
begin
  select a.profile_id into v_profile
  from public.community_hour_adjustments a where a.id = p_id and a.removed_at is null;
  if not (public.is_admin() and public.community_hours_on()) then
    raise exception 'Only an admin removes an adjustment.';
  end if;
  if v_profile is null then
    raise exception 'That adjustment isn’t there any more.';
  end if;
  if v_profile = auth.uid() or public.is_guardian_of(auth.uid(), v_profile) then
    raise exception 'Another admin removes an adjustment to your own hours or your own child’s.';
  end if;

  update public.community_hour_adjustments
  set removed_at = now(), removed_by = auth.uid()
  where id = p_id and removed_at is null;
end;
$$;
revoke execute on function public.admin_remove_community_hours_adjustment(uuid) from public, anon;
grant execute on function public.admin_remove_community_hours_adjustment(uuid) to authenticated;

-- An athlete's adjustments, for whoever reads their logs: the athlete, their
-- verified parents, the committee and admins.
create or replace function public.community_hour_adjustments_of(p_profile_id uuid)
returns table (
  id uuid,
  season integer,
  hours numeric,
  reason text,
  adjusted_by_name text,
  adjusted_on date,
  can_remove boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.season, a.hours, a.reason,
    public.member_display_name(a.adjusted_by), public.club_day(a.created_at),
    public.can_adjust_community_hours_of(a.profile_id)
  from public.community_hour_adjustments a
  where a.profile_id = p_profile_id
    and a.removed_at is null
    and public.can_see_community_hours_of(p_profile_id)
  order by a.created_at desc, a.id;
$$;
revoke execute on function public.community_hour_adjustments_of(uuid) from public, anon;
grant execute on function public.community_hour_adjustments_of(uuid) to authenticated;

commit;
