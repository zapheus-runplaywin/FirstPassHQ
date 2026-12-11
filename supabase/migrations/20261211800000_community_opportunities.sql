-- Community hours, part 2: opportunities (Matt, 11 December 2026, design
-- https://claude.ai/artifact/GKLozeZeoef3Y3TZxoURNn, "Go with all
-- recommendations"). docs/specs/community-hours.md holds the rules.
--
-- The committee and admins post opportunities to give time: when, where, how
-- many hours and how many places. Athletes sign up in one tap, and a verified
-- parent signs a child up. Afterwards the committee confirms who came, and
-- each athlete's hours are logged and approved in that one step.
--
-- Under 18s:
--   - a child who signs up holds no place until a verified parent says yes;
--     a parent who signs the child up has said yes;
--   - an opportunity run by someone outside the club takes under 18s only
--     while it names a club adult (coach, manager, committee or admin) with a current check
--     who will be there. The organiser gets nothing from the app.
--
-- Who reads what:
--   - athletes and parents: each opportunity, how many places are taken, and
--     their own or their child's sign-up. Never who else signed up;
--   - the committee, admins and the named club adult (with a current check):
--     who signed up.
-- Nobody confirms their own attendance or their own child's.
--
-- It is part of the "communityHours" Club features switch. While that is off
-- every function below returns nothing or refuses.
--
-- Additive only: two types, three tables, new functions, and member_todos
-- gains three to-dos (its old body is kept under a new name, as before).
-- The tables are read and written only through the functions below.

begin;

do $$ begin
  create type public.community_signup_status as enum ('awaiting_parent', 'confirmed', 'declined', 'withdrawn');
exception when duplicate_object then null; end $$;

create table if not exists public.community_opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 3 and 80),
  details text check (length(details) <= 1000),
  place text not null check (length(btrim(place)) between 2 and 120),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  -- The hours each athlete who comes is given.
  hours numeric(4, 1) not null
    check (hours > 0 and hours <= 24 and hours * 2 = floor(hours * 2)),
  -- How many athletes can come. Null: no limit.
  places integer check (places between 1 and 500),
  -- Run by someone outside the club, who is named here.
  outside boolean not null default false,
  organiser text check (length(organiser) <= 120),
  -- The club adult who will be there. Needed for under 18s when it's run
  -- outside the club.
  supervisor_id uuid references public.profiles (id) on delete set null,
  cancelled_at timestamptz,
  cancelled_by uuid references public.profiles (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (not outside or length(btrim(coalesce(organiser, ''))) >= 2)
);

create table if not exists public.community_opportunity_signups (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.community_opportunities (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  status public.community_signup_status not null,
  signed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The parent who said yes or no for a child.
  parent_id uuid references public.profiles (id) on delete set null,
  parent_at timestamptz,
  -- Whether they came, once the committee has said.
  attended boolean,
  decided_by uuid references public.profiles (id) on delete set null,
  decided_at timestamptz,
  -- The hours logged for them.
  entry_id uuid references public.community_hour_entries (id) on delete set null,
  unique (opportunity_id, profile_id)
);

-- When a member last opened the list, so "new" means new to them.
create table if not exists public.community_opportunity_looks (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  looked_at timestamptz not null default now()
);

create index if not exists community_opportunities_starts_idx on public.community_opportunities (starts_at);
create index if not exists community_opportunity_signups_person_idx on public.community_opportunity_signups (profile_id);

alter table public.community_opportunities enable row level security;
alter table public.community_opportunity_signups enable row level security;
alter table public.community_opportunity_looks enable row level security;

-- An AI assistant's sign-in reads no table (AI-1).
drop policy if exists "no AI assistant sign-ins" on public.community_opportunities;
create policy "no AI assistant sign-ins" on public.community_opportunities as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.community_opportunity_signups;
create policy "no AI assistant sign-ins" on public.community_opportunity_signups as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.community_opportunity_looks;
create policy "no AI assistant sign-ins" on public.community_opportunity_looks as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));

revoke all on public.community_opportunities from public, anon, authenticated;
revoke all on public.community_opportunity_signups from public, anon, authenticated;
revoke all on public.community_opportunity_looks from public, anon, authenticated;
grant all on public.community_opportunities to service_role;
grant all on public.community_opportunity_signups to service_role;
grant all on public.community_opportunity_looks to service_role;

-- ---------------------------------------------------------------------------
-- Who may do what
-- ---------------------------------------------------------------------------

