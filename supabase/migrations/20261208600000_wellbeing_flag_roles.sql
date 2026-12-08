-- Adults' wellbeing flags go to the roles the club picks (Matt, 8 December
-- 2026: "Instead of the adults wellbeing flags going to either Physio or
-- child safety officers, make it a drop-down of roles").
--
-- Until now an admin chose one of three for adults' flags (a check-in scoring
-- 2 or less: the day and the lowest score, never the answers or the note):
-- their physios, the Child Safety Officer, or both. Now the admin picks any
-- number of these in Administration > Club options:
--
--   physios             the physios in the athlete's squads and teams, and
--                       the Head Physio (as before)
--   cso                 the Child Safety Officer (as before)
--   head_coach          the head coaches of the athlete's current team
--   manager             the managers of the athlete's current team
--   complaints_manager  the Complaints Manager
--   committee_member    one committee member the admin names
--   admins              the admins
--
-- Everyone chosen must be able to act: approved, not stood down, 18 or over,
-- with a current check (or exemption or application), as for the
-- safeguarding posts. When nobody chosen can act for an athlete (say the
-- athlete is in no team, or the named committee member has left), the flags
-- go to the Child Safety Officer, as they did for physios. A parent never
-- gets their own child's flags (#367), and nobody gets their own.
--
-- Under 18s: unchanged, always the Child Safety Officer. "Include under 18s"
-- also sends a child's flags to the roles chosen for adults, except the team
-- manager and the named committee member, who never read a child's
-- check-ins. A child shows only once a parent has given consent for
-- check-ins, as before (wellbeing_flag_rows).
--
-- Training load patterns are unchanged (Child Safety Officer only).
--
-- Additive only: two new columns (the old wellbeing_flags_adults is kept and
-- still written, for apps that haven't updated), new functions, and replaced
-- functions with the same signatures. The new column is filled from the old
-- one for the club's settings row, so each club keeps the routes it chose.
-- No existing value is changed or removed.

begin;

alter table public.club_settings
  add column if not exists wellbeing_flags_adult_roles text[] not null default array['physios'],
  add column if not exists wellbeing_flags_committee_member uuid
    references public.profiles (id) on delete set null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'club_settings_wellbeing_flags_adult_roles_check') then
    alter table public.club_settings
      add constraint club_settings_wellbeing_flags_adult_roles_check
      check (
        cardinality(wellbeing_flags_adult_roles) > 0
        and wellbeing_flags_adult_roles <@ array[
          'physios', 'cso', 'head_coach', 'manager', 'complaints_manager', 'committee_member', 'admins'
        ]
      );
  end if;
end;
$$;

-- Each club keeps what it chose: the new list is filled from the old choice.
-- Only the new column is written; the old one stays as it was.
update public.club_settings
set wellbeing_flags_adult_roles = case wellbeing_flags_adults
    when 'cso' then array['cso']
    when 'cso_and_physios' then array['physios', 'cso']
    else array['physios']
  end
where id and wellbeing_flags_adult_roles = array['physios'];

-- The roles adults' flags can go to, in the order the app lists them.
create or replace function public.wellbeing_flag_role_names()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['physios', 'cso', 'head_coach', 'manager', 'complaints_manager', 'committee_member', 'admins'];
$$;

revoke execute on function public.wellbeing_flag_role_names() from public, anon, authenticated;

-- Where the club sends wellbeing flags:
-- {"adult_roles": [...], "committee_member": uuid | null,
--  "include_under_18": bool, "adults": "physios" | "cso" | "cso_and_physios"}.
-- "adults" is the nearest of the old three choices, for apps that haven't
-- updated. Any signed-in member may ask.
create or replace function public.wellbeing_flag_routes()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with s as (
    select coalesce((select c.wellbeing_flags_adult_roles from public.club_settings c where c.id), array['physios']) as roles,
      (select c.wellbeing_flags_committee_member from public.club_settings c where c.id) as committee_member,
      coalesce((select c.wellbeing_flags_include_under_18 from public.club_settings c where c.id), false) as include_under_18
  )
  select jsonb_build_object(
    'adult_roles', to_jsonb(s.roles),
    'committee_member', s.committee_member,
    'include_under_18', s.include_under_18,
    'adults', case
      when 'cso' = any (s.roles) and 'physios' = any (s.roles) then 'cso_and_physios'
      when 'cso' = any (s.roles) then 'cso'
      else 'physios'
    end
  )
  from s;
$$;

revoke execute on function public.wellbeing_flag_routes() from public, anon;
grant execute on function public.wellbeing_flag_routes() to authenticated;

