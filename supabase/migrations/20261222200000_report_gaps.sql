-- What the admin reports left out (review of the admin reports, Matt, 22
-- December 2026: "Go on all"):
--
--  1. Whoever holds a safeguarding post (Child Safety Officer, Complaints
--     Manager, Working With Children Check Officer) needs a current check
--     (SG-1), but a parent, athlete or guest in a post was in neither the
--     admins' to-do nor the checks report, so a card about to run out was
--     missed until the post stopped working.
--  2. The code of conduct has a report: this season's members, and who
--     accepted in each earlier season.
--  3. Each club sets the month its season starts, for "This season" in the
--     reports. It was always 1 May.
--
-- Adds one column with a default and changes no rows. Safe to run again.

-- ---------------------------------------------------------------------------
-- 1. Safeguarding posts and checks
-- ---------------------------------------------------------------------------

-- Who holds each post, able to act in it or not, for those who read the
-- checks report.
create or replace function public.safeguarding_post_members()
returns table (profile_id uuid, post text)
language sql
stable
security definer
set search_path = ''
as $$
  select h.profile_id, h.post
  from public.safeguarding_post_holders h
  where public.can_read_checks_report()
  order by h.profile_id, h.post;
$$;

revoke execute on function public.safeguarding_post_members() from public, anon;
grant execute on function public.safeguarding_post_members() to authenticated;

