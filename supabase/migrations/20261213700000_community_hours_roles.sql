-- Community hours: an admin chooses who they apply to (docs/specs/community-hours.md,
-- CH-22; Matt, 13 December 2026: "For community hours add an option for admin
-- to select who they apply to. Athletes, coaches, and/or managers.").
--
-- club_settings.community_hours_roles holds the roles that have community
-- hours: any of athlete, coach and manager, at least one. It starts as
-- athletes only, so nothing changes until an admin changes it.
--
-- A member has community hours when they hold one of the chosen roles: the
-- role itself, or a place in a current squad or team in that role (as
-- is_club_athlete does for athletes). Every rule about an athlete's hours then
-- applies to them: a target and extra hours, logging for committee approval,
-- signing up to opportunities, the admin's reminder and adjustments, and the
-- committee's and admins' list and report. Coaches and managers still see the
-- totals of only the athletes they coach or manage, never each other's.
--
-- Taking a role off keeps every log, sign-up, extra hour and adjustment of
-- the people in it; they no longer show or count until the role is chosen
-- again.
--
-- Additive only: one column with a default, two new functions, and existing
-- functions replaced with the same signatures. No existing row changes.

begin;

alter table public.club_settings
  add column if not exists community_hours_roles text[] not null default '{athlete}'::text[];

do $$ begin
  alter table public.club_settings add constraint club_settings_community_hours_roles_check
    check (
      cardinality(community_hours_roles) between 1 and 3
      and community_hours_roles <@ array['athlete', 'coach', 'manager']::text[]
    );
exception when duplicate_object then null; end $$;

-- The roles that have community hours, athletes only until an admin chooses.
create or replace function public.community_hours_roles()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.community_hours_roles from public.club_settings s limit 1), '{athlete}'::text[]);
$$;
revoke execute on function public.community_hours_roles() from public, anon, authenticated;

