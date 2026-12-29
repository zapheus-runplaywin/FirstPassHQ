-- Selector mode: a guest selector uses one of the club's tablets for one
-- round, with no account of their own (Matt, 29 December 2026;
-- docs/specs/selections.md, SEL-37 to SEL-39).
--
-- An admin starts it and is signed out of the tablet, so no Supabase sign-in
-- is left on it. The tablet holds a random token instead, of which only the
-- hash is kept here. selector_mode_call() is the one function a signed-out
-- visitor may run, and the only thing it answers to is that token. It opens
-- one round, as that guest, through a fixed list of the functions a selector
-- uses, so every rule those functions check (the panel, a current check,
-- never their own child, the record of who looked) is the same as on a phone.
--
-- Additive: one table, one nullable column, new functions, and the function
-- behind admin_save_member again so a guest with no account can be saved.

create table if not exists public.selector_tablets (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.selection_rounds (id) on delete cascade,
  selector_id uuid references public.profiles (id) on delete set null,
  selector_name text not null,
  -- SHA-256 of the token the tablet holds: 244 random bits, so no salt.
  token_hash text not null unique,
  -- bcrypt, chosen by the guest on the tablet and cleared when it ends.
  pin_hash text,
  wrong_tries smallint not null default 0,
  -- Null until the PIN is entered, and again when the screen locks.
  open_since timestamptz,
  last_used_at timestamptz,
  started_by uuid references public.profiles (id) on delete set null,
  started_by_name text not null,
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  ended_at timestamptz,
  ended_how text check (ended_how in ('logged_out', 'admin', 'time', 'tries', 'replaced', 'not_selector')),
  check ((ended_at is null) = (ended_how is null))
);
create index if not exists selector_tablets_round on public.selector_tablets (round_id);
create index if not exists selector_tablets_selector on public.selector_tablets (selector_id);
create index if not exists selector_tablets_started_by on public.selector_tablets (started_by);

-- Which tablet a summary was signed on; null for one signed in the member's own app.
alter table public.assessment_summaries
  add column if not exists signed_tablet_id uuid references public.selector_tablets (id) on delete set null;
create index if not exists assessment_summaries_signed_tablet
  on public.assessment_summaries (signed_tablet_id) where signed_tablet_id is not null;

-- A summary reopened is no longer signed on that tablet.
create or replace function public.forget_signed_tablet()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.signed_at is null then
    new.signed_tablet_id := null;
  end if;
  return new;
end;
$$;
revoke execute on function public.forget_signed_tablet() from public, anon, authenticated;
drop trigger if exists forget_signed_tablet on public.assessment_summaries;
create trigger forget_signed_tablet before update on public.assessment_summaries
  for each row execute function public.forget_signed_tablet();

alter table public.selector_tablets enable row level security;
-- Shut to AI assistants, like every table (AI-1).
drop policy if exists "no AI assistant sign-ins" on public.selector_tablets;
create policy "no AI assistant sign-ins" on public.selector_tablets
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
-- Reached only through the functions below.
revoke all on table public.selector_tablets from public, anon, authenticated;
grant all on table public.selector_tablets to service_role;

