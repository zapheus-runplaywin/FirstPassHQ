-- The milestones wall: under 18s on the whole wall, and no more debuts.
--
-- Matt (11 December 2026, thread "Add club milestones and records"):
--
--   - "Why are milestones so locked down for under 18s? These are just games
--     records. It's just a list." Then, on the decision card, "Whole club,
--     parent's yes kept": a child's approved milestone shows on the club's
--     whole wall, to everyone who sees the wall, like an adult's, but still
--     only while a verified parent or guardian has said yes (the "celebrate"
--     consent), and by first name and last initial. Members under 18 see the
--     whole wall too, not only their own squads' newest five. This replaces
--     MILE-3 and MILE-4 (docs/specs/milestones.md) and the milestones part of
--     CS-17; the privacy assessment's section "The milestones wall" is redone.
--   - "Debuts can be removed then": HQ no longer suggests debuts and an admin
--     can't approve one. A debut already approved stays in the table (nothing
--     is deleted) but no longer shows on the wall or the admin's list.
--
-- Functions only (create or replace, same signatures). No table, column or
-- row changes.

begin;

-- The name a milestone shows: a child's first name and the first letter of
-- their surname ("Jordan S."), an adult's name.
create or replace function public.milestone_name(p_profile_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.athlete_is_minor(p.id) then
      split_part(coalesce(nullif(trim(p.preferred_name), ''), nullif(trim(p.full_name), ''), 'Athlete'), ' ', 1)
      || case
        when trim(coalesce(p.full_name, '')) ~ '\s'
          then ' ' || upper(left(regexp_replace(trim(p.full_name), '^.*\s', ''), 1)) || '.'
        else ''
      end
    else coalesce(nullif(trim(p.preferred_name), ''), nullif(trim(p.full_name), ''), 'A member')
  end
  from public.profiles p where p.id = p_profile_id;
$$;
revoke execute on function public.milestone_name(uuid) from public, anon, authenticated;

-- Whether the signed-in member may see another member's milestones on the
-- wall: every approved member with a role (not a guest, a temporary helper or
-- Studio on its own), members under 18 included. A child's only while a
-- parent's yes stands; an adult's unless they left themselves off.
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
      when public.athlete_is_minor(p.id) then public.has_celebrate_consent(p.id)
      when p.milestones_off then false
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

-- The milestones the signed-in member may see, newest first
-- (may_see_milestones_of), the same for every age. Debuts no longer show.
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
  where m.shown and m.removed_at is null and m.kind <> 'debut'
    and public.may_see_milestones_of(m.profile_id)
  order by m.achieved_on desc, m.decided_at desc
  limit 300;
$$;
revoke execute on function public.milestone_wall() from public, anon;
grant execute on function public.milestone_wall() to authenticated;

-- The milestones HQ suggests, for an admin to approve, change or leave: the
-- latest games mark (every 50) and years mark (every 5) each member has
-- reached, each until an admin decides it. No debuts. Says how each was
-- counted. Adults who left themselves off are left out; a child's shows
-- whether a parent has said yes yet.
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

  end loop;
end;
$$;
revoke execute on function public.admin_milestone_suggestions() from public, anon;
grant execute on function public.admin_milestone_suggestions() to authenticated;

-- An admin decides a milestone: shows it on the wall (with their own words if
-- they changed them), or "Not now" (p_show false) so it isn't suggested again.
-- A custom one (kind 'custom') is always shown. Debuts are refused. Returns
-- the new row's id.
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
  if p_kind = 'debut' then
    raise exception 'Debuts aren''t milestones any more';
  end if;
  if p_kind is null or p_kind not in ('games', 'years', 'custom') then
    raise exception 'That isn''t a kind of milestone';
  end if;
  if p_kind = 'games' and (p_value is null or p_value < 50 or p_value % 50 <> 0) then
    raise exception 'A games milestone is every 50 games';
  end if;
  if p_kind = 'years' and (p_value is null or p_value < 5 or p_value % 5 <> 0) then
    raise exception 'A years milestone is every 5 years';
  end if;
  if p_kind = 'custom' and p_value is not null then
    raise exception 'Only games and years milestones have a number';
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

-- Every milestone on the wall, for admins to look after (debuts no longer
-- show): with full names, whether a child's shows (a parent's yes) and
-- whether an adult left themselves off.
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
  where m.shown and m.removed_at is null and m.kind <> 'debut'
  order by m.achieved_on desc, m.decided_at desc
  limit 500;
end;
$$;
revoke execute on function public.admin_milestones() from public, anon;
grant execute on function public.admin_milestones() to authenticated;

commit;