-- Whether a member has community hours: approved, and holding one of the
-- chosen roles, as a role or a place in a current squad or team.
create or replace function public.community_hours_member(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select ('athlete' = any (r.roles) and public.is_club_athlete(p_profile_id))
    or exists (
      select 1 from public.profiles p
      where p.id = p_profile_id
        and p.status = 'approved'
        and exists (
          select 1 from unnest(array['coach', 'manager']::text[]) want(role)
          where want.role = any (r.roles)
            and (
              p.role::text = want.role
              or want.role = any (p.extra_roles::text[])
              or exists (
                select 1 from public.team_members tm
                join public.teams t on t.id = tm.team_id
                where tm.profile_id = p.id and tm.team_role::text = want.role and not t.archived
              )
            )
        )
    )
  from (select public.community_hours_roles() as roles) r;
$$;
revoke execute on function public.community_hours_member(uuid) from public, anon, authenticated;

-- An admin chooses who community hours apply to: any of athletes, coaches
-- and managers, at least one.
create or replace function public.admin_set_community_hours_roles(p_roles text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_roles text[];
begin
  if not (public.is_admin() and public.community_hours_on()) then
    raise exception 'Only an admin chooses who community hours apply to.';
  end if;
  select coalesce(array_agg(x.role order by array_position(array['athlete', 'coach', 'manager'], x.role)), '{}')
  into v_roles
  from (select distinct btrim(lower(r)) as role from unnest(coalesce(p_roles, '{}')) r) x;
  if cardinality(v_roles) = 0 then
    raise exception 'Choose at least one: athletes, coaches or managers.';
  end if;
  if not v_roles <@ array['athlete', 'coach', 'manager']::text[] then
    raise exception 'Community hours apply to athletes, coaches or managers.';
  end if;
  update public.club_settings set community_hours_roles = v_roles where id;
end;
$$;
revoke execute on function public.admin_set_community_hours_roles(text[]) from public, anon;
grant execute on function public.admin_set_community_hours_roles(text[]) to authenticated;

-- ---------------------------------------------------------------------------
-- The functions that asked "is this an athlete?" now ask "does this member
-- have community hours?". Bodies as before otherwise.
-- ---------------------------------------------------------------------------

-- As in 20261211600000_community_hours.
create or replace function public.can_log_community_hours_for(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.community_hours_on()
    and public.community_hours_member(p_profile_id)
    and (p_profile_id = auth.uid() or public.community_hours_parent_of(p_profile_id));
$$;
revoke execute on function public.can_log_community_hours_for(uuid) from public, anon, authenticated;

-- As in 20261211600000_community_hours: every member with community hours for
-- the committee and admins; coaches and managers still see only the athletes
-- they coach or manage. Groups name the squads and teams in the chosen roles,
-- with the role when it isn't athlete, such as "Open A (coach)".
create or replace function public.community_hours_progress()
returns table (
  profile_id uuid,
  full_name text,
  is_child boolean,
  groups text,
  target_hours numeric,
  extra_hours numeric,
  approved_hours numeric,
  pending_hours numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, public.member_display_name(p.id), public.community_hours_child(p.id),
    (
      select string_agg(
        g.name || case when m.team_role::text = 'athlete' then '' else ' (' || m.team_role::text || ')' end,
        ', ' order by (m.team_role::text = 'athlete') desc, (g.kind = 'squad') desc, g.name)
      from public.team_members m
      join public.teams g on g.id = m.team_id and not g.archived
      where m.profile_id = p.id and m.team_role::text = any (public.community_hours_roles())
    ),
    s.target_hours, s.extra_hours, s.approved_hours, s.pending_hours
  from public.profiles p
  cross join lateral public.community_hours_totals(p.id, public.conduct_season()) s
  where public.community_hours_on()
    and public.community_hours_member(p.id)
    and (
      public.is_committee()
      or (public.is_club_athlete(p.id) and (public.coaches_athlete(p.id) or public.manages_athlete(p.id)))
    )
  order by public.member_display_name(p.id), p.id;
$$;
revoke execute on function public.community_hours_progress() from public, anon;
grant execute on function public.community_hours_progress() to authenticated;

-- As in 20261211600000_community_hours.
create or replace function public.admin_set_extra_community_hours(p_profile_id uuid, p_hours numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.is_admin() and public.community_hours_on()) then
    raise exception 'Only an admin sets extra community hours.';
  end if;
  if p_profile_id = auth.uid() then
    raise exception 'Another admin sets your own extra hours.';
  end if;
  if not public.community_hours_member(p_profile_id) then
    raise exception 'Extra hours are only for members community hours apply to.';
  end if;
  if p_hours is null or p_hours < 0 or p_hours > 500 or p_hours * 2 <> floor(p_hours * 2) then
    raise exception 'Enter extra hours in half hours, from 0 to 500.';
  end if;

  insert into public.community_hour_extras (profile_id, season, hours, set_by)
  values (p_profile_id, public.conduct_season(), p_hours, auth.uid())
  on conflict (profile_id, season) do update
    set hours = excluded.hours, set_by = excluded.set_by, set_at = now();
end;
$$;
revoke execute on function public.admin_set_extra_community_hours(uuid, numeric) from public, anon;
grant execute on function public.admin_set_extra_community_hours(uuid, numeric) to authenticated;

-- As in 20261212600000_community_hour_adjustments.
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
    and public.community_hours_member(p_profile_id);
$$;
revoke execute on function public.can_adjust_community_hours_of(uuid) from public, anon, authenticated;

-- As in 20261212600000_community_hour_adjustments.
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
  if not public.community_hours_member(p_profile_id) then
    raise exception 'Community hours don’t apply to this member.';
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

-- As in 20261212310000_community_hours_part_3.
create or replace function public.community_hours_left_to_log(p_profile_id uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.community_hours_member(p_profile_id)
    then greatest(0, s.target_hours + s.extra_hours - s.approved_hours - s.pending_hours)
    else 0 end
  from public.community_hours_totals(p_profile_id, public.conduct_season()) s;
$$;
revoke execute on function public.community_hours_left_to_log(uuid) from public, anon, authenticated;

-- As in 20261212310000_community_hours_part_3. "athletes" counts every member
-- with hours left to log; the name is kept for the app.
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
      where public.community_hours_member(p.id) and public.community_hours_left_to_log(p.id) > 0
    )
  ) end
  from (select public.community_hours_reminder_at() as id) a
  left join public.community_hour_reminders r on r.id = a.id;
$$;
revoke execute on function public.community_hours_reminder() from public, anon;
grant execute on function public.community_hours_reminder() to authenticated;

-- As in 20261212310000_community_hours_part_3.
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
    where public.community_hours_member(p.id) and public.community_hours_left_to_log(p.id) > 0
  ) then
    raise exception 'Nobody has hours left to log, so there’s nobody to remind.';
  end if;

  update public.community_hour_reminders set stopped_at = now()
  where season = public.conduct_season() and stopped_at is null;

  insert into public.community_hour_reminders (season, sent_by, ends_on)
  values (public.conduct_season(), auth.uid(), public.club_today() + p_days);
end;
$$;
revoke execute on function public.admin_send_community_hours_reminder(integer) from public, anon;
grant execute on function public.admin_send_community_hours_reminder(integer) to authenticated;

-- As in 20261212310000_community_hours_part_3, plus who community hours apply
-- to, for the screens' words and the admin's choice, and no athletes' totals
-- for coaches and managers while athletes aren't chosen.
create or replace function public.community_hours_home()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when h.home is null then null
    else h.home || jsonb_build_object(
      'applies_to', to_jsonb(public.community_hours_roles()),
      -- Coaches and managers have no athletes' totals to see while athletes
      -- have no community hours.
      'sees_athletes', coalesce((h.home ->> 'sees_athletes')::boolean, false)
        and (public.is_committee() or 'athlete' = any (public.community_hours_roles())),
      'reminders', coalesce((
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

-- As in 20261122300000_club_time_zone, with who community hours apply to in
-- the features the app reads, so its screens and route guards know without
-- another call. Not stored in club_settings.features: nothing saves it back.
create or replace function public.club_profile()
returns table (
  club_name text,
  short_name text,
  background_colour text,
  text_colour text,
  hero_colour text,
  logo_path text,
  features jsonb,
  updated_at timestamptz,
  timezone text
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.club_name, s.short_name, s.background_colour, s.text_colour, s.hero_colour,
         s.logo_path,
         public.member_features() || jsonb_build_object('communityHoursRoles', to_jsonb(public.community_hours_roles())),
         s.updated_at, public.club_timezone()
  from public.club_settings s;
$$;
revoke execute on function public.club_profile() from public, anon;
grant execute on function public.club_profile() to authenticated;

commit;