-- ---------------------------------------------------------------------------
-- A guest with no account
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_save_member_before_own_record(p_profile_id uuid, p_role app_role, p_status member_status, p_teams jsonb DEFAULT '[]'::jsonb, p_under_17 boolean DEFAULT false, p_guardian_ids uuid[] DEFAULT '{}'::uuid[], p_rejection_reason rejection_reason DEFAULT NULL::rejection_reason, p_extra_roles app_role[] DEFAULT '{}'::app_role[], p_guardian_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_roles public.app_role[] := public.roles_of(p_role, coalesce(p_extra_roles, '{}'));
  v_extra public.app_role[];
  v_default_team_role public.team_role;
  v_placements jsonb;
  v_date_of_birth date;
  v_under_17 boolean;
  v_problem text;
  v_guardian_ids uuid[] := coalesce(p_guardian_ids, '{}');
  v_was_committee boolean;
  v_was_admin boolean;
  v_was_statistician boolean;
  v_was_guardian boolean;
  v_verified boolean;
  v_current_guardians uuid[];
  v_new_guardians uuid[];
  v_exempt_reason text;
  v_volunteer public.profiles;
  v_teams jsonb;
  v_followed uuid[] := '{}';
  v_was_approved boolean;
  v_declared_date_of_birth date;
  v_no_sign_in boolean;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change members';
  end if;
  if p_status = 'approved' and not exists (
    select 1 from public.profiles where id = p_profile_id and nullif(trim(full_name), '') is not null
  ) then
    raise exception 'They have no name yet. Ask them to add their name before approving them';
  end if;
  v_extra := v_roles[2:];
  select
    date_of_birth,
    status = 'approved' and 'committee' = any (public.roles_of(role, extra_roles)),
    status = 'approved' and 'admin' = any (public.roles_of(role, extra_roles)),
    status = 'approved' and 'statistician' = any (public.roles_of(role, extra_roles)),
    status = 'approved' and 'guardian' = any (public.roles_of(role, extra_roles)),
    verified_at is not null,
    wwcc_exempt_reason,
    status = 'approved',
    declared_date_of_birth,
    no_sign_in
  into v_date_of_birth, v_was_committee, v_was_admin, v_was_statistician, v_was_guardian, v_verified, v_exempt_reason,
    v_was_approved, v_declared_date_of_birth, v_no_sign_in
  from public.profiles where id = p_profile_id;
  -- Nobody under 13 joins this year (Matt, 18 November 2026), whichever date
  -- says so: the one the admin checked or the one given at join. Members
  -- already approved keep their approval, but their app is locked until they
  -- turn 13 (is_locked_child, 14 December 2026). A child who never signs in
  -- (added by admin_add_no_app_child) may be under 13 (19 November 2026).
  if p_status = 'approved' and not coalesce(v_was_approved, false)
     and not coalesce(v_no_sign_in, false)
     and (public.is_under_13(v_date_of_birth) or public.is_under_13(v_declared_date_of_birth)) then
    raise exception 'They''re under 13. FirstPass HQ is for members aged 13 and over, so decline their request';
  end if;
  v_under_17 := 'athlete' = any (v_roles) and public.is_minor(v_date_of_birth, p_under_17);

  -- Admins don't change their own roles or approval: another admin does
  -- (Matt, 1 December 2026). Picking which role they hold shows first (the
  -- main role) is still theirs. As the admin saving is always an admin and
  -- can't take that away from themselves, the club always keeps one admin.
  if p_profile_id = auth.uid() then
    if p_status is distinct from 'approved'
       or not exists (
         select 1 from public.profiles me
         where me.id = auth.uid() and me.status = 'approved'
           and (select array_agg(distinct x order by x) from unnest(public.roles_of(me.role, me.extra_roles)) as x)
             = (select array_agg(distinct x order by x) from unnest(v_roles) as x)
       ) then
      raise exception 'Another admin needs to change your roles';
    end if;
  end if;
  -- Someone with no account stays what they were added as: a child is an
  -- athlete, and a guest selector (admin_add_guest_selector) is a guest.
  if coalesce(v_no_sign_in, false) and exists (
    select 1 from public.profiles p where p.id = p_profile_id and p.role = 'guest' and p.requested_role is distinct from 'athlete'
  ) then
    if v_roles <> array['guest']::public.app_role[] then
      raise exception 'A guest with no account can only be a guest';
    end if;
  elsif coalesce(v_no_sign_in, false) and v_roles <> array['athlete']::public.app_role[] then
    raise exception 'A child who doesn''t use the app can only be an athlete';
  end if;
  v_problem := public.role_combination_problem(v_roles, v_date_of_birth, p_under_17);
  if v_problem is not null then
    raise exception '%', v_problem;
  end if;
  if jsonb_typeof(p_teams) <> 'array' then
    raise exception 'p_teams must be a JSON array';
  end if;
  if cardinality(v_guardian_ids) > 0 and not v_under_17 then
    raise exception 'Only athletes under 18 have guardians';
  end if;
  if p_profile_id = any (v_guardian_ids) then
    raise exception 'A member cannot be their own guardian';
  end if;
  if exists (
    select 1 from unnest(v_guardian_ids) as g (id)
    where not exists (
      select 1 from public.profiles p
      where p.id = g.id and p.status = 'approved'
        and (p.role = 'guardian' or 'guardian' = any (p.extra_roles))
    )
  ) then
    raise exception 'Guardians must be approved members with the Guardian role';
  end if;
  -- Links that already exist are kept; new ones need a verified guardian.
  if exists (
    select 1 from unnest(v_guardian_ids) as g (id)
    join public.profiles p on p.id = g.id
    where p.verified_at is null
      and not exists (
        select 1 from public.guardianships l
        where l.guardian_id = g.id and l.athlete_id = p_profile_id
      )
  ) then
    raise exception 'Verify a guardian (code in person, or checked against PlayHQ) before linking them to a child';
  end if;
  -- Whether an athlete is a child is never guessed: approving one needs the
  -- date of birth an admin has checked.
  if p_status = 'approved' and 'athlete' = any (v_roles) and v_date_of_birth is null then
    raise exception 'Add their date of birth, checked against PlayHQ or ID, before approving an athlete';
  end if;
  -- Guests get no child-safety protections (no guardian link, copies or
  -- consents), so the Guest role is for adults (Matt, 19 October 2026).
  if p_status = 'approved' and 'guest' = any (v_roles) then
    if v_date_of_birth is null then
      raise exception 'Add their date of birth, checked against PlayHQ or ID, before approving a guest';
    end if;
    if public.is_minor(v_date_of_birth, false) then
      raise exception 'Guests must be 18 or over. Approve them as an athlete with a parent or guardian linked instead';
    end if;
  end if;
  -- An athlete under 18 can be approved before a guardian is linked: they're
  -- locked (is_locked_child) until a verified guardian is (Matt, 20 October
  -- 2026).
  -- An account an admin corrected to a child's date of birth may really be
  -- a parent's, or a child's who gave an older age (Matt, 14 December 2026:
  -- "ensure there is a warning to make sure Admin verifies the account if it
  -- gets changed to being the parent account"). It becomes a parent or
  -- guardian account only once an admin has verified who uses it after the
  -- correction, whatever verification it had before.
  if p_status = 'approved' and 'guardian' = any (v_roles) and not coalesce(v_was_guardian, false)
     and public.needs_verifying_since_correction(p_profile_id) then
    raise exception 'Their date of birth was corrected to show they''re under 18. Before this becomes a parent or guardian account, verify again who uses it (their code in person, or checked against PlayHQ or ID)';
  end if;
  -- A parent or guardian is approved after their child: verified, with at
  -- least one approved child who gave them their code or is linked to them.
  -- Guardians approved before keep their approval.
  if p_status = 'approved' and 'guardian' = any (v_roles) and not coalesce(v_was_guardian, false) then
    if not coalesce(v_verified, false) then
      raise exception 'Verify who they are (their code in person, or checked against PlayHQ or ID) before approving a parent or guardian';
    end if;
    if not exists (
      select 1 from (
        select r.athlete_id from public.guardian_link_requests r where r.guardian_id = p_profile_id
        union
        select g.athlete_id from public.guardianships g where g.guardian_id = p_profile_id
      ) c
      join public.profiles child on child.id = c.athlete_id
      where child.status = 'approved'
        and 'athlete' = any (public.roles_of(child.role, child.extra_roles))
        and public.is_minor(child.date_of_birth, child.under_17)
    ) then
      if exists (select 1 from public.guardian_link_requests r where r.guardian_id = p_profile_id) then
        raise exception 'Approve their child first. A parent or guardian is approved after at least one of their children';
      end if;
      if exists (select 1 from public.no_app_child_requests r where r.guardian_id = p_profile_id) then
        raise exception 'Add their child who won’t use the app first, under Children to add on this page. They''re approved with them';
      end if;
      raise exception 'They haven’t entered their child’s link code yet. Their child sees the code in the app; a parent or guardian needs at least one approved child before they''re approved';
    end if;
  end if;
  -- A coach, manager, physio, committee member or statistician can be
  -- approved with no Working With Children Check recorded (Matt, 29 November
  -- 2026: admins were typing made-up card details with a short expiry to get
  -- past this). They are then treated exactly as a member whose card is
  -- missing: has_role() keeps a coach, manager or physio role paused until a
  -- current check is recorded by an admin (or an application or volunteer
  -- exemption applies), committee and statistician roles follow their checks
  -- dates, and the admin's to-do list, the WWCC report and the member's own
  -- "Add your card" to-do ask for the card. Nobody is treated as cleared.
  -- Admins still need a check, an application or an exemption first: they
  -- can read every child's records and an admin role is never paused for a
  -- missing card. Admins approved before this keep their access; the to-do
  -- list asks for their check.
  if p_status = 'approved' and 'admin' = any (v_roles) and not coalesce(v_was_admin, false)
     and public.needs_wwcc(v_roles, v_exempt_reason)
     and not public.has_current_wwcc(p_profile_id)
     and not public.wwcc_application_open(p_profile_id) then
    raise exception 'Record a current Working With Children Check or an application they''ve lodged, or exempt them with a reason, before making them an admin';
  end if;
  -- A temporary helper is approved once they've accepted the club's
  -- policies and a check or an accepted exemption covers every day they'll
  -- help. One already approved keeps their approval.
  if p_status = 'approved' and 'volunteer' = any (v_roles) then
    select * into v_volunteer from public.profiles where id = p_profile_id;
    if not (v_volunteer.status = 'approved' and v_volunteer.role = 'volunteer') then
      if public.volunteer_details_problem(
           v_volunteer.volunteer_task, v_volunteer.volunteer_from, v_volunteer.volunteer_until
         ) is not null then
        raise exception 'Add what they''ll help with and their first and last day before approving a temporary helper';
      end if;
      if v_volunteer.volunteer_until < public.club_today() then
        raise exception 'Their last day has passed. Change their dates before approving them.';
      end if;
      if not public.has_acknowledged_policies(p_profile_id) then
        raise exception 'They need to accept the club''s code of conduct and safeguarding policy in the app before you approve them';
      end if;
      if not public.volunteer_covered(p_profile_id, v_volunteer.volunteer_from, v_volunteer.volunteer_until) then
        raise exception 'Record a current Working With Children Check that lasts to their last day, or an exemption they''ve accepted that covers all their dates, before approving a temporary helper';
      end if;
    end if;
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_teams) as t
    where not exists (
      select 1 from public.teams g where g.id = (t ->> 'team_id')::uuid and not g.archived
    )
  ) then
    raise exception 'Members can only be added to this season''s squads and teams';
  end if;

  update public.profiles
  set role = p_role,
      extra_roles = v_extra,
      status = p_status,
      under_17 = v_under_17,
      rejection_reason = case when p_status = 'rejected' then p_rejection_reason end
  where id = p_profile_id;
  if not found then
    raise exception 'Member not found';
  end if;

  -- Guardian links: only the ones that change are added or removed, so the
  -- history (written by a trigger) shows real changes, with the reason.
  if length(p_guardian_reason) > 500 then
    raise exception 'Keep the reason under 500 characters';
  end if;
  perform set_config('app.guardian_reason', coalesce(nullif(trim(p_guardian_reason), ''), ''), true);
  select coalesce(array_agg(guardian_id order by guardian_id), '{}') into v_current_guardians
  from public.guardianships where athlete_id = p_profile_id;
  select coalesce(array_agg(distinct g.id order by g.id), '{}') into v_new_guardians
  from unnest(case when p_status = 'approved' then v_guardian_ids else '{}'::uuid[] end) as g (id);
  -- A parent who is also an admin doesn't decide who else is their child's
  -- guardian: another admin does.
  if v_current_guardians is distinct from v_new_guardians
     and auth.uid() = any (v_current_guardians || v_new_guardians) then
    raise exception 'You''re one of their guardians, so another admin needs to change who their guardians are';
  end if;
  delete from public.guardianships
  where athlete_id = p_profile_id and not guardian_id = any (v_new_guardians);
  if not 'guardian' = any (v_roles) or p_status <> 'approved' then
    delete from public.guardianships where guardian_id = p_profile_id;
  end if;
  insert into public.guardianships (guardian_id, athlete_id)
  select g.id, p_profile_id from unnest(v_new_guardians) as g (id)
  on conflict do nothing;
  -- A parent or guardian approved now is linked to the approved children who
  -- gave them their code.
  if p_status = 'approved' and 'guardian' = any (v_roles) and not coalesce(v_was_guardian, false) then
    perform set_config('app.guardian_reason', 'Entered the child’s link code', true);
    insert into public.guardianships (guardian_id, athlete_id)
    select p_profile_id, r.athlete_id
    from public.guardian_link_requests r
    join public.profiles child on child.id = r.athlete_id
    where r.guardian_id = p_profile_id
      and child.status = 'approved'
      and 'athlete' = any (public.roles_of(child.role, child.extra_roles))
      and public.is_minor(child.date_of_birth, child.under_17)
    on conflict do nothing;
  end if;
  perform set_config('app.guardian_reason', '', true);


  if p_status <> 'approved' then
    delete from public.team_members m
    using public.teams g
    where m.profile_id = p_profile_id and g.id = m.team_id and not g.archived;
    return;
  end if;

  -- A guardian's placement in a squad or team their child under 18 is in is
  -- the database's (guardians follow their child into teams, 20 October, and
  -- squads, 20261101000000), not the admin's.
  -- The member page sends it back like any other, so it is set aside here:
  -- it stays without the squad (guardian data audit, 29 October: saving a
  -- guardian or a coach-parent failed the squad rules below) and isn't
  -- removed by a save that leaves it out.
  if 'guardian' = any (v_roles) then
    select coalesce(array_agg(distinct a.team_id), '{}') into v_followed
    from public.guardianships l
    join public.profiles c on c.id = l.athlete_id
    join public.team_members a on a.profile_id = l.athlete_id and a.team_role = 'athlete'
    join public.teams t on t.id = a.team_id and not t.archived
    where l.guardian_id = p_profile_id
      and public.is_minor(c.date_of_birth, c.under_17);
  end if;
  select coalesce(jsonb_agg(t), '[]'::jsonb) into v_teams
  from jsonb_array_elements(p_teams) as t
  where not (t ->> 'team_role' = 'guardian'
             and (t ->> 'team_id')::uuid = any (v_followed));

  if jsonb_array_length(v_teams) > 0 then
    select r::text::public.team_role into v_default_team_role
    from unnest(v_roles) with ordinality as x (r, n)
    where r in ('coach', 'manager', 'athlete', 'guardian', 'physio')
    order by n
    limit 1;
    if v_default_team_role is null then
      raise exception 'Only coaches, managers, physios, athletes and guardians can be added to a squad or team';
    end if;
  end if;

  select coalesce(jsonb_agg(t || jsonb_build_object(
    'team_role', coalesce(t ->> 'team_role', v_default_team_role::text),
    'kind', g.kind,
    'squad_id', g.squad_id
  )), '[]'::jsonb)
  into v_placements
  from jsonb_array_elements(v_teams) as t
  join public.teams g on g.id = (t ->> 'team_id')::uuid;

  if exists (
    select 1 from jsonb_array_elements(v_placements) as p
    where not (p ->> 'team_role')::public.app_role = any (v_roles)
       or p ->> 'team_role' not in ('coach', 'manager', 'athlete', 'guardian', 'physio')
  ) then
    raise exception 'Give them that role before adding them to a squad or team with it';
  end if;

  if exists (
    select 1 from jsonb_array_elements(v_placements) as p
    where p ->> 'squad_id' is not null
      and not exists (
        select 1 from jsonb_array_elements(v_placements) as s
        where s ->> 'team_id' = p ->> 'squad_id'
      )
  ) then
    raise exception 'Add them to the squad before naming them in one of its teams';
  end if;
  if exists (
    select 1 from jsonb_array_elements(v_placements) as p
    join jsonb_array_elements(v_placements) as s on s ->> 'team_id' = p ->> 'squad_id'
    where p ->> 'team_role' <> s ->> 'team_role'
  ) then
    raise exception 'Their role in a team must match their role in its squad';
  end if;

  -- Only the placements that change are removed and added, so a save that
  -- changes nothing doesn't tell parents their child left their team and
  -- rejoined it (What's changed). A followed team stays unless the admin
  -- names the guardian in it in another role (a coach-parent made its coach).
  delete from public.team_members m
  using public.teams g
  where m.profile_id = p_profile_id and g.id = m.team_id and not g.archived
    and m.temporary_place_id is null
    and not exists (
      select 1 from jsonb_array_elements(v_placements) as p
      where (p ->> 'team_id')::uuid = m.team_id and p ->> 'team_role' = m.team_role::text
    )
    and not (
      m.team_role = 'guardian'
      and m.team_id = any (v_followed)
      and not exists (
        select 1 from jsonb_array_elements(v_placements) as p
        where (p ->> 'team_id')::uuid = m.team_id
      )
    );

  update public.team_members m
  set coach_title = case when p ->> 'team_role' = 'coach'
        then coalesce((p ->> 'coach_title')::public.coach_title, 'head_coach')
      end,
      selection = case when p ->> 'team_role' = 'athlete' and p ->> 'kind' = 'team'
        then coalesce((p ->> 'selection')::public.team_selection, 'touring')
      end
  from jsonb_array_elements(v_placements) as p
  where m.profile_id = p_profile_id
    and m.team_id = (p ->> 'team_id')::uuid
    and m.team_role::text = p ->> 'team_role'
    and (m.coach_title is distinct from case when p ->> 'team_role' = 'coach'
           then coalesce((p ->> 'coach_title')::public.coach_title, 'head_coach') end
      or m.selection is distinct from case when p ->> 'team_role' = 'athlete' and p ->> 'kind' = 'team'
           then coalesce((p ->> 'selection')::public.team_selection, 'touring') end);

  insert into public.team_members (team_id, profile_id, team_role, coach_title, selection)
  select
    (p ->> 'team_id')::uuid,
    p_profile_id,
    (p ->> 'team_role')::public.team_role,
    case when p ->> 'team_role' = 'coach'
      then coalesce((p ->> 'coach_title')::public.coach_title, 'head_coach')
    end,
    case when p ->> 'team_role' = 'athlete' and p ->> 'kind' = 'team'
      then coalesce((p ->> 'selection')::public.team_selection, 'touring')
    end
  from jsonb_array_elements(v_placements) as p
  where not exists (
    select 1 from public.team_members m
    where m.team_id = (p ->> 'team_id')::uuid and m.profile_id = p_profile_id
  );

  -- A parent or guardian is placed in their children's squads and teams, so
  -- one approved now, or saved after a coaching place ended, is with them.
  if 'guardian' = any (v_roles) then
    perform public.place_guardians_with_athlete(m.team_id, g.athlete_id)
    from public.guardianships g
    join public.team_members m on m.profile_id = g.athlete_id and m.team_role = 'athlete'
    join public.teams t on t.id = m.team_id and not t.archived
    where g.guardian_id = p_profile_id;
  end if;
end;
$function$;
revoke execute on function public.admin_save_member_before_own_record(uuid, public.app_role, public.member_status, jsonb, boolean, uuid[], public.rejection_reason, public.app_role[], text) from public, anon, authenticated;

-- An adult from outside the club, added by name so an admin can record their
-- check and choose them for a round. They have no email and can't sign in.
create or replace function public.admin_add_guest_selector(p_full_name text, p_date_of_birth date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := trim(coalesce(p_full_name, ''));
  v_guest uuid := gen_random_uuid();
begin
  if not public.is_admin() or not public.selection_assessments_on() then
    raise exception 'Only admins can add a guest selector';
  end if;
  if v_name = '' then
    raise exception 'Enter the guest’s name';
  end if;
  if char_length(v_name) > 80 then
    raise exception 'Keep the guest’s name to 80 characters';
  end if;
  if p_date_of_birth is null or p_date_of_birth > public.club_today() or p_date_of_birth < date '1900-01-01' then
    raise exception 'Add the guest’s date of birth, checked against ID';
  end if;
  if public.is_minor(p_date_of_birth, false) then
    raise exception 'A guest selector must be 18 or over';
  end if;
  -- The sign-in record, with no email, no login and sign-in blocked, as for
  -- a child who won't use the app (admin_add_no_app_child).
  insert into auth.users (
    instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
    banned_until, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  )
  values (
    '00000000-0000-0000-0000-000000000000', v_guest, 'authenticated', 'authenticated', null,
    '{"no_sign_in": true}'::jsonb, jsonb_build_object('full_name', v_name),
    'infinity', now(), now(), '', '', '', ''
  );
  -- The sign-up trigger made the profile.
  update public.profiles
  set full_name = v_name, role = 'guest', date_of_birth = p_date_of_birth, no_sign_in = true
  where id = v_guest;
  perform public.admin_save_member(v_guest, 'guest', 'approved');
  return v_guest;
end;
$$;
revoke execute on function public.admin_add_guest_selector(text, date) from public, anon;
grant execute on function public.admin_add_guest_selector(text, date) to authenticated;

-- ---------------------------------------------------------------------------
-- Starting, listing and ending it
-- ---------------------------------------------------------------------------

create or replace function public.end_selector_tablet(p_id uuid, p_how text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.selector_tablets t
  set ended_at = least(now(), t.ends_at),
      ended_how = case when t.ends_at <= now() then 'time' else p_how end,
      open_since = null, pin_hash = null
  where t.id = p_id and t.ended_at is null;
$$;
revoke execute on function public.end_selector_tablet(uuid, text) from public, anon, authenticated;

-- The token is returned once, to the tablet the admin is holding, and never again.
create or replace function public.admin_start_selector_mode(p_round_id uuid, p_selector_id uuid, p_hours integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_round public.selection_rounds;
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_name text := coalesce(public.member_display_name(p_selector_id), 'Guest');
  v_ends timestamptz;
begin
  if not public.is_admin() or not public.selection_assessments_on() then
    raise exception 'Only admins can start selector mode';
  end if;
  select * into v_round from public.selection_rounds r where r.id = p_round_id;
  if v_round.id is null then
    raise exception 'Round not found';
  end if;
  if v_round.closed_at is not null then
    raise exception 'This round is closed';
  end if;
  if p_hours is null or p_hours not between 1 and 12 then
    raise exception 'Choose between 1 and 12 hours';
  end if;
  if not public.is_independent_selector(p_selector_id) then
    raise exception 'Selector mode is for guest selectors. Everyone else signs in themselves';
  end if;
  if not exists (
    select 1 from public.selection_round_panel m
    where m.round_id = p_round_id and m.profile_id = p_selector_id and m.removed_at is null
  ) then
    raise exception '% isn’t one of this round’s selectors', v_name;
  end if;
  if not public.can_join_selection_panel(p_selector_id) then
    raise exception '% needs a current Working With Children Check first', v_name;
  end if;
  -- One tablet each: the one before stops working.
  perform public.end_selector_tablet(t.id, 'replaced')
  from public.selector_tablets t where t.selector_id = p_selector_id and t.ended_at is null;
  v_ends := now() + make_interval(hours => p_hours);
  insert into public.selector_tablets (round_id, selector_id, selector_name, token_hash, started_by, started_by_name, ends_at)
  values (p_round_id, p_selector_id, v_name, encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), auth.uid(),
    coalesce(public.member_display_name(auth.uid()), 'Admin'), v_ends);
  return jsonb_build_object('token', v_token, 'round_id', p_round_id, 'selector_name', v_name, 'ends_at', v_ends);
end;
$$;
revoke execute on function public.admin_start_selector_mode(uuid, uuid, integer) from public, anon;
grant execute on function public.admin_start_selector_mode(uuid, uuid, integer) to authenticated;

create or replace function public.admin_end_selector_mode(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can end selector mode';
  end if;
  perform public.end_selector_tablet(p_id, 'admin');
end;
$$;
revoke execute on function public.admin_end_selector_mode(uuid) from public, anon;
grant execute on function public.admin_end_selector_mode(uuid) to authenticated;

-- Who used a tablet, who handed it to them and how many summaries they signed
-- on it: for admins and the round's auditors, never what was written.
create or replace function public.selection_round_tablets(p_round_id uuid)
returns table (
  id uuid, selector_name text, started_by_name text, started_at timestamptz, ends_at timestamptz,
  ended_at timestamptz, ended_how text, signed integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (public.is_admin() and public.selection_assessments_on()) and not public.audits_selection_round(p_round_id) then
    raise exception 'Only admins and the round’s auditors can see its tablets';
  end if;
  return query
  select t.id, t.selector_name, t.started_by_name, t.started_at, t.ends_at,
    coalesce(t.ended_at, case when t.ends_at <= now() then t.ends_at end),
    coalesce(t.ended_how, case when t.ends_at <= now() then 'time' end),
    (select count(*)::integer from public.assessment_summaries s where s.signed_tablet_id = t.id)
  from public.selector_tablets t
  where t.round_id = p_round_id
  order by t.started_at desc;
end;
$$;
revoke execute on function public.selection_round_tablets(uuid) from public, anon;
grant execute on function public.selection_round_tablets(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- What the tablet asks
-- ---------------------------------------------------------------------------

-- One selector's question, already checked by selector_mode_call and asked as
-- them. The round is always the tablet's own, whatever was sent. A function
-- not named here can't be reached from a tablet.
create or replace function public.selector_mode_answer(p_round_id uuid, p_call text, p_args jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_athlete uuid := (p_args ->> 'p_athlete_id')::uuid;
begin
  if p_args ? 'p_round_id' and p_args ->> 'p_round_id' is distinct from p_round_id::text then
    raise exception 'This tablet is for one round only';
  end if;
  case p_call
    when 'selection_round_sheet' then
      return public.selection_round_sheet(p_round_id);
    when 'selection_round_signed' then
      return public.selection_round_signed(p_round_id);
    when 'selector_round_proposals' then
      return public.selector_round_proposals(p_round_id);
    when 'selection_round_dates' then
      return (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.selection_round_dates(p_round_id) x);
    when 'selection_round_summaries' then
      return (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.selection_round_summaries(p_round_id) x);
    when 'athlete_assessment' then
      return public.athlete_assessment(p_round_id, v_athlete);
    when 'athlete_round_attendance' then
      return (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.athlete_round_attendance(p_round_id, v_athlete) x);
    when 'athlete_round_tests' then
      return public.athlete_round_tests(p_round_id, v_athlete);
    when 'selection_round_games' then
      return (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.selection_round_games(p_round_id, v_athlete) x);
    when 'my_assessment_summary' then
      return public.my_assessment_summary(p_round_id, v_athlete);
    when 'save_assessment_observation' then
      return to_jsonb(public.save_assessment_observation(
        (p_args ->> 'p_id')::uuid, p_round_id, v_athlete, p_args ->> 'p_context', (p_args ->> 'p_observed_on')::date,
        p_args ->> 'p_note', nullif(p_args -> 'p_ratings', 'null'), (p_args ->> 'p_corrects_id')::uuid));
    when 'delete_assessment_observation' then
      if not exists (
        select 1 from public.assessment_observations o where o.id = (p_args ->> 'p_id')::uuid and o.round_id = p_round_id
      ) then
        raise exception 'This tablet is for one round only';
      end if;
      perform public.delete_assessment_observation((p_args ->> 'p_id')::uuid);
      return null;
    when 'save_assessment_summary' then
      return to_jsonb(public.save_assessment_summary(
        p_round_id, v_athlete, nullif(p_args -> 'p_ratings', 'null'), p_args ->> 'p_recommendation',
        p_args ->> 'p_strengths', p_args ->> 'p_priorities', p_args ->> 'p_comments',
        coalesce((p_args ->> 'p_sign')::boolean, false), nullif(p_args -> 'p_notes', 'null')));
    when 'answer_team_proposal' then
      if not exists (
        select 1 from public.team_proposals p where p.id = (p_args ->> 'p_proposal_id')::uuid and p.round_id = p_round_id
      ) then
        raise exception 'This tablet is for one round only';
      end if;
      perform public.answer_team_proposal((p_args ->> 'p_proposal_id')::uuid, (p_args ->> 'p_agrees')::boolean, p_args ->> 'p_reason');
      return null;
    else
      raise exception 'This isn’t available in selector mode';
  end case;
end;
$$;
revoke execute on function public.selector_mode_answer(uuid, text, jsonb) from public, anon, authenticated;

-- Everything the tablet does. The answer always says where it stands:
--   setup      no PIN chosen yet
--   locked     the PIN is needed
--   pin_wrong  it was wrong, with tries_left
--   open       data holds the answer
--   ended      back to sign-in, with how
-- A wrong PIN is an answer, not an error, so that the count is kept.
create or replace function public.selector_mode_call(p_token text, p_call text, p_args jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_tries constant integer := 5;
  c_idle constant interval := interval '15 minutes';
  v_tablet public.selector_tablets;
  v_args jsonb := coalesce(p_args, '{}'::jsonb);
  v_pin text := v_args ->> 'p_pin';
  v_signing boolean := p_call = 'save_assessment_summary' and coalesce((v_args ->> 'p_sign')::boolean, false);
  v_about jsonb;
  v_data jsonb;
begin
  select * into v_tablet from public.selector_tablets t
  where t.token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
  for update;
  if v_tablet.id is null then
    return jsonb_build_object('state', 'ended');
  end if;
  if v_tablet.ended_at is not null then
    return jsonb_build_object('state', 'ended', 'how', v_tablet.ended_how);
  end if;
  if v_tablet.ends_at <= now() then
    perform public.end_selector_tablet(v_tablet.id, 'time');
    return jsonb_build_object('state', 'ended', 'how', 'time');
  end if;
  if p_call = 'log_out' then
    perform public.end_selector_tablet(v_tablet.id, 'logged_out');
    return jsonb_build_object('state', 'ended', 'how', 'logged_out');
  end if;

  -- From here on, for this request only, the guest is who is asking: both
  -- settings, because auth.uid() reads either.
  perform set_config('request.jwt.claim.sub', coalesce(v_tablet.selector_id::text, ''), true),
    set_config('request.jwt.claims', jsonb_build_object('sub', v_tablet.selector_id, 'role', 'authenticated')::text, true);
  if v_tablet.selector_id is null or not public.is_independent_selector(v_tablet.selector_id)
     or not public.on_selection_panel(v_tablet.round_id) then
    perform public.end_selector_tablet(v_tablet.id, 'not_selector');
    return jsonb_build_object('state', 'ended', 'how', 'not_selector');
  end if;

  v_about := jsonb_build_object('selector_name', v_tablet.selector_name, 'round_id', v_tablet.round_id, 'ends_at', v_tablet.ends_at);

  if v_tablet.pin_hash is null then
    if p_call is distinct from 'set_pin' then
      return v_about || jsonb_build_object('state', 'setup');
    end if;
    if coalesce(v_pin, '') !~ '^[0-9]{4}$' then
      raise exception 'Choose a PIN of 4 numbers';
    end if;
    if v_pin ~ '^(\d)\1{3}$' or position(v_pin in '01234567890') > 0 or position(v_pin in '09876543210') > 0 then
      raise exception 'Choose a PIN that is harder to guess';
    end if;
    update public.selector_tablets
    set pin_hash = extensions.crypt(v_pin, extensions.gen_salt('bf', 10)), open_since = now(), last_used_at = now()
    where id = v_tablet.id;
    return v_about || jsonb_build_object('state', 'open');
  end if;

  if p_call = 'lock' then
    update public.selector_tablets set open_since = null where id = v_tablet.id;
    return v_about || jsonb_build_object('state', 'locked');
  end if;

  if p_call = 'unlock' or v_signing then
    if extensions.crypt(coalesce(v_pin, ''), v_tablet.pin_hash) <> v_tablet.pin_hash then
      update public.selector_tablets set wrong_tries = wrong_tries + 1 where id = v_tablet.id;
      if v_tablet.wrong_tries + 1 >= c_tries then
        perform public.end_selector_tablet(v_tablet.id, 'tries');
        return jsonb_build_object('state', 'ended', 'how', 'tries');
      end if;
      return v_about || jsonb_build_object('state', 'pin_wrong', 'tries_left', c_tries - v_tablet.wrong_tries - 1);
    end if;
    update public.selector_tablets
    set wrong_tries = 0, open_since = coalesce(open_since, now()), last_used_at = now()
    where id = v_tablet.id;
  elsif v_tablet.open_since is null or v_tablet.last_used_at < now() - c_idle then
    return v_about || jsonb_build_object('state', 'locked');
  else
    update public.selector_tablets set last_used_at = now()
    where id = v_tablet.id and last_used_at < now() - interval '1 minute';
  end if;
  if p_call in ('unlock', 'state') then
    return v_about || jsonb_build_object('state', 'open');
  end if;

  v_data := public.selector_mode_answer(v_tablet.round_id, p_call, v_args);
  if v_signing then
    update public.assessment_summaries set signed_tablet_id = v_tablet.id where id = (v_data #>> '{}')::uuid;
  end if;
  return jsonb_build_object('state', 'open', 'data', v_data);
end;
$$;
-- The one exception to "signed-out visitors run nothing": a tablet has no
-- sign-in to run it as (scripts/check-migration-security.py, TOKEN_CALLS).
revoke execute on function public.selector_mode_call(text, text, jsonb) from public;
grant execute on function public.selector_mode_call(text, text, jsonb) to anon, authenticated;
