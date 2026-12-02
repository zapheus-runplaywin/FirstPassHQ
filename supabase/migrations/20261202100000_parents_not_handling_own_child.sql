-- A parent never handles their own child (Matt, 2 December 2026).
--
-- Until now the only rule was about the people a concern names: they never
-- see it and escalation skips them. A Child Safety Officer, Complaints
-- Manager, admin or physio who is a parent or guardian of the child still saw
-- concerns about that child, concerns the child raised under their own name
-- (against the rule that parents never see concerns their child raises),
-- requests to read the child's messages, and the child's wellbeing flags.
--
-- Now a parent or guardian of a member counts as having a conflict, like the
-- member themselves:
--
--   Concerns: they don't see a concern that names their child, or that their
--   child raised (anonymous or not: the database knows who raised it), and
--   escalation skips them. Everyone else who handles concerns still sees it:
--   the other Child Safety Officers, the Complaints Managers and admins.
--   Requests to read messages: they can't see or decide a request about
--   their child's messages, or one made for a concern they can't see.
--
--   Wellbeing flags: they don't get their own child's flags. When the flags
--   should go to the Child Safety Officer and every Child Safety Officer who
--   can act (or acting admin) is the athlete's parent, they go to the
--   Complaints Managers; if they're all parents too, or nobody holds that
--   post, to the admins with a current check who aren't the athlete's
--   parent (Matt chose "Complaints Manager, then admins"). A physio who is
--   the athlete's parent doesn't count as looking after them, so physio
--   flags with no other physio go the same way.
--
-- Training load patterns are unchanged (Child Safety Officer only).
--
-- Additive only: new functions, and replaced functions with the same
-- signatures. No tables, columns or rows change.

begin;

-- ---------------------------------------------------------------------------
-- 1. Who has a conflict
-- ---------------------------------------------------------------------------

