-- Admins and their own record (Matt, 1 December 2026: "As an admin I should
-- not see tasks related to my own WWCC, unless it is a task I can complete.
-- I wasn't able to add my WWCC as an admin until I added the committee role
-- ... as an admin I shouldn't be able to add/remove roles on my account,
-- another admin should do that for me").
--
-- 1. admin_safety_todos() leaves the admin's own check out of "Sort out N
--    Working With Children Checks" (and volunteer exemptions ending): nobody
--    records, validates or registers their own card, so it is another admin's
--    to-do. A club with one admin already gets "Add a second admin".
-- 2. admin_wwcc_submissions() leaves out the admin's own card sent in, which
--    only another admin can accept, so "Check N ... members sent in" and its
--    push count only cards they can check.
-- 3. member_todos() (push) gains "Add your Working With Children Check" for
--    an admin whose card is missing or expired. An admin role is never paused
--    for a missing card, so the paused-role to-do never reached them; the only
--    way in was adding another role that pauses (such as committee). Check
--    applications to confirm leave out the admin's own as well. Same items as
--    the app's to-do list (src/lib/todos.ts).
-- 4. admin_save_member() refuses an admin changing their own roles or
--    approval (it only refused removing their own admin role before). The
--    function is replaced exactly as it stood on main (from
--    20261129120000_approve_without_wwcc) with only that check changed. Same
--    signature, so no overload; grants are unchanged.
-- 5. A club option, off by default, lets an admin also be an athlete (Matt,
--    1 December 2026: "an Admin could hold another role like athlete ... It's
--    something for the club to think about and decide"). Adults only: the
--    under-18 athlete rule still allows only Coach beside Athlete. Another
--    admin gives the role, as with every role (4). The option can't be turned
--    off while someone holds both.
--
-- Additive: functions, plus one new club_settings column with a default.
-- No row is changed.

begin;

-- ---------------------------------------------------------------------------
-- 1. The admin's own check isn't on their admin to-do list
-- ---------------------------------------------------------------------------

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
      public.needs_wwcc(public.roles_of(p.role, p.extra_roles), p.wwcc_exempt_reason)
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
        and public.is_locked_child(m.id)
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


-- ---------------------------------------------------------------------------
-- 2. Cards sent in: only ones this admin can check
-- ---------------------------------------------------------------------------

create or replace function public.admin_wwcc_submissions()
returns table (
  id uuid,
  profile_id uuid,
  member_name text,
  card_number text,
  expires_on date,
  card_name text,
  submitted_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.profile_id,
    coalesce(public.member_display_name(p.id), nullif(p.full_name, ''), p.email, 'Unnamed member'),
    s.card_number, s.expires_on, s.card_name, s.submitted_at
  from public.wwcc_submissions s
  join public.profiles p on p.id = s.profile_id
  where s.status = 'waiting' and public.is_admin()
    -- Nobody accepts their own card (admin_accept_wwcc_submission).
    and s.profile_id is distinct from auth.uid()
  order by s.submitted_at;
$$;

-- ---------------------------------------------------------------------------
-- 3. Push to-dos: the admin's own card, and applications they can confirm
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'member_todos_before_admin_self'
  ) then
    alter function public.member_todos(uuid, timestamptz) rename to member_todos_before_admin_self;
  end if;
end;
$$;

revoke execute on function public.member_todos_before_admin_self(uuid, timestamptz) from public, anon, authenticated;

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
  v_today date;
  v_own_card boolean := false;
  v_me public.profiles;
begin
  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);

  for r in select * from public.member_todos_before_admin_self(p_profile_id, p_now) loop
    if r.todo_key like 'wwcc-send%' or r.todo_key like 'wwcc-renew:%' then
      v_own_card := true;
    end if;
    if r.todo_key like 'wwcc-applications:%' then
      -- Counted again below, without the admin's own application.
      continue;
    end if;
    todo_key := r.todo_key; title := r.title; detail := r.detail; href := r.href;
    return next;
  end loop;

  perform set_config('request.jwt.claims', json_build_object('sub', p_profile_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_profile_id::text, true);

  if public.is_admin() then
    v_today := (p_now at time zone public.club_timezone())::date;

    -- Lodged check applications to confirm as still being assessed, and ones
    -- that lapsed because nobody did. Not their own: another admin confirms it.
    select count(*)::int into v_n
    from public.admin_wwcc_applications() a
    where a.ended_at is null
      and a.profile_id is distinct from p_profile_id
      and ((a.status = 'in_force' and a.check_due_on <= v_today) or a.status = 'lapsed');
    if v_n > 0 then
      todo_key := 'wwcc-applications:' || to_char(v_today, 'YYYY-MM');
      title := 'Confirm ' || v_n || case when v_n = 1 then ' check application is'
        else ' check applications are' end || ' still being assessed';
      detail := 'Check online, then confirm on the member’s page';
      href := '/admin';
      return next;
    end if;

    -- The admin's own card, missing or expired. Their admin role carries on,
    -- so nothing else asks them for it. Nothing while a card they sent waits
    -- for another admin, or an application or exemption counts.
    select * into v_me from public.profiles where id = p_profile_id;
    if not v_own_card
       and v_me.stood_down_at is null
       and public.needs_wwcc(public.roles_of(v_me.role, v_me.extra_roles), v_me.wwcc_exempt_reason)
       and not public.is_cleared(p_profile_id)
       and not exists (select 1 from public.my_wwcc_submission()) then
      todo_key := 'wwcc-send-admin:' || to_char(v_today, 'YYYY-MM');
      title := 'Add your Working With Children Check';
      detail := 'Admins need a current check. Another admin checks your card.';
      href := '/wwcc';
      return next;
    end if;
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
end;
$$;

revoke execute on function public.member_todos(uuid, timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Admins don't change their own roles
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_save_member(p_profile_id uuid, p_role app_role, p_status member_status, p_teams jsonb DEFAULT '[]'::jsonb, p_under_17 boolean DEFAULT false, p_guardian_ids uuid[] DEFAULT '{}'::uuid[], p_rejection_reason rejection_reason DEFAULT NULL::rejection_reason, p_extra_roles app_role[] DEFAULT '{}'::app_role[], p_guardian_reason text DEFAULT NULL::text)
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
  -- already approved keep their approval. A child who never signs in (added
  -- by admin_add_no_app_child) may be under 13 (19 November 2026).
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
  if coalesce(v_no_sign_in, false) and v_roles <> array['athlete']::public.app_role[] then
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

-- ---------------------------------------------------------------------------
-- 5. Admins who are also athletes, if the club allows it
-- ---------------------------------------------------------------------------

alter table public.club_settings
  add column if not exists admins_can_be_athletes boolean not null default false;

create or replace function public.admins_can_be_athletes()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select admins_can_be_athletes from public.club_settings limit 1), false);
$$;
revoke execute on function public.admins_can_be_athletes() from public, anon;
grant execute on function public.admins_can_be_athletes() to authenticated;

create or replace function public.admin_set_admins_can_be_athletes(p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change club settings';
  end if;
  if not coalesce(p_on, false) then
    select coalesce(nullif(trim(p.full_name), ''), p.email, 'A member') into v_name
    from public.profiles p
    where p.status = 'approved'
      and 'admin' = any (public.roles_of(p.role, p.extra_roles))
      and 'athlete' = any (public.roles_of(p.role, p.extra_roles))
    order by p.full_name
    limit 1;
    if v_name is not null then
      raise exception '% is an admin and an athlete. Take one of those roles off them first', v_name;
    end if;
  end if;
  update public.club_settings set admins_can_be_athletes = coalesce(p_on, false) where id;
end;
$$;
revoke execute on function public.admin_set_admins_can_be_athletes(boolean) from public, anon;
grant execute on function public.admin_set_admins_can_be_athletes(boolean) to authenticated;

-- As in 20261019230000_role_edge_cases, with admin and athlete allowed
-- together when the club says so. Same signature; mirrored in
-- src/lib/roles.ts roleCombinationProblem.
create or replace function public.role_combination_problem(
  p_roles public.app_role[],
  p_date_of_birth date,
  p_under_18 boolean
)
returns text
language sql
stable
set search_path = ''
as $$
  with r as (select array(select distinct unnest(p_roles)) as roles)
  select case
    when 'partner' = any (r.roles)
      then 'The Partner role has been removed. Use Guest instead.'
    when 'guest' = any (r.roles) and cardinality(r.roles) > 1
      then 'Guests can''t have another role'
    when 'volunteer' = any (r.roles) and cardinality(r.roles) > 1
      then 'Temporary helpers can''t have another role'
    when 'admin' = any (r.roles) and 'athlete' = any (r.roles)
         and not public.admins_can_be_athletes()
      then 'Admins can''t also be athletes. Club options can allow it'
    when 'athlete' = any (r.roles) and 'manager' = any (r.roles)
      then 'Athletes can''t also be managers'
    when 'athlete' = any (r.roles) and 'physio' = any (r.roles)
      then 'Athletes can''t also be physios'
    when 'athlete' = any (r.roles) and public.is_minor(p_date_of_birth, p_under_18)
      and not r.roles <@ array['athlete', 'coach']::public.app_role[]
      then 'Athletes under 18 can only also be a coach'
    when 'guardian' = any (r.roles) and public.is_minor(p_date_of_birth, p_under_18)
      then 'Parents and guardians must be 18 or over'
  end
  from r;
$$;

commit;
