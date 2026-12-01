-- Who gets wellbeing flags, chosen by the club (Matt, 1 December 2026).
--
-- Until now the Child Safety Officer saw every athlete's wellbeing flags (a
-- check-in scoring 2 or less: the day and the lowest score, never the answers
-- or the note) and got the to-do for anyone flagged on 3 days in 7, adults
-- included. Admins now choose where flags go in Administration > Club
-- options:
--
--   Adults:    the athlete's physios (default), the Child Safety Officer, or
--              both.
--   Under 18s: always the Child Safety Officer (Matt: "The CSO for under 18s
--              is critical"). A tick box, "Include under 18s", also sends a
--              child's flags to whoever gets adults' flags, so both get them
--              (off by default). It only adds someone when adults' flags go
--              to physios.
--
-- "The athlete's physios" are the physios placed in one of the athlete's
-- squads or teams, and the Head Physio, who looks after everyone: the same
-- people who look after the athlete's injuries (physio_looks_after). When no
-- physio who can act looks after an athlete whose flags should go to
-- physios (no physio in their squads or teams and no Head Physio, or the
-- physio is stood down or their check has lapsed), the flags go to the Child
-- Safety Officer instead, so nobody's flags go unseen.
--
-- Unchanged: what a flag shows, the 3-in-7 to-do, data consent for under 18s
-- (and logging each look at a child's flags), Daily check-ins switched off
-- hiding everything, and acting admins in an empty Child Safety Officer post.
-- Training load patterns stay with the Child Safety Officer.
--
-- Additive only: two new columns with defaults, new functions and replaced
-- functions with the same signatures. No rows are changed or removed.

begin;

alter table public.club_settings
  add column if not exists wellbeing_flags_adults text not null default 'physios',
  add column if not exists wellbeing_flags_include_under_18 boolean not null default false;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'club_settings_wellbeing_flags_adults_check') then
    alter table public.club_settings
      add constraint club_settings_wellbeing_flags_adults_check
      check (wellbeing_flags_adults in ('physios', 'cso', 'cso_and_physios'));
  end if;
end;
$$;

-- Where the club sends wellbeing flags:
-- {"adults": "physios" | "cso" | "cso_and_physios", "include_under_18": bool}.
-- Any signed-in member may ask; it says nothing about anyone.
create or replace function public.wellbeing_flag_routes()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'adults', coalesce((select s.wellbeing_flags_adults from public.club_settings s where s.id), 'physios'),
    'include_under_18', coalesce((select s.wellbeing_flags_include_under_18 from public.club_settings s where s.id), false)
  );
$$;

revoke execute on function public.wellbeing_flag_routes() from public, anon;
grant execute on function public.wellbeing_flag_routes() to authenticated;