-- Whether p_guardian is a parent or guardian of p_member. Closed to everyone.
create or replace function public.is_guardian_of(p_guardian uuid, p_member uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_guardian is not null and p_member is not null and exists (
    select 1 from public.guardianships g
    where g.guardian_id = p_guardian and g.athlete_id = p_member
  );
$$;

revoke execute on function public.is_guardian_of(uuid, uuid) from public, anon, authenticated;

-- Whether this member mustn't handle this concern: it names them, or it
-- names their child, or their child raised it. Closed to everyone.
create or replace function public.has_concern_conflict(p_concern_id uuid, p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_profile_id is not null and (
    public.is_named_in_concern(p_concern_id, p_profile_id)
    or exists (
      select 1 from public.guardianships g
      where g.guardian_id = p_profile_id
        and (
          g.athlete_id in (
            select a.member_id from public.concern_about_members a where a.concern_id = p_concern_id
          )
          or g.athlete_id = (select c.about_member_id from public.concerns c where c.id = p_concern_id)
          or g.athlete_id = (select c.raised_by from public.concerns c where c.id = p_concern_id)
        )
    )
  );
$$;

revoke execute on function public.has_concern_conflict(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Concerns, as in 20261124800000_concern_clocks_and_escalation.sql, with
--    a parent's conflict counted like being named
-- ---------------------------------------------------------------------------

create or replace function public.can_handle_concern(p_concern_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.concerns c where c.id = p_concern_id)
    and not public.has_concern_conflict(p_concern_id, auth.uid())
    and (public.is_admin() or public.is_safeguarding_officer()
      or public.escalated_to_person(p_concern_id, auth.uid()));
$$;

revoke execute on function public.can_handle_concern(uuid) from public, anon, authenticated;

create or replace function public.has_escalated_concerns()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.concern_escalations x
    where x.target_person = auth.uid() and not x.skipped
      and public.escalated_to_person(x.concern_id, auth.uid())
      and not public.has_concern_conflict(x.concern_id, auth.uid())
  );
$$;

revoke execute on function public.has_escalated_concerns() from public, anon;
grant execute on function public.has_escalated_concerns() to authenticated;

create or replace function public.escalation_step_people(
  p_concern_id uuid,
  p_target_post text,
  p_target_person uuid
)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id
  from public.profiles p
  where p.status = 'approved' and p.stood_down_at is null
    and not public.has_concern_conflict(p_concern_id, p.id)
    and (
      (p_target_person is not null and p.id = p_target_person and public.can_be_safeguarding_contact(p.id))
      or (p_target_post = 'admins' and 'admin' = any (public.roles_of(p.role, p.extra_roles)))
      or (p_target_post in ('child_safety_officer', 'complaints_manager')
        and public.in_safeguarding_post(p_target_post, p.id))
    );
$$;

revoke execute on function public.escalation_step_people(uuid, text, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Requests to read messages, as in
--    20261121300000_several_safeguarding_contacts_and_about_people.sql, also
--    leaving out the parents of the member whose messages are asked for
-- ---------------------------------------------------------------------------

create or replace function public.message_access_other_admin(p_request public.message_access_requests)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.status = 'approved' and p.stood_down_at is null
      and 'admin' = any (public.roles_of(p.role, p.extra_roles))
      and p.id <> p_request.requested_by
      and p.id <> p_request.subject_id
      and not public.has_concern_conflict(p_request.concern_id, p.id)
      and not public.is_guardian_of(p.id, p_request.subject_id)
  );
$$;

create or replace function public.message_access_can_decide(p_request public.message_access_requests)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and p_request.status = 'pending'
    and auth.uid() <> p_request.requested_by
    and auth.uid() <> p_request.subject_id
    and not public.has_concern_conflict(p_request.concern_id, auth.uid())
    and not public.is_guardian_of(auth.uid(), p_request.subject_id)
    and (
      public.has_role('admin')
      or (public.my_safeguarding_post() is not null and not public.message_access_other_admin(p_request))
    );
$$;

create or replace function public.message_access_can_see(p_request public.message_access_requests)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and auth.uid() <> p_request.subject_id
    and not public.has_concern_conflict(p_request.concern_id, auth.uid())
    and not public.is_guardian_of(auth.uid(), p_request.subject_id)
    and (
      auth.uid() = p_request.requested_by
      or public.has_role('admin')
      or public.my_safeguarding_post() is not null
    );
$$;

-- ---------------------------------------------------------------------------
-- 4. Wellbeing flags, as in 20261201500000_wellbeing_flag_routes.sql, never
--    to the athlete's own parents
-- ---------------------------------------------------------------------------

-- The physios who look after this athlete and can act, leaving out the
-- athlete's own parents. Closed to everyone.
create or replace function public.athlete_physio_ids(p_athlete_id uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select ph.id from public.profiles ph
  where ph.status = 'approved'
    and (ph.role = 'physio' or 'physio' = any (ph.extra_roles))
    and ph.stood_down_at is null
    and public.is_cleared(ph.id)
    and not public.is_guardian_of(ph.id, p_athlete_id)
    and (
      ph.head_physio
      or exists (
        select 1 from public.team_members me
        join public.teams t on t.id = me.team_id
        join public.team_members a on a.team_id = me.team_id
        where me.profile_id = ph.id and me.team_role = 'physio' and not t.archived
          and a.profile_id = p_athlete_id and a.team_role = 'athlete'
      )
    );
$$;

revoke execute on function public.athlete_physio_ids(uuid) from public, anon, authenticated;

create or replace function public.athlete_has_physio(p_athlete_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.athlete_physio_ids(p_athlete_id));
$$;

revoke execute on function public.athlete_has_physio(uuid) from public, anon, authenticated;

-- Everyone this athlete's flags go to, by the club's choice for the
-- athlete's age, leaving out the athlete's parents. Closed to everyone.
create or replace function public.wellbeing_flag_people(p_athlete_id uuid)
returns setof uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_routes jsonb := public.wellbeing_flag_routes();
  v_route text := v_routes ->> 'adults';
  v_physios uuid[];
  v_people uuid[];
begin
  -- A child's flags always go to the Child Safety Officer, and to the adults'
  -- physios as well when the club ticks Include under 18s.
  if public.athlete_is_minor(p_athlete_id) then
    v_route := case
      when (v_routes ->> 'include_under_18')::boolean and v_route <> 'cso' then 'cso_and_physios'
      else 'cso'
    end;
  end if;

  v_physios := array(select public.athlete_physio_ids(p_athlete_id));
  if v_route in ('physios', 'cso_and_physios') then
    return query select unnest(v_physios);
  end if;
  -- Physios only, and a physio looks after them: nobody else.
  if v_route = 'physios' and cardinality(v_physios) > 0 then
    return;
  end if;

  -- The Child Safety Officers (or admins acting), then the Complaints
  -- Managers, then admins with a check: the first who aren't the athlete's
  -- parents.
  v_people := array(
    select p.id from public.profiles p
    where public.in_safeguarding_post('child_safety_officer', p.id)
      and not public.is_guardian_of(p.id, p_athlete_id)
  );
  if cardinality(v_people) = 0 then
    v_people := array(
      select p.id from public.profiles p
      where public.in_safeguarding_post('complaints_manager', p.id)
        and not public.is_guardian_of(p.id, p_athlete_id)
    );
  end if;
  if cardinality(v_people) = 0 then
    v_people := array(
      select p.id from public.profiles p
      where 'admin' = any (public.roles_of(p.role, p.extra_roles))
        and public.can_be_safeguarding_contact(p.id)
        and not public.is_guardian_of(p.id, p_athlete_id)
    );
  end if;
  return query select unnest(v_people);
end;
$$;

revoke execute on function public.wellbeing_flag_people(uuid) from public, anon, authenticated;

create or replace function public.gets_wellbeing_flags_of(p_athlete_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and auth.uid() in (select public.wellbeing_flag_people(p_athlete_id));
$$;

revoke execute on function public.gets_wellbeing_flags_of(uuid) from public, anon, authenticated;

-- The athletes flagged in the last p_days whose flags go to the signed-in
-- member. Closed to everyone.
create or replace function public.my_flagged_athletes(p_days int)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select f.athlete_id
  from (select distinct w.athlete_id from public.wellbeing_flag_rows(p_days) w) f
  where public.gets_wellbeing_flags_of(f.athlete_id);
$$;

revoke execute on function public.my_flagged_athletes(int) from public, anon, authenticated;

-- Whether the club may send the signed-in member flags: the Child Safety
-- Officer, physios when adults' flags go to them, and anyone who has a
-- flagged athlete's flags now (a Complaints Manager or admin standing in for
-- a Child Safety Officer who is the athlete's parent). Closed to everyone.
create or replace function public.wellbeing_flag_recipient()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_approved() and (
    public.is_child_safety_officer()
    or (public.is_physio() and public.wellbeing_flag_routes() ->> 'adults' <> 'cso')
    or exists (select 1 from public.my_flagged_athletes(14))
  );
$$;

revoke execute on function public.wellbeing_flag_recipient() from public, anon, authenticated;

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
  v_mine uuid[];
begin
  if not public.wellbeing_flag_recipient() then
    raise exception 'Only the Child Safety Officer sees wellbeing flags, and physios if the club sends flags to them';
  end if;

  v_mine := array(select public.my_flagged_athletes(p_days));
  foreach v_athlete in array v_mine loop
    perform public.write_record_access(v_athlete, 'check_ins', null);
  end loop;

  return query
    select f.athlete_id, f.athlete_name, f.day, f.lowest_score,
      (select count(*)::int from public.wellbeing_flag_rows(7) w where w.athlete_id = f.athlete_id)
    from public.wellbeing_flag_rows(p_days) f
    where f.athlete_id = any (v_mine)
    order by f.day desc, f.athlete_name;
end;
$$;

revoke execute on function public.wellbeing_flags(int) from public, anon;
grant execute on function public.wellbeing_flags(int) to authenticated;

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