-- Who can be named as the club adult who will be there: an approved coach,
-- manager, committee member or admin, 18 or over, not stood down, with a
-- current Working With Children Check.
create or replace function public.community_opportunity_adult_ok(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_profile_id and p.status = 'approved' and p.stood_down_at is null
      and (p.role in ('coach', 'manager', 'committee', 'admin')
        or p.extra_roles && array['coach', 'manager', 'committee', 'admin']::public.app_role[])
      and not public.community_hours_child(p.id)
      and public.has_current_wwcc(p.id)
  );
$$;
revoke execute on function public.community_opportunity_adult_ok(uuid) from public, anon, authenticated;

-- Under 18s may come: the club runs it, or it names a club adult whose
-- Working With Children Check is current.
create or replace function public.community_opportunity_takes_minors(p_outside boolean, p_supervisor_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not p_outside or (p_supervisor_id is not null and public.community_opportunity_adult_ok(p_supervisor_id));
$$;
revoke execute on function public.community_opportunity_takes_minors(boolean, uuid) from public, anon, authenticated;

-- Who reads the names of the people signed up: the committee and admins, and
-- the club adult named on it while their check is current.
create or replace function public.sees_community_signups(p_opportunity_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.community_hours_on() and (
    public.is_committee()
    or exists (
      select 1 from public.community_opportunities o
      where o.id = p_opportunity_id and o.supervisor_id = auth.uid()
        and public.community_opportunity_adult_ok(auth.uid())
    )
  );
$$;
revoke execute on function public.sees_community_signups(uuid) from public, anon, authenticated;

-- Places taken: only confirmed sign-ups hold one.
create or replace function public.community_opportunity_taken(p_opportunity_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.community_opportunity_signups s
  where s.opportunity_id = p_opportunity_id and s.status = 'confirmed';
$$;
revoke execute on function public.community_opportunity_taken(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Reading
-- ---------------------------------------------------------------------------

-- The opportunities a member sees: those still to come, and those that ended
-- in the last 30 days. Each carries the sign-up of every person the member
-- acts for (themselves, or their child), and never anyone else's.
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
        'outside', o.outside,
        'organiser', o.organiser,
        'supervisor_name', public.member_display_name(o.supervisor_id),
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
            'attended', s.attended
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

-- Who signed up, for the committee, admins and the named club adult.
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
    and s.status in ('awaiting_parent', 'confirmed')
    and public.sees_community_signups(p_opportunity_id)
  order by public.member_display_name(s.profile_id), s.id;
$$;
revoke execute on function public.community_opportunity_signups_of(uuid) from public, anon;
grant execute on function public.community_opportunity_signups_of(uuid) to authenticated;

-- The adults who can be named as the club adult who will be there: approved
-- adults with a current check. For whoever posts.
create or replace function public.community_opportunity_adults()
returns table (id uuid, full_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, public.member_display_name(p.id)
  from public.profiles p
  where public.community_hours_on() and public.is_committee()
    and public.community_opportunity_adult_ok(p.id)
  order by 2, 1;
$$;
revoke execute on function public.community_opportunity_adults() from public, anon;
grant execute on function public.community_opportunity_adults() to authenticated;

-- The member has opened the list, so nothing on it is new to them.
create or replace function public.mark_community_opportunities_seen()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.community_hours_on() then
    return;
  end if;
  insert into public.community_opportunity_looks (profile_id, looked_at)
  values (auth.uid(), now())
  on conflict (profile_id) do update set looked_at = excluded.looked_at;
end;
$$;
revoke execute on function public.mark_community_opportunities_seen() from public, anon;
grant execute on function public.mark_community_opportunities_seen() to authenticated;

-- ---------------------------------------------------------------------------
-- Posting
-- ---------------------------------------------------------------------------

-- Post an opportunity (p_id null) or change one that hasn't started.
create or replace function public.save_community_opportunity(
  p_id uuid,
  p_title text,
  p_details text,
  p_place text,
  p_day date,
  p_start time,
  p_end time,
  p_hours numeric,
  p_places integer,
  p_outside boolean,
  p_organiser text,
  p_supervisor_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_old public.community_opportunities;
  p_starts_at timestamptz;
  p_ends_at timestamptz;
begin
  if not (public.community_hours_on() and public.is_committee()) then
    raise exception 'Only the committee and admins post opportunities.';
  end if;
  if p_day is null or p_start is null or p_end is null then
    raise exception 'Pick the day and when it starts and finishes.';
  end if;
  -- The day and times are the club's own, wherever the phone is.
  p_starts_at := (p_day + p_start) at time zone public.club_timezone();
  p_ends_at := (p_day + p_end) at time zone public.club_timezone();
  if length(btrim(coalesce(p_title, ''))) not between 3 and 80 then
    raise exception 'Give it a name of 3 to 80 letters.';
  end if;
  if length(btrim(coalesce(p_place, ''))) not between 2 and 120 then
    raise exception 'Say where it is.';
  end if;
  if length(coalesce(p_details, '')) > 1000 then
    raise exception 'Keep the details to 1,000 letters.';
  end if;
  if p_ends_at <= p_starts_at then
    raise exception 'It has to finish after it starts.';
  end if;
  if p_starts_at <= now() then
    raise exception 'Pick a start that is still to come.';
  end if;
  if p_hours is null or p_hours <= 0 or p_hours > 24 or p_hours * 2 <> floor(p_hours * 2) then
    raise exception 'Enter the hours in half hours, up to 24.';
  end if;
  if p_places is not null and p_places not between 1 and 500 then
    raise exception 'Places can be 1 to 500, or leave it empty for no limit.';
  end if;
  if coalesce(p_outside, false) and length(btrim(coalesce(p_organiser, ''))) < 2 then
    raise exception 'Say who runs it.';
  end if;
  if p_supervisor_id is not null and not public.community_opportunity_adult_ok(p_supervisor_id) then
    raise exception 'The club adult who will be there has to be a coach, manager, committee member or admin with a current Working With Children Check.';
  end if;

  if p_id is null then
    insert into public.community_opportunities
      (title, details, place, starts_at, ends_at, hours, places, outside, organiser, supervisor_id, created_by)
    values
      (btrim(p_title), nullif(btrim(coalesce(p_details, '')), ''), btrim(p_place), p_starts_at, p_ends_at, p_hours,
       p_places, coalesce(p_outside, false),
       case when coalesce(p_outside, false) then btrim(p_organiser) end, p_supervisor_id, auth.uid())
    returning id into v_id;
    return v_id;
  end if;

  select * into v_old from public.community_opportunities o where o.id = p_id for update;
  if not found then
    raise exception 'That opportunity no longer exists.';
  end if;
  if v_old.cancelled_at is not null then
    raise exception 'This opportunity was cancelled.';
  end if;
  if v_old.starts_at <= now() then
    raise exception 'It has started, so it can’t be changed.';
  end if;
  if p_places is not null and p_places < public.community_opportunity_taken(p_id) then
    raise exception 'More athletes than that have a place already.';
  end if;
  -- Under 18s who are signed up keep their protection.
  if not public.community_opportunity_takes_minors(coalesce(p_outside, false), p_supervisor_id) and exists (
    select 1 from public.community_opportunity_signups s
    where s.opportunity_id = p_id and s.status in ('awaiting_parent', 'confirmed')
      and public.community_hours_child(s.profile_id)
  ) then
    raise exception 'Under 18s are signed up, so it needs a club adult with a current check who will be there.';
  end if;

  update public.community_opportunities o set
    title = btrim(p_title),
    details = nullif(btrim(coalesce(p_details, '')), ''),
    place = btrim(p_place),
    starts_at = p_starts_at,
    ends_at = p_ends_at,
    hours = p_hours,
    places = p_places,
    outside = coalesce(p_outside, false),
    organiser = case when coalesce(p_outside, false) then btrim(p_organiser) end,
    supervisor_id = p_supervisor_id,
    updated_at = now()
  where o.id = p_id;
  return p_id;
end;
$$;
revoke execute on function public.save_community_opportunity(uuid, text, text, text, date, time, time, numeric, integer, boolean, text, uuid) from public, anon;
grant execute on function public.save_community_opportunity(uuid, text, text, text, date, time, time, numeric, integer, boolean, text, uuid) to authenticated;

-- Cancel one that hasn't finished. Sign-ups are kept, and nobody gets hours.
create or replace function public.cancel_community_opportunity(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.community_hours_on() and public.is_committee()) then
    raise exception 'Only the committee and admins cancel opportunities.';
  end if;
  update public.community_opportunities o
  set cancelled_at = now(), cancelled_by = auth.uid(), updated_at = now()
  where o.id = p_id and o.cancelled_at is null and o.ends_at > now();
  if not found then
    raise exception 'It has finished or was cancelled already.';
  end if;
end;
$$;
revoke execute on function public.cancel_community_opportunity(uuid) from public, anon;
grant execute on function public.cancel_community_opportunity(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Signing up
-- ---------------------------------------------------------------------------

-- An athlete signs up, or a verified parent signs their child up. A child who
-- signs up themselves waits for a parent's yes and holds no place until then.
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
  if found and v_existing.status = 'awaiting_parent' and v_status = 'awaiting_parent' then
    raise exception 'You’ve already asked. A parent or guardian needs to say yes.';
  end if;
  if v_status = 'confirmed' and v_o.places is not null
     and public.community_opportunity_taken(p_opportunity_id) >= v_o.places then
    raise exception 'It’s full.';
  end if;

  insert into public.community_opportunity_signups
    (opportunity_id, profile_id, status, signed_by, parent_id, parent_at)
  values
    (p_opportunity_id, p_profile_id, v_status, auth.uid(),
     case when v_child and v_status = 'confirmed' then auth.uid() end,
     case when v_child and v_status = 'confirmed' then now() end)
  on conflict (opportunity_id, profile_id) do update set
    status = excluded.status,
    signed_by = excluded.signed_by,
    parent_id = excluded.parent_id,
    parent_at = excluded.parent_at,
    attended = null, decided_by = null, decided_at = null,
    updated_at = now();
  return v_status;
end;
$$;
revoke execute on function public.sign_up_for_community_opportunity(uuid, uuid) from public, anon;
grant execute on function public.sign_up_for_community_opportunity(uuid, uuid) to authenticated;

-- A verified parent says yes or no to their child's sign-up.
create or replace function public.answer_community_signup(p_signup_id uuid, p_yes boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.community_opportunity_signups;
  v_o public.community_opportunities;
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
    if v_o.places is not null and public.community_opportunity_taken(v_o.id) >= v_o.places then
      raise exception 'It’s full now.';
    end if;
  end if;
  update public.community_opportunity_signups s
  set status = case when p_yes then 'confirmed' else 'declined' end::public.community_signup_status,
      parent_id = auth.uid(), parent_at = now(), updated_at = now()
  where s.id = p_signup_id;
end;
$$;
revoke execute on function public.answer_community_signup(uuid, boolean) from public, anon;
grant execute on function public.answer_community_signup(uuid, boolean) to authenticated;

-- Withdraw before it starts: the athlete, or a verified parent for a child.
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
  if v_s.status not in ('awaiting_parent', 'confirmed') then
    raise exception 'This sign-up was withdrawn already.';
  end if;
  if exists (select 1 from public.community_opportunities o where o.id = v_s.opportunity_id and o.starts_at <= now()) then
    raise exception 'It has started. Tell the committee if you can’t make it.';
  end if;
  update public.community_opportunity_signups s
  set status = 'withdrawn', updated_at = now()
  where s.id = p_signup_id;
end;
$$;
revoke execute on function public.withdraw_from_community_opportunity(uuid) from public, anon;
grant execute on function public.withdraw_from_community_opportunity(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Afterwards: who came
-- ---------------------------------------------------------------------------

-- The committee or an admin says whether an athlete came. If they did, their
-- hours are logged and approved in this one step. Never for their own
-- sign-up or their own child's.
create or replace function public.confirm_community_attendance(p_signup_id uuid, p_attended boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.community_opportunity_signups;
  v_o public.community_opportunities;
  v_entry uuid;
begin
  select * into v_s from public.community_opportunity_signups s where s.id = p_signup_id for update;
  if not found or not public.can_decide_community_hours(v_s.profile_id, null) then
    raise exception 'You can’t confirm this one. Your own and your child’s go to someone else.';
  end if;
  if p_attended is null then
    raise exception 'Say whether they came.';
  end if;
  select * into v_o from public.community_opportunities o where o.id = v_s.opportunity_id;
  if v_o.cancelled_at is not null then
    raise exception 'This opportunity was cancelled.';
  end if;
  if v_o.starts_at > now() then
    raise exception 'It hasn’t started yet.';
  end if;
  if v_s.status <> 'confirmed' or v_s.attended is not null then
    raise exception 'This has been answered already.';
  end if;

  if p_attended then
    insert into public.community_hour_entries
      (profile_id, season, done_on, hours, what, status, logged_by, decided_by, decided_at)
    values
      (v_s.profile_id, public.conduct_season(), (v_o.starts_at at time zone public.club_timezone())::date,
       v_o.hours, left(v_o.title || ', ' || v_o.place, 300), 'approved', null, auth.uid(), now())
    returning id into v_entry;
  end if;
  update public.community_opportunity_signups s
  set attended = p_attended, decided_by = auth.uid(), decided_at = now(), entry_id = v_entry, updated_at = now()
  where s.id = p_signup_id;
end;
$$;
revoke execute on function public.confirm_community_attendance(uuid, boolean) from public, anon;
grant execute on function public.confirm_community_attendance(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- What the tabs need
-- ---------------------------------------------------------------------------

-- What waits for the signed-in member, for the app's to-do list: children's
-- sign-ups to answer, finished opportunities to confirm, and how many
-- opportunities are new since they last opened the list. member_todos below
-- works out the same for push notifications.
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

-- The tabs' summary gains "opportunities". The tracker's own summary keeps
-- its body under a new name.
do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'community_hours_tracker_home'
  ) then
    alter function public.community_hours_home() rename to community_hours_tracker_home;
  end if;
end;
$$;
revoke execute on function public.community_hours_tracker_home() from public, anon, authenticated;

create or replace function public.community_hours_home()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when h.home is null then null
    else h.home || jsonb_build_object('opportunities', public.community_opportunity_waiting()) end
  from (select public.community_hours_tracker_home() as home) h;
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
    where n.nspname = 'public' and p.proname = 'member_todos_before_community_opportunities'
  ) then
    alter function public.member_todos(uuid, timestamptz) rename to member_todos_before_community_opportunities;
  end if;
end;
$$;

revoke execute on function public.member_todos_before_community_opportunities(uuid, timestamptz) from public, anon, authenticated;

create or replace function public.member_todos(p_profile_id uuid, p_now timestamptz default now())
returns table (todo_key text, title text, detail text, href text)
language plpgsql
set search_path = ''
as $$
declare
  v_old_claims text;
  v_old_sub text;
  r record;
  v_n int;
  v_newest uuid;
begin
  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);

  for r in select * from public.member_todos_before_community_opportunities(p_profile_id, p_now) loop
    todo_key := r.todo_key; title := r.title; detail := r.detail; href := r.href;
    return next;
  end loop;

  perform set_config('request.jwt.claims', json_build_object('sub', p_profile_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_profile_id::text, true);

  if public.community_hours_on() then
    -- A child asked to sign up: their verified parents say yes or no. The
    -- opportunity isn't named: a notification can show on a locked phone.
    for r in
      select s.id, s.opportunity_id, public.member_display_name(s.profile_id) as full_name
      from public.community_opportunity_signups s
      join public.community_opportunities o on o.id = s.opportunity_id
      where s.status = 'awaiting_parent' and o.cancelled_at is null and o.starts_at > p_now
        and public.community_hours_parent_of(s.profile_id)
      order by s.created_at, s.id
    loop
      todo_key := 'community-opportunity-parent:' || r.id;
      title := 'Say yes or no to ' || coalesce(r.full_name, 'your child') || '’s sign-up';
      detail := 'They asked to help at a community hours opportunity';
      href := '/community-hours/opportunity?id=' || r.opportunity_id;
      return next;
    end loop;

    -- Finished opportunities where the committee still has to say who came.
    for r in
      select o.id
      from public.community_opportunities o
      where o.cancelled_at is null and o.ends_at <= p_now and public.is_committee()
        and exists (
          select 1 from public.community_opportunity_signups s
          where s.opportunity_id = o.id and s.status = 'confirmed' and s.attended is null
            and public.can_decide_community_hours(s.profile_id, null)
        )
      order by o.ends_at, o.id
    loop
      todo_key := 'community-opportunity-came:' || r.id;
      title := 'Confirm who came';
      detail := 'A community hours opportunity has finished';
      href := '/community-hours/signups?id=' || r.id;
      return next;
    end loop;

    -- New opportunities for an athlete, or a parent of one, since they last
    -- opened the list: one to-do, which goes when they open it.
    if exists (select 1 from public.profiles p where public.can_log_community_hours_for(p.id)) then
      select count(*)::int, (array_agg(o.id order by o.created_at desc, o.id))[1]
      into v_n, v_newest
      from public.community_opportunities o
      where o.cancelled_at is null and o.starts_at > p_now
        and o.created_by is distinct from p_profile_id
        and o.created_at > coalesce(
          (select l.looked_at from public.community_opportunity_looks l where l.profile_id = p_profile_id),
          '-infinity'::timestamptz);
      if v_n > 0 then
        todo_key := 'community-opportunity-new:' || v_newest;
        title := case when v_n = 1 then 'New community hours opportunity'
          else v_n || ' new community hours opportunities' end;
        detail := 'See what’s on and sign up';
        href := '/community-hours?tab=opportunities';
        return next;
      end if;
    end if;
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
end;
$$;

revoke execute on function public.member_todos(uuid, timestamptz) from public, anon, authenticated;

commit;