-- Admins choose where flags go.
create or replace function public.admin_set_wellbeing_flag_routes(p_adults text, p_include_under_18 boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change club settings';
  end if;
  if p_adults is null or p_adults not in ('physios', 'cso', 'cso_and_physios') then
    raise exception 'Adults'' flags go to their physios, the Child Safety Officer, or both';
  end if;
  update public.club_settings
  set wellbeing_flags_adults = p_adults,
    wellbeing_flags_include_under_18 = coalesce(p_include_under_18, false)
  where id;
end;
$$;

revoke execute on function public.admin_set_wellbeing_flag_routes(text, boolean) from public, anon;
grant execute on function public.admin_set_wellbeing_flag_routes(text, boolean) to authenticated;

-- Whether any physio who can act looks after this athlete: one placed in the
-- athlete's squads or teams, or a Head Physio. The same people
-- physio_looks_after lets in, checked for everyone rather than the signed-in
-- member. Closed to everyone.
create or replace function public.athlete_has_physio(p_athlete_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles ph
    where ph.status = 'approved'
      and (ph.role = 'physio' or 'physio' = any (ph.extra_roles))
      and ph.stood_down_at is null
      and public.is_cleared(ph.id)
      and (
        ph.head_physio
        or exists (
          select 1 from public.team_members me
          join public.teams t on t.id = me.team_id
          join public.team_members a on a.team_id = me.team_id
          where me.profile_id = ph.id and me.team_role = 'physio' and not t.archived
            and a.profile_id = p_athlete_id and a.team_role = 'athlete'
        )
      )
  );
$$;

revoke execute on function public.athlete_has_physio(uuid) from public, anon, authenticated;

-- Whether this athlete's flags go to the signed-in member, by the club's
-- choice for the athlete's age. Closed to everyone; the functions below call
-- it.
create or replace function public.gets_wellbeing_flags_of(p_athlete_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_route text;
  v_routes jsonb := public.wellbeing_flag_routes();
begin
  v_route := v_routes ->> 'adults';
  -- A child's flags always go to the Child Safety Officer, and to the adults'
  -- physios as well when the club ticks Include under 18s.
  if public.athlete_is_minor(p_athlete_id) then
    v_route := case
      when (v_routes ->> 'include_under_18')::boolean and v_route <> 'cso' then 'cso_and_physios'
      else 'cso'
    end;
  end if;

  -- The athlete's physios, when the club sends flags to them.
  if v_route in ('physios', 'cso_and_physios') and public.physio_looks_after(p_athlete_id) then
    return true;
  end if;
  -- The Child Safety Officer: when the club sends flags to them, and for
  -- physios-only flags when no physio who can act looks after the athlete.
  return public.is_child_safety_officer()
    and (v_route <> 'physios' or not public.athlete_has_physio(p_athlete_id));
end;
$$;

revoke execute on function public.gets_wellbeing_flags_of(uuid) from public, anon, authenticated;

-- Whether the signed-in member is someone the club may send flags to: the
-- Child Safety Officer always, and physios when adults' flags go to them.
-- Closed to everyone.
create or replace function public.wellbeing_flag_recipient()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_approved() and (
    public.is_child_safety_officer()
    or (
      public.is_physio()
      and public.wellbeing_flag_routes() ->> 'adults' <> 'cso'
    )
  );
$$;

revoke execute on function public.wellbeing_flag_recipient() from public, anon, authenticated;

-- As in 20261023120000_wellbeing_flags.sql, for the flags that go to the
-- signed-in member. Each under 18 shown is still logged as a view of their
-- check-ins.
create or replace function public.wellbeing_flags(p_days int default 14)
returns table (
  athlete_id uuid,
  athlete_name text,
  day date,
  lowest_score smallint,
  flags_in_7_days int
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_athlete uuid;
begin
  if not public.wellbeing_flag_recipient() then
    raise exception 'Only the Child Safety Officer sees wellbeing flags, and physios if the club sends flags to them';
  end if;

  for v_athlete in
    select distinct f.athlete_id from public.wellbeing_flag_rows(p_days) f
    where public.gets_wellbeing_flags_of(f.athlete_id)
  loop
    perform public.write_record_access(v_athlete, 'check_ins', null);
  end loop;

  return query
    with mine as (
      select f.athlete_id, f.athlete_name, f.day, f.lowest_score
      from public.wellbeing_flag_rows(p_days) f
      where public.gets_wellbeing_flags_of(f.athlete_id)
    )
    select m.athlete_id, m.athlete_name, m.day, m.lowest_score,
      (select count(*)::int from public.wellbeing_flag_rows(7) w where w.athlete_id = m.athlete_id)
    from mine m
    order by m.day desc, m.athlete_name;
end;
$$;

revoke execute on function public.wellbeing_flags(int) from public, anon;
grant execute on function public.wellbeing_flags(int) to authenticated;

-- For the to-do list (in the app and in to-do notifications): how many of the
-- athletes whose flags go to the signed-in member were flagged on 3 or more
-- days in the last 7. Null for anyone the club doesn't send flags to, so the
-- app knows not to show wellbeing flags at all.
create or replace function public.wellbeing_flag_alerts()
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.wellbeing_flag_recipient() then (
      select count(*)::int from (
        select f.athlete_id from public.wellbeing_flag_rows(7) f
        group by f.athlete_id
        having count(*) >= 3
      ) repeated
      where public.gets_wellbeing_flags_of(repeated.athlete_id)
    )
  end;
$$;

revoke execute on function public.wellbeing_flag_alerts() from public, anon;
grant execute on function public.wellbeing_flag_alerts() to authenticated;

commit;