-- Whether a member can be named to get adults' flags as the committee
-- member: an approved committee member who could hold a safeguarding post
-- (18 or over, not stood down, with a check). Closed to everyone.
create or replace function public.can_get_flags_as_committee(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_profile_id is not null
    and exists (
      select 1 from public.profiles p
      where p.id = p_profile_id
        and 'committee' = any (public.roles_of(p.role, p.extra_roles))
    )
    and public.can_be_safeguarding_contact(p_profile_id);
$$;

revoke execute on function public.can_get_flags_as_committee(uuid) from public, anon, authenticated;

-- The committee members an admin can name, with whether each can act now.
create or replace function public.wellbeing_flag_committee_choices()
returns table (id uuid, full_name text, can_act boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change club settings';
  end if;
  return query
    select p.id, coalesce(nullif(trim(p.preferred_name), ''), p.full_name), public.can_get_flags_as_committee(p.id)
    from public.profiles p
    where p.status = 'approved'
      and 'committee' = any (public.roles_of(p.role, p.extra_roles))
    order by 2;
end;
$$;

revoke execute on function public.wellbeing_flag_committee_choices() from public, anon;
grant execute on function public.wellbeing_flag_committee_choices() to authenticated;

-- Admins choose who gets adults' flags, the committee member when that role
-- is chosen, and whether under 18s' flags go to them as well.
create or replace function public.admin_set_wellbeing_flags(
  p_adult_roles text[],
  p_committee_member uuid,
  p_include_under_18 boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_roles text[];
begin
  if not public.is_admin() then
    raise exception 'Only admins can change club settings';
  end if;
  -- In the app's order, once each.
  v_roles := array(
    select r from unnest(public.wellbeing_flag_role_names()) with ordinality as n(r, i)
    where r = any (coalesce(p_adult_roles, '{}'))
    order by i
  );
  if cardinality(v_roles) = 0 then
    raise exception 'Choose at least one role to get adults'' flags';
  end if;
  if exists (select 1 from unnest(p_adult_roles) r where not r = any (public.wellbeing_flag_role_names())) then
    raise exception 'That isn''t a role adults'' flags can go to';
  end if;
  if 'committee_member' = any (v_roles) then
    if p_committee_member is null then
      raise exception 'Name the committee member who gets adults'' flags';
    end if;
    if not exists (
      select 1 from public.profiles p
      where p.id = p_committee_member and p.status = 'approved'
        and 'committee' = any (public.roles_of(p.role, p.extra_roles))
    ) then
      raise exception 'Only a committee member can be named to get adults'' flags';
    end if;
  end if;

  update public.club_settings
  set wellbeing_flags_adult_roles = v_roles,
    wellbeing_flags_committee_member = case when 'committee_member' = any (v_roles) then p_committee_member end,
    wellbeing_flags_include_under_18 = coalesce(p_include_under_18, false),
    -- The nearest old choice, for apps that haven't updated.
    wellbeing_flags_adults = case
      when 'cso' = any (v_roles) and 'physios' = any (v_roles) then 'cso_and_physios'
      when 'cso' = any (v_roles) then 'cso'
      else 'physios'
    end
  where id;
end;
$$;

revoke execute on function public.admin_set_wellbeing_flags(text[], uuid, boolean) from public, anon;
grant execute on function public.admin_set_wellbeing_flags(text[], uuid, boolean) to authenticated;

-- The old setter, for apps that haven't updated: their three choices set
-- physios and the Child Safety Officer, and keep any other role chosen.
create or replace function public.admin_set_wellbeing_flag_routes(p_adults text, p_include_under_18 boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_others text[];
  v_committee uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change club settings';
  end if;
  if p_adults is null or p_adults not in ('physios', 'cso', 'cso_and_physios') then
    raise exception 'Adults'' flags go to their physios, the Child Safety Officer, or both';
  end if;
  select array(select r from unnest(s.wellbeing_flags_adult_roles) r where r not in ('physios', 'cso')),
    s.wellbeing_flags_committee_member
  into v_others, v_committee
  from public.club_settings s where s.id;
  perform public.admin_set_wellbeing_flags(
    case p_adults
      when 'physios' then array['physios']
      when 'cso' then array['cso']
      else array['physios', 'cso']
    end || coalesce(v_others, '{}'),
    v_committee,
    p_include_under_18
  );
end;
$$;

revoke execute on function public.admin_set_wellbeing_flag_routes(text, boolean) from public, anon;
grant execute on function public.admin_set_wellbeing_flag_routes(text, boolean) to authenticated;

-- The staff of one role in the athlete's current team who can act, leaving
-- out the athlete's own parents: head coaches (p_role 'head_coach') or
-- managers ('manager'). Closed to everyone.
create or replace function public.athlete_team_staff_ids(p_athlete_id uuid, p_role text)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select distinct me.profile_id
  from public.team_members a
  join public.teams t on t.id = a.team_id and t.kind = 'team' and not t.archived
  join public.team_members me on me.team_id = a.team_id
  where a.profile_id = p_athlete_id and a.team_role = 'athlete'
    and case p_role
      when 'head_coach' then me.team_role = 'coach' and me.coach_title = 'head_coach'
      when 'manager' then me.team_role = 'manager'
      else false
    end
    and public.can_be_safeguarding_contact(me.profile_id)
    and not public.is_guardian_of(me.profile_id, p_athlete_id);
$$;

revoke execute on function public.athlete_team_staff_ids(uuid, text) from public, anon, authenticated;

-- Everyone this athlete's flags go to, by the club's choice for the
-- athlete's age, leaving out the athlete and the athlete's parents. Closed
-- to everyone.
create or replace function public.wellbeing_flag_people(p_athlete_id uuid)
returns setof uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_routes jsonb := public.wellbeing_flag_routes();
  v_roles text[] := array(select jsonb_array_elements_text(v_routes -> 'adult_roles'));
  v_committee uuid := (v_routes ->> 'committee_member')::uuid;
  v_officer boolean;
  v_people uuid[] := '{}';
begin
  if public.athlete_is_minor(p_athlete_id) then
    -- A child's flags always go to the Child Safety Officer, and with Include
    -- under 18s ticked to the roles chosen for adults as well, but never to
    -- the team manager or the named committee member.
    v_officer := true;
    v_roles := case
      when (v_routes ->> 'include_under_18')::boolean then
        array(select r from unnest(v_roles) r where r not in ('manager', 'committee_member'))
      else '{}'
    end;
  else
    v_officer := 'cso' = any (v_roles);
  end if;

  if 'physios' = any (v_roles) then
    v_people := v_people || array(select public.athlete_physio_ids(p_athlete_id));
  end if;
  if 'head_coach' = any (v_roles) then
    v_people := v_people || array(select public.athlete_team_staff_ids(p_athlete_id, 'head_coach'));
  end if;
  if 'manager' = any (v_roles) then
    v_people := v_people || array(select public.athlete_team_staff_ids(p_athlete_id, 'manager'));
  end if;
  if 'complaints_manager' = any (v_roles) then
    v_people := v_people || array(
      select p.id from public.profiles p
      where public.in_safeguarding_post('complaints_manager', p.id)
        and not public.is_guardian_of(p.id, p_athlete_id)
    );
  end if;
  if 'committee_member' = any (v_roles)
    and public.can_get_flags_as_committee(v_committee)
    and not public.is_guardian_of(v_committee, p_athlete_id) then
    v_people := v_people || v_committee;
  end if;
  if 'admins' = any (v_roles) then
    v_people := v_people || array(
      select p.id from public.profiles p
      where 'admin' = any (public.roles_of(p.role, p.extra_roles))
        and public.can_be_safeguarding_contact(p.id)
        and not public.is_guardian_of(p.id, p_athlete_id)
    );
  end if;
  v_people := array(select distinct x from unnest(v_people) x where x <> p_athlete_id);

  -- The Child Safety Officer: when the club sends flags to them, and when
  -- nobody chosen can act for this athlete. Then the Complaints Managers,
  -- then admins with a check: the first who aren't the athlete's parents
  -- (#367).
  if v_officer or cardinality(v_people) = 0 then
    v_people := v_people || array(
      select p.id from public.profiles p
      where public.in_safeguarding_post('child_safety_officer', p.id)
        and not public.is_guardian_of(p.id, p_athlete_id)
        and p.id <> p_athlete_id
    );
    if not exists (
      select 1 from public.profiles p
      where public.in_safeguarding_post('child_safety_officer', p.id)
        and not public.is_guardian_of(p.id, p_athlete_id)
        and p.id <> p_athlete_id
    ) then
      v_people := v_people || array(
        select p.id from public.profiles p
        where public.in_safeguarding_post('complaints_manager', p.id)
          and not public.is_guardian_of(p.id, p_athlete_id)
          and p.id <> p_athlete_id
      );
      if not exists (
        select 1 from public.profiles p
        where public.in_safeguarding_post('complaints_manager', p.id)
          and not public.is_guardian_of(p.id, p_athlete_id)
          and p.id <> p_athlete_id
      ) then
        v_people := v_people || array(
          select p.id from public.profiles p
          where 'admin' = any (public.roles_of(p.role, p.extra_roles))
            and public.can_be_safeguarding_contact(p.id)
            and not public.is_guardian_of(p.id, p_athlete_id)
            and p.id <> p_athlete_id
        );
      end if;
    end if;
  end if;

  return query select distinct unnest(v_people);
end;
$$;

revoke execute on function public.wellbeing_flag_people(uuid) from public, anon, authenticated;

-- Whether the club may send the signed-in member flags: the Child Safety
-- Officer, physios when physios are chosen, and anyone who has a flagged
-- athlete's flags now (a head coach, manager, Complaints Manager, the named
-- committee member or an admin, when chosen or standing in). Closed to
-- everyone.
create or replace function public.wellbeing_flag_recipient()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_approved() and (
    public.is_child_safety_officer()
    or (public.is_physio() and (public.wellbeing_flag_routes() -> 'adult_roles') ? 'physios')
    or exists (select 1 from public.my_flagged_athletes(14))
  );
$$;

revoke execute on function public.wellbeing_flag_recipient() from public, anon, authenticated;

commit;