-- As in 20261214400000, with the people in posts.
CREATE OR REPLACE FUNCTION public.admin_safety_todos()
 RETURNS TABLE(wwcc_missing integer, wwcc_expiring integer, minors_without_guardian integer, turning_18 integer, exemptions_ending integer, athletes_without_date_of_birth integer, wwcc_to_validate integer, wwcc_to_link integer, notices_to_report integer, wwc_officer_missing integer, wwcc_people integer, child_safety_officer_missing integer, complaints_manager_missing integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with members as (
    select p.*, public.roles_of(p.role, p.extra_roles) as roles,
      -- A temporary helper needs a check only while helping: not before
      -- their first day, nor after their last.
      -- Whoever holds a safeguarding post needs one too, whatever their role
      -- and even when excused from it as a committee member (SG-1).
      (public.needs_wwcc(public.roles_of(p.role, p.extra_roles), p.wwcc_exempt_reason)
        or exists (select 1 from public.safeguarding_post_holders h where h.profile_id = p.id))
        and not (p.role = 'volunteer'
          and (p.volunteer_until < public.club_today() or p.volunteer_from > public.club_today()))
        -- The admin's own check is for another admin to record, validate and
        -- register: they get "Add your Working With Children Check" instead.
        and p.id is distinct from auth.uid() as needs_check
    from public.profiles p
    where p.status = 'approved' and public.is_admin()
  )
  select
    count(*) filter (
      where m.needs_check and not public.is_cleared(m.id)
    )::int,
    count(*) filter (
      where m.needs_check
        and public.has_current_wwcc(m.id)
        and m.wwcc_expires_on < public.club_today() + 60
        and not (m.role = 'volunteer' and m.wwcc_expires_on >= m.volunteer_until)
    )::int,
    -- Locked: under 18 with no approved, verified parent or guardian linked.
    count(*) filter (
      where 'athlete' = any (m.roles) and public.is_minor(m.date_of_birth, m.under_17)
        and public.lacks_verified_guardian(m.id)
    )::int,
    count(*) filter (
      where 'athlete' = any (m.roles) and m.date_of_birth is not null
        and public.is_minor(m.date_of_birth, m.under_17)
        and m.date_of_birth <= public.club_today() - interval '18 years' + interval '30 days'
    )::int,
    count(*) filter (
      where m.needs_check
        and not public.has_current_wwcc(m.id)
        and exists (
          select 1 from public.volunteer_exemption_state(m.id) s
          where s.valid and s.ends_on < public.club_today() + 60
            and s.basis not in ('short_term_visitor', 'national_event')
            and not (m.role = 'volunteer' and s.ends_on > m.volunteer_until)
        )
    )::int,
    count(*) filter (
      where 'athlete' = any (m.roles) and m.date_of_birth is null
    )::int,
    count(*) filter (
      where m.needs_check
        and public.has_current_wwcc(m.id)
        and (m.wwcc_validated_at is null or m.wwcc_validated_at < now() - interval '1 year')
    )::int,
    count(*) filter (
      where m.needs_check
        and public.has_current_wwcc(m.id)
        and m.wwcc_unit_linked_at is null
    )::int,
    (select count(*) from public.screening_notices n
     where n.kind in ('interim_negative_notice', 'negative_notice', 'interstate_decision', 'card_cancelled')
       and n.governing_body_told_on is null and public.is_admin())::int,
    (select count(*) from (select 1) one
     where public.is_admin() and not exists (
       select 1 from public.safeguarding_post_holders h where h.post = 'wwc_officer'))::int,
    -- Members behind wwcc_missing, wwcc_expiring, wwcc_to_validate or
    -- wwcc_to_link, each counted once. Keep these in step with those counts.
    count(*) filter (
      where m.needs_check and (
        not public.is_cleared(m.id)
        or (public.has_current_wwcc(m.id) and (
          (m.wwcc_expires_on < public.club_today() + 60
            and not (m.role = 'volunteer' and m.wwcc_expires_on >= m.volunteer_until))
          or m.wwcc_validated_at is null
          or m.wwcc_validated_at < now() - interval '1 year'
          or m.wwcc_unit_linked_at is null))
      )
    )::int,
    (select count(*) from (select 1) one
     where public.is_admin() and not public.safeguarding_post_filled('child_safety_officer'))::int,
    (select count(*) from (select 1) one
     where public.is_admin() and not public.safeguarding_post_filled('complaints_manager'))::int
  from members m;
$function$;

-- As in 20261207100000, with the people in posts for an officer who reads no
-- other report.
create or replace function public.checks_report_members()
returns setof public.profiles
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.report_members() where public.can_read_reports()
  union all
  select (jsonb_populate_record(
    null::public.profiles,
    to_jsonb(p) - array['email', 'playhq_email', 'guardian_email', 'verification_note',
                        'rejection_reason', 'declared_date_of_birth', 'declared_wwcc_number']
  )).*
  from public.profiles p
  where p.status = 'approved'
    and not public.can_read_reports()
    and public.can_keep_wwcc_records()
    and (public.roles_of(p.role, p.extra_roles)
        && array['admin', 'committee', 'coach', 'manager', 'physio', 'statistician', 'volunteer']::public.app_role[]
      or exists (select 1 from public.safeguarding_post_holders h where h.profile_id = p.id));
$$;

-- The AI connector's checks count the same people. As in 20261208400000.
create or replace function public.agent_needs_check(p_profile public.profiles)
returns boolean
language sql
stable
set search_path = ''
as $$
  select public.roles_of(p_profile.role, p_profile.extra_roles)
    && array['coach', 'manager', 'physio', 'committee', 'statistician', 'admin']::public.app_role[]
    or exists (select 1 from public.safeguarding_post_holders h where h.profile_id = p_profile.id);
$$;

create or replace function public.agent_check_status(p_profile public.profiles, p_days integer)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when coalesce(trim(p_profile.wwcc_exempt_reason), '') <> ''
      and not exists (select 1 from public.safeguarding_post_holders h where h.profile_id = p_profile.id)
      then 'exempt'
    when coalesce(trim(p_profile.wwcc_number), '') = '' then
      case when public.wwcc_application_valid(p_profile.id) then 'application in progress' else 'missing' end
    when p_profile.wwcc_expires_on is null then 'no expiry date recorded'
    when p_profile.wwcc_expires_on < public.club_today() then
      case when public.wwcc_application_valid(p_profile.id) then 'application in progress' else 'lapsed' end
    when p_profile.wwcc_expires_on <= public.club_today() + p_days then 'lapsing'
    else 'current'
  end;
$$;

-- ---------------------------------------------------------------------------
-- 2. The code of conduct report
-- ---------------------------------------------------------------------------

-- The seasons with a report: this one and any with an acceptance, newest first.
create or replace function public.admin_conduct_seasons()
returns setof integer
language sql
stable
security definer
set search_path = ''
as $$
  select s from (
    select public.conduct_season() as s
    union
    select a.season from public.conduct_acceptances a
  ) x
  where public.is_admin()
  order by s desc;
$$;

revoke execute on function public.admin_conduct_seasons() from public, anon;
grant execute on function public.admin_conduct_seasons() to authenticated;

-- One season's code of conduct: this season, everyone asked and whether they
-- have accepted; an earlier one, who accepted (who was asked then isn't kept).
create or replace function public.admin_conduct_report(p_season integer)
returns table (
  profile_id uuid,
  full_name text,
  role text,
  under_18 boolean,
  accepted_at timestamptz,
  accepted_by_name text,
  accepted_for_child boolean,
  policy_version text,
  waiting_for_guardian boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, public.member_display_name(p.id), p.role::text,
    public.is_minor(p.date_of_birth, p.under_17),
    a.accepted_at, a.accepted_by_name, coalesce(a.accepted_as = 'guardian', false), a.policy_version,
    a.accepted_at is null and public.conduct_by_guardian(p.id) and not exists (
      select 1
      from public.guardianships g
      join public.profiles gp on gp.id = g.guardian_id
      where g.athlete_id = p.id and gp.verified_at is not null
    )
  from public.profiles p
  left join public.conduct_acceptances a on a.profile_id = p.id and a.season = p_season
  where public.is_admin()
    and (a.id is not null or (p_season = public.conduct_season() and public.conduct_required(p.id)))
  order by a.accepted_at is not null, 2;
$$;

revoke execute on function public.admin_conduct_report(integer) from public, anon;
grant execute on function public.admin_conduct_report(integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. The month the season starts
-- ---------------------------------------------------------------------------

alter table public.club_settings
  add column if not exists season_start_month smallint not null default 5
  constraint club_settings_season_start_month_is_a_month check (season_start_month between 1 and 12);

create or replace function public.club_season_start_month()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.season_start_month from public.club_settings s where s.id), 5)::int;
$$;

revoke execute on function public.club_season_start_month() from public, anon;
grant execute on function public.club_season_start_month() to authenticated;

create or replace function public.admin_set_season_start_month(p_month integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change club settings';
  end if;
  if p_month is null or p_month not between 1 and 12 then
    raise exception 'Choose the month the season starts';
  end if;
  update public.club_settings set season_start_month = p_month, updated_at = now() where id;
  return p_month;
end;
$$;

revoke execute on function public.admin_set_season_start_month(integer) from public, anon;
grant execute on function public.admin_set_season_start_month(integer) to authenticated;
