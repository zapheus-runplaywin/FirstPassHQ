-- The club milestones wall.
--
-- Matt (11 December 2026, thread "Add club milestones and records", design
-- https://claude.ai/artifact/W6YXamkBZLvUaC2iojUDEC, "Go with all sixteen"):
--
--   - HQ suggests milestones from what it already holds: games for the club
--     (every 50), years with the club (every 5) and debuts. An admin can add
--     any other milestone by hand. Nothing shows until an admin approves it,
--     and "Not now" means it isn't suggested again.
--   - HQ doesn't record who took the court in each game. A games count is the
--     games before HQ an admin enters, plus the PlayHQ games of the member's
--     squads and teams since they were placed in them, less days they were
--     away (an absence, or marked absent at that team's session that day).
--     The admin is shown how it was counted and checks it before approving.
--   - Years with the club come from a year an admin enters ("with the club
--     since"), because HQ only knows when someone joined the app.
--   - A child's milestone (under 18) shows only while a verified parent or
--     guardian has said yes (the "celebrate" consent), with their first name
--     only, and only to their own squads and teams, their parents and
--     themselves. It is never on the club wall (rule CS-17: nothing about a
--     child reaches outside their own squads and teams).
--   - Members under 18 never see the club wall: they see the newest five
--     milestones of their own squads and teams.
--   - An adult can leave themselves off the wall. No likes, comments,
--     photos or notifications.
--
-- Everything here is behind the Club features switch "Milestones", off by
-- default (it can be on for pilot teams only).
--
-- Additive only: one new table, three new columns on profiles (with
-- defaults), new functions, and my_child_consents made again with two more
-- columns at the end. No existing rows change.

begin;

-- ---------------------------------------------------------------------------
-- The switch
-- ---------------------------------------------------------------------------

-- Whether the milestones wall is on for the signed-in member: off by default,
-- and off outside the pilot teams while it is pilot-only.
create or replace function public.milestones_on()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((public.member_features() ->> 'milestones')::boolean, false);
$$;
revoke execute on function public.milestones_on() from public, anon;
grant execute on function public.milestones_on() to authenticated;

-- ---------------------------------------------------------------------------
-- What an admin enters, and a member's own choice
-- ---------------------------------------------------------------------------

alter table public.profiles add column if not exists club_since_year smallint;
alter table public.profiles add column if not exists games_before_hq smallint not null default 0;
alter table public.profiles add column if not exists milestones_off boolean not null default false;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_club_since_year_range') then
    alter table public.profiles add constraint profiles_club_since_year_range
      check (club_since_year is null or club_since_year between 1900 and 2100);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_games_before_hq_range') then
    alter table public.profiles add constraint profiles_games_before_hq_range
      check (games_before_hq between 0 and 2000);
  end if;
end;
$$;

comment on column public.profiles.club_since_year is
  'The year the member started with the club, entered by an admin, for years-with-the-club milestones.';
comment on column public.profiles.games_before_hq is
  'Games the member played for the club before HQ, entered by an admin, for games milestones.';
comment on column public.profiles.milestones_off is
  'An adult chose to leave themselves off the milestones wall.';

-- ---------------------------------------------------------------------------
-- The milestones
-- ---------------------------------------------------------------------------

-- Every milestone an admin has decided: shown on the wall, or "Not now" (kept
-- so it isn't suggested again). A shown one an admin takes down keeps its row
-- with removed_at, for the same reason.
create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  -- games: every 50; years: every 5; debut: a first game for a squad or team;
  -- custom: anything an admin adds by hand.
  kind text not null check (kind in ('games', 'years', 'debut', 'custom')),
  value integer check (value is null or value between 1 and 5000),
  -- The squad or team it belongs to, as it was named (a debut's, or the team
  -- they were in). Kept if the team goes.
  team_id uuid references public.teams (id) on delete set null,
  team_name text check (team_name is null or length(team_name) <= 100),
  title text not null check (length(trim(title)) between 1 and 120),
  achieved_on date not null,
  shown boolean not null,
  decided_by uuid references public.profiles (id) on delete set null,
  decided_by_name text,
  decided_at timestamptz not null default now(),
  removed_at timestamptz,
  removed_by uuid references public.profiles (id) on delete set null,
  constraint milestones_kind_value check (
    (kind in ('games', 'years') and value is not null)
    or (kind in ('debut', 'custom') and value is null)
  ),
  constraint milestones_debut_team check (kind <> 'debut' or team_name is not null),
  constraint milestones_custom_shown check (kind <> 'custom' or shown)
);

-- A suggestion is decided once: the same games or years mark, or a debut for
-- a squad or team of the same name, is never suggested again.
create unique index if not exists milestones_decided_once
  on public.milestones (profile_id, kind, coalesce(value, 0), lower(coalesce(team_name, '')))
  where kind <> 'custom';
create index if not exists milestones_shown_idx
  on public.milestones (achieved_on desc) where shown and removed_at is null;

alter table public.milestones enable row level security;
drop policy if exists "no AI assistant sign-ins" on public.milestones;
create policy "no AI assistant sign-ins" on public.milestones as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
-- Read and written only through the functions below.
revoke all on public.milestones from public, anon, authenticated;
grant all on public.milestones to service_role;

-- ---------------------------------------------------------------------------
-- Helpers (used only inside the functions below)
-- ---------------------------------------------------------------------------

-- Whether a parent's yes to celebrating their child stands: only while a
-- verified, approved parent or guardian is linked (like has_publish_consent,
-- CS-13). Adults need no consent.
create or replace function public.has_celebrate_consent(p_athlete_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_child_consent(p_athlete_id, 'celebrate')
    and (
      not public.athlete_is_minor(p_athlete_id)
      or exists (
        select 1
        from public.guardianships g
        join public.profiles gp on gp.id = g.guardian_id
        where g.athlete_id = p_athlete_id
          and gp.status = 'approved'
          and gp.verified_at is not null
          and 'guardian' = any (public.roles_of(gp.role, gp.extra_roles))
      )
    );
$$;
revoke execute on function public.has_celebrate_consent(uuid) from public, anon, authenticated;

-- The name a milestone shows: a child's first name only, an adult's name.
create or replace function public.milestone_name(p_profile_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.athlete_is_minor(p.id)
      then split_part(coalesce(nullif(trim(p.preferred_name), ''), nullif(trim(p.full_name), ''), 'Athlete'), ' ', 1)
    else coalesce(nullif(trim(p.preferred_name), ''), nullif(trim(p.full_name), ''), 'A member')
  end
  from public.profiles p where p.id = p_profile_id;
$$;
revoke execute on function public.milestone_name(uuid) from public, anon, authenticated;

-- Whether the signed-in member and another share a squad or team this season,
-- in a place that lets the signed-in member in (is_team_member: an approved
-- athlete or parent, or staff who may work with children).
create or replace function public.shares_current_team_with(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.team_members mine
    join public.team_members theirs on theirs.team_id = mine.team_id
    join public.teams t on t.id = mine.team_id
    where mine.profile_id = auth.uid()
      and theirs.profile_id = p_profile_id
      and not t.archived
      and public.is_team_member(mine.team_id)
  );
$$;
revoke execute on function public.shares_current_team_with(uuid) from public, anon, authenticated;

-- Whether the signed-in member may see another member's milestones on the
-- wall. Children (CS-17): only with a parent's yes standing, and only to
-- themselves, their verified parents and their own current squads and
-- teams. Adults who haven't left themselves off: every approved adult member
-- with a role (not a guest, a temporary helper or Studio on its own), and a
-- member under 18 only in a squad or team they share.
create or replace function public.may_see_milestones_of(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select case
      when p.status <> 'approved' then false
      when public.athlete_is_minor(p.id) then
        public.has_celebrate_consent(p.id)
        and (
          p.id = auth.uid()
          or public.is_verified_guardian_of(p.id)
          or public.shares_current_team_with(p.id)
        )
      when p.milestones_off then false
      when p.id = auth.uid() then true
      when public.athlete_is_minor(auth.uid()) then public.shares_current_team_with(p.id)
      else true
    end
    from public.profiles p where p.id = p_profile_id
  ), false)
  and public.is_approved()
  and public.milestones_on()
  and exists (
    select 1 from public.profiles me
    cross join lateral unnest(public.roles_of(me.role, me.extra_roles)) as r(role)
    where me.id = auth.uid()
      and r.role::text not in ('guest', 'volunteer', 'studio')
  );
$$;
revoke execute on function public.may_see_milestones_of(uuid) from public, anon, authenticated;

-- The PlayHQ games a member's squads and teams played since they were placed
-- in them (as an athlete), each once, with whether they were away that day:
-- an absence they or a parent reported, or marked absent at that squad's or
-- team's session that day. A game counts 90 minutes after it starts; byes
-- don't count.
create or replace function public.milestone_games(p_profile_id uuid)
returns table (fixture_id uuid, team_id uuid, team_name text, played_on date, away boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct on (f.id)
    f.id, f.team_id, t.name, public.club_day(f.starts_at),
    exists (
      select 1 from public.attendance_absences a
      where a.athlete_id = p_profile_id and a.withdrawn_at is null
        and public.club_day(f.starts_at) between a.from_day and a.to_day
    ) or exists (
      select 1 from public.attendance_marks m
      join public.attendance_sessions s on s.id = m.session_id
      where m.profile_id = p_profile_id and not m.present
        and s.team_id = f.team_id
        and public.club_day(s.held_at) = public.club_day(f.starts_at)
    )
  from public.team_members tm
  join public.teams t on t.id = tm.team_id
  join public.fixtures f on f.team_id = tm.team_id
  where tm.profile_id = p_profile_id
    and tm.team_role = 'athlete'
    and f.opponent is not null
    and f.starts_at >= tm.created_at
    and f.starts_at <= now() - interval '90 minutes'
  order by f.id;
$$;
revoke execute on function public.milestone_games(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- What admins see and decide
-- ---------------------------------------------------------------------------

-- The milestones HQ suggests, for an admin to approve, change or leave: the
-- latest games mark (every 50) and years mark (every 5) each member has
-- reached, and debuts in the last 60 days, each until an admin decides it.
-- Says how each was counted. Adults who left themselves off are left out; a
-- child's shows whether a parent has said yes yet.
create or replace function public.admin_milestone_suggestions()
returns table (
  profile_id uuid,
  member_name text,
  is_child boolean,
  kind text,
  value integer,
  team_id uuid,
  team_name text,
  title text,
  achieved_on date,
  how text,
  consent boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := public.club_today();
  r record;
  v_counted integer;
  v_away integer;
  v_last date;
  v_total integer;
  v_mark integer;
  v_team record;
  v_years integer;
begin
  if not public.is_admin() then
    raise exception 'Only admins can see milestone suggestions' using errcode = '42501';
  end if;
  if not public.milestones_on() then
    return;
  end if;

  for r in
    select p.id, p.full_name, p.preferred_name, p.club_since_year, p.games_before_hq,
      public.athlete_is_minor(p.id) as minor
    from public.profiles p
    where p.status = 'approved'
      and p.role <> 'volunteer'
      and (public.athlete_is_minor(p.id) or not p.milestones_off)
  loop
    profile_id := r.id;
    member_name := coalesce(nullif(trim(r.preferred_name), ''), nullif(trim(r.full_name), ''), 'A member');
    is_child := r.minor;
    consent := not r.minor or public.has_celebrate_consent(r.id);

    -- Games for the club.
    if public.is_club_athlete(r.id) or r.games_before_hq > 0 then
      select count(*) filter (where not g.away), count(*) filter (where g.away),
        max(g.played_on) filter (where not g.away)
      into v_counted, v_away, v_last
      from public.milestone_games(r.id) g;
      v_total := r.games_before_hq + v_counted;
      v_mark := (v_total / 50) * 50;
      if v_mark >= 50 and not exists (
        select 1 from public.milestones m
        where m.profile_id = r.id and m.kind = 'games' and m.value = v_mark
      ) then
        select t.id, t.name into v_team
        from public.team_members tm join public.teams t on t.id = tm.team_id
        where tm.profile_id = r.id and tm.team_role = 'athlete' and not t.archived
        order by (t.squad_id is not null) desc, t.sort_order, t.name
        limit 1;
        kind := 'games';
        value := v_mark;
        team_id := v_team.id;
        team_name := v_team.name;
        title := v_mark || ' games for the club';
        achieved_on := coalesce(v_last, v_today);
        how := r.games_before_hq || ' games before HQ (entered by an admin) + '
          || v_counted || ' PlayHQ games of their squads and teams since they were placed in them = '
          || v_total
          || case when v_away > 0 then '. ' || v_away || ' more were days they were away and aren''t counted' else '' end
          || '. HQ doesn''t know who took the court: check before you approve.';
        return next;
      end if;
    end if;

    -- Years with the club.
    if r.club_since_year is not null then
      v_years := extract(year from v_today)::integer - r.club_since_year;
      v_mark := (v_years / 5) * 5;
      if v_mark >= 5 and not exists (
        select 1 from public.milestones m
        where m.profile_id = r.id and m.kind = 'years' and m.value = v_mark
      ) then
        kind := 'years';
        value := v_mark;
        team_id := null;
        team_name := null;
        title := v_mark || ' years with the club';
        achieved_on := v_today;
        how := 'With the club since ' || r.club_since_year || ' (entered by an admin).';
        return next;
      end if;
    end if;

    -- Debuts: the first game HQ knows of for a squad or team of that name, in
    -- the last 60 days.
    for v_team in
      select distinct on (lower(g.team_name)) g.team_id, g.team_name, g.played_on
      from public.milestone_games(r.id) g
      where not g.away
      order by lower(g.team_name), g.played_on
    loop
      if v_team.played_on >= v_today - 60
        and not exists (
          select 1 from public.milestones m
          where m.profile_id = r.id and m.kind = 'debut'
            and lower(m.team_name) = lower(v_team.team_name)
        )
      then
        kind := 'debut';
        value := null;
        team_id := v_team.team_id;
        team_name := v_team.team_name;
        title := v_team.team_name || ' debut';
        achieved_on := v_team.played_on;
        how := 'Their first ' || v_team.team_name || ' game HQ knows of. Check they hadn''t played '
          || v_team.team_name || ' before HQ.';
        return next;
      end if;
    end loop;
  end loop;
end;
$$;
revoke execute on function public.admin_milestone_suggestions() from public, anon;
grant execute on function public.admin_milestone_suggestions() to authenticated;

-- An admin decides a milestone: shows it on the wall (with their own words if
-- they changed them), or "Not now" (p_show false) so it isn't suggested again.
-- A custom one (kind 'custom') is always shown. Returns the new row's id.
create or replace function public.admin_save_milestone(
  p_profile_id uuid,
  p_kind text,
  p_value integer,
  p_team_id uuid,
  p_team_name text,
  p_title text,
  p_achieved_on date,
  p_show boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_title text := trim(coalesce(p_title, ''));
begin
  if not public.is_admin() then
    raise exception 'Only admins can approve milestones' using errcode = '42501';
  end if;
  if not public.milestones_on() then
    raise exception 'Milestones are turned off' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = p_profile_id and p.status = 'approved' and p.role <> 'volunteer'
  ) then
    raise exception 'Choose an approved member';
  end if;
  if p_kind is null or p_kind not in ('games', 'years', 'debut', 'custom') then
    raise exception 'That isn''t a kind of milestone';
  end if;
  if p_kind = 'games' and (p_value is null or p_value < 50 or p_value % 50 <> 0) then
    raise exception 'A games milestone is every 50 games';
  end if;
  if p_kind = 'years' and (p_value is null or p_value < 5 or p_value % 5 <> 0) then
    raise exception 'A years milestone is every 5 years';
  end if;
  if p_kind in ('debut', 'custom') and p_value is not null then
    raise exception 'Only games and years milestones have a number';
  end if;
  if p_kind = 'debut' and nullif(trim(coalesce(p_team_name, '')), '') is null then
    raise exception 'A debut needs its squad or team';
  end if;
  if p_kind = 'custom' and not coalesce(p_show, false) then
    raise exception 'A milestone you add is shown';
  end if;
  if length(v_title) < 1 or length(v_title) > 120 then
    raise exception 'Say what the milestone is in 1 to 120 characters';
  end if;
  if p_achieved_on is null or p_achieved_on > public.club_today() or p_achieved_on < date '1900-01-01' then
    raise exception 'Choose a day that isn''t in the future';
  end if;
  if p_show is null then
    raise exception 'Choose to show it or not now';
  end if;
  if p_kind <> 'custom' and exists (
    select 1 from public.milestones m
    where m.profile_id = p_profile_id and m.kind = p_kind
      and coalesce(m.value, 0) = coalesce(p_value, 0)
      and lower(coalesce(m.team_name, '')) = lower(coalesce(trim(p_team_name), ''))
  ) then
    raise exception 'That milestone has already been decided';
  end if;

  insert into public.milestones (
    profile_id, kind, value, team_id, team_name, title, achieved_on, shown,
    decided_by, decided_by_name
  )
  values (
    p_profile_id, p_kind, p_value,
    case when p_team_id is not null and exists (select 1 from public.teams where id = p_team_id) then p_team_id end,
    nullif(trim(coalesce(p_team_name, '')), ''),
    v_title, p_achieved_on, p_show, auth.uid(), public.my_display_name()
  )
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.admin_save_milestone(uuid, text, integer, uuid, text, text, date, boolean)
  from public, anon;
grant execute on function public.admin_save_milestone(uuid, text, integer, uuid, text, text, date, boolean)
  to authenticated;

-- An admin takes a milestone down. Its row stays, so it isn't suggested again.
create or replace function public.admin_remove_milestone(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can take a milestone down' using errcode = '42501';
  end if;
  update public.milestones
  set removed_at = now(), removed_by = auth.uid()
  where id = p_id and removed_at is null and shown;
  if not found then
    raise exception 'That milestone isn''t on the wall';
  end if;
end;
$$;
revoke execute on function public.admin_remove_milestone(uuid) from public, anon;
grant execute on function public.admin_remove_milestone(uuid) to authenticated;

-- Every milestone on the wall, for admins to look after: with full names,
-- whether a child's shows (a parent's yes) and whether an adult left
-- themselves off.
create or replace function public.admin_milestones()
returns table (
  id uuid,
  profile_id uuid,
  member_name text,
  is_child boolean,
  kind text,
  value integer,
  team_name text,
  title text,
  achieved_on date,
  showing boolean,
  decided_by_name text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can see every milestone' using errcode = '42501';
  end if;
  return query
  select m.id, m.profile_id,
    coalesce(nullif(trim(p.preferred_name), ''), nullif(trim(p.full_name), ''), 'A member'),
    public.athlete_is_minor(p.id), m.kind, m.value, m.team_name, m.title, m.achieved_on,
    p.status = 'approved' and case
      when public.athlete_is_minor(p.id) then public.has_celebrate_consent(p.id)
      else not p.milestones_off
    end,
    m.decided_by_name
  from public.milestones m
  join public.profiles p on p.id = m.profile_id
  where m.shown and m.removed_at is null
  order by m.achieved_on desc, m.decided_at desc
  limit 500;
end;
$$;
revoke execute on function public.admin_milestones() from public, anon;
grant execute on function public.admin_milestones() to authenticated;

-- What an admin has entered for a member's milestones.
create or replace function public.admin_milestone_details(p_profile_id uuid)
returns table (club_since_year smallint, games_before_hq smallint, milestones_off boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can see milestone details' using errcode = '42501';
  end if;
  return query
  select p.club_since_year, p.games_before_hq, p.milestones_off
  from public.profiles p where p.id = p_profile_id;
end;
$$;
revoke execute on function public.admin_milestone_details(uuid) from public, anon;
grant execute on function public.admin_milestone_details(uuid) to authenticated;

-- An admin enters the year a member started with the club (null if not
-- known) and the games they played before HQ.
create or replace function public.admin_set_milestone_details(
  p_profile_id uuid,
  p_club_since_year integer,
  p_games_before_hq integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change milestone details' using errcode = '42501';
  end if;
  if p_club_since_year is not null
    and (p_club_since_year < 1900 or p_club_since_year > extract(year from public.club_today())) then
    raise exception 'Choose a year from 1900 to this year';
  end if;
  if p_games_before_hq is null or p_games_before_hq < 0 or p_games_before_hq > 2000 then
    raise exception 'Games before HQ is a number from 0 to 2000';
  end if;
  update public.profiles
  set club_since_year = p_club_since_year, games_before_hq = p_games_before_hq
  where id = p_profile_id;
  if not found then
    raise exception 'That member isn''t in the club';
  end if;
end;
$$;
revoke execute on function public.admin_set_milestone_details(uuid, integer, integer) from public, anon;
grant execute on function public.admin_set_milestone_details(uuid, integer, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- What members see
-- ---------------------------------------------------------------------------

-- The milestones the signed-in member may see, newest first (may_see_milestones_of).
-- A member under 18 sees the newest five of their own squads and teams, and
-- their own.
create or replace function public.milestone_wall()
returns table (
  id uuid,
  member_name text,
  is_child boolean,
  is_me boolean,
  kind text,
  value integer,
  team_name text,
  title text,
  achieved_on date
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.id, public.milestone_name(m.profile_id), public.athlete_is_minor(m.profile_id),
    m.profile_id = auth.uid(), m.kind, m.value, m.team_name, m.title, m.achieved_on
  from public.milestones m
  where m.shown and m.removed_at is null
    and public.may_see_milestones_of(m.profile_id)
  order by m.achieved_on desc, m.decided_at desc
  limit case when public.athlete_is_minor(auth.uid()) then 5 else 300 end;
$$;
revoke execute on function public.milestone_wall() from public, anon;
grant execute on function public.milestone_wall() to authenticated;

-- An adult's own choice: whether they are left off the milestones wall.
create or replace function public.my_milestones_off()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.milestones_off from public.profiles p where p.id = auth.uid()), false);
$$;
revoke execute on function public.my_milestones_off() from public, anon;
grant execute on function public.my_milestones_off() to authenticated;

-- An adult leaves themselves off the wall, or comes back. A child's place on
-- it is their parent's choice (set_child_celebrate_consent).
create or replace function public.set_my_milestones_off(p_off boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if public.athlete_is_minor(auth.uid()) then
    raise exception 'A parent or guardian chooses this for members under 18';
  end if;
  if p_off is null then
    raise exception 'Choose on or off';
  end if;
  update public.profiles set milestones_off = p_off where id = auth.uid();
end;
$$;
revoke execute on function public.set_my_milestones_off(boolean) from public, anon;
grant execute on function public.set_my_milestones_off(boolean) to authenticated;

-- A verified parent or guardian says yes or no to celebrating their child's
-- milestones. Works while Milestones is off too, so a yes can always be taken
-- back.
create or replace function public.set_child_celebrate_consent(p_athlete_id uuid, p_celebrate boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_version text := (select policy_version from public.safeguarding_settings where id);
begin
  if not public.is_verified_guardian_of(p_athlete_id) then
    raise exception 'Only a verified parent or guardian of an athlete under 18 can give consent';
  end if;
  if p_celebrate is null then
    raise exception 'Choose yes or no for each consent';
  end if;
  if p_celebrate then
    insert into public.child_consents (athlete_id, kind, given_by, given_by_name, policy_version)
    values (p_athlete_id, 'celebrate', auth.uid(), public.my_display_name(), coalesce(v_version, '1'))
    on conflict (athlete_id, kind) where withdrawn_at is null do nothing;
  else
    update public.child_consents
    set withdrawn_at = now(), withdrawn_by = auth.uid(), withdrawn_by_name = public.my_display_name()
    where athlete_id = p_athlete_id and kind = 'celebrate' and withdrawn_at is null;
  end if;
end;
$$;
revoke execute on function public.set_child_celebrate_consent(uuid, boolean) from public, anon;
grant execute on function public.set_child_celebrate_consent(uuid, boolean) to authenticated;

-- The signed-in guardian's children under 18 and the consents in force, as
-- before, with two more at the end: whether the parent has said yes to
-- celebrating milestones, and whether Milestones is on for the child. The
-- celebrate question is optional, like stream stats, so it never makes a
-- "Give consent" to-do.
drop function if exists public.my_child_consents();
create function public.my_child_consents()
returns table (
  athlete_id uuid,
  full_name text,
  data boolean,
  health boolean,
  publish boolean,
  can_consent boolean,
  check_ins_on boolean,
  needs_consent boolean,
  streams_on boolean,
  celebrate boolean,
  milestones_on boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.athlete_id, c.full_name, c.data, c.health, c.publish, c.can_consent, c.check_ins_on,
    c.can_consent and (not c.health or (c.check_ins_on and not c.data)),
    c.streams_on, c.celebrate, c.milestones_on
  from (
    select a.profile_id as athlete_id, a.full_name,
      public.has_child_consent(a.profile_id, 'data') as data,
      public.has_child_consent(a.profile_id, 'health') as health,
      public.has_publish_consent(a.profile_id) as publish,
      public.is_verified_guardian_of(a.profile_id) as can_consent,
      public.feature_on_for(a.profile_id, 'checkIns') as check_ins_on,
      public.feature_on_for(a.profile_id, 'liveStreams') as streams_on,
      public.has_celebrate_consent(a.profile_id) as celebrate,
      public.feature_on_for(a.profile_id, 'milestones', false) as milestones_on
    from public.my_athletes() a
  ) c;
$$;
revoke execute on function public.my_child_consents() from public, anon;
grant execute on function public.my_child_consents() to authenticated;

commit;
