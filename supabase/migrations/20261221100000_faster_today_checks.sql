-- Faster Today (Matt, 21 December 2026: screens "do sometimes" feel slow).
--
-- Timing every screen of the app against the 200-member sample club found
-- two database answers that Today waits on taking seconds:
--
--   - community_hours_home, asked by every member while Community hours is
--     on, took about 2 seconds. It, community_hours_tracker_home and
--     community_opportunity_waiting asked "can this member log hours for
--     them?" (can_log_community_hours_for) of every member of the club, and
--     the answer is only ever yes for the member themselves and their own
--     children.
--   - wellbeing_flag_alerts, asked by admins, the Child Safety Officer and
--     anyone else who gets wellbeing flags, took about 2.4 seconds (22
--     seconds with many low check-ins). For every flagged athlete,
--     wellbeing_flag_people asked of every member of the club whether they
--     hold the Child Safety Officer or Complaints Manager post, up to three
--     times each, when only the people named in that post, and admins acting
--     in it while it's empty, ever can.
--     And Postgres asked who gets each athlete's flags once for every low
--     check-in, not once for each athlete, as it moved that question inside
--     the list of athletes (my_flagged_athletes, wellbeing_flag_alerts).
--   - safeguarding_contacts, which Me asks for everyone, took about 0.3
--     seconds while a post was empty: it worked out who acts in each post
--     three times over, and asked of every member whether they act in it
--     before checking they were an admin.
--
-- The rules don't change: the same people, the same answers, for every
-- member (supabase/tests/today-speed.sql keeps the old functions verbatim and
-- compares their answers with the new ones for every sample member). Now
-- each one first narrows the club to the people who could possibly qualify,
-- with the same checks applied to them as before:
--   - community hours: the member and the children they're a guardian of;
--   - a safeguarding post: its named holders and the club's admins
--     (safeguarding_post_member_ids, new and internal).
--
-- Additive: one new internal function and eight functions rewritten with the
-- same results. No table or row changes.

begin;

-- The people in a safeguarding post: its holders who can act, or admins
-- acting in it while nobody can (in_safeguarding_post). The same people as
-- "select p.id from profiles p where in_safeguarding_post(p_post, p.id)",
-- checked only for the people who could be.
create or replace function public.safeguarding_post_member_ids(p_post text)
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select c.id
  from (
    select p.id
    from public.profiles p
    where p.id in (select h.profile_id from public.safeguarding_post_holders h where h.post = p_post)
      or 'admin' = any (public.roles_of(p.role, p.extra_roles))
    -- Kept apart, so the post's checks run only on these people.
    offset 0
  ) c
  where public.in_safeguarding_post(p_post, c.id);
$$;
revoke execute on function public.safeguarding_post_member_ids(text) from public, anon, authenticated;

-- Who gets an athlete's wellbeing flags (20261208600000), with each post's
-- people found once.
create or replace function public.wellbeing_flag_people(p_athlete_id uuid)
returns setof uuid
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_routes jsonb := public.wellbeing_flag_routes();
  v_roles text[] := array(select jsonb_array_elements_text(v_routes -> 'adult_roles'));
  v_committee uuid := (v_routes ->> 'committee_member')::uuid;
  v_officer boolean;
  v_people uuid[] := '{}';
  v_officers uuid[];
  v_managers uuid[];
begin
  if public.athlete_is_minor(p_athlete_id) then
    -- A child's flags always go to the Child Safety Officer, and with "also
    -- include physios" ticked to their physios as well. Never to any other
    -- role (Matt: "Physios only, as now").
    v_officer := true;
    v_roles := case
      when (v_routes ->> 'include_under_18')::boolean then array['physios']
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
      select x from public.safeguarding_post_member_ids('complaints_manager') x
      where not public.is_guardian_of(x, p_athlete_id)
    );
  end if;
  if 'committee_member' = any (v_roles)
    and public.can_get_flags_as_committee(v_committee)
    and not public.is_guardian_of(v_committee, p_athlete_id) then
    v_people := v_people || v_committee;
  end if;
  if 'admins' = any (v_roles) then
    v_people := v_people || array(
      select c.id
      from (
        select p.id from public.profiles p
        where 'admin' = any (public.roles_of(p.role, p.extra_roles))
        offset 0
      ) c
      where public.can_be_safeguarding_contact(c.id)
        and not public.is_guardian_of(c.id, p_athlete_id)
    );
  end if;
  v_people := array(select distinct x from unnest(v_people) x where x <> p_athlete_id);

  -- The Child Safety Officer: when the club sends flags to them, and when
  -- nobody chosen can act for this athlete. Then the Complaints Managers,
  -- then admins with a check: the first who aren't the athlete's parents
  -- (#367).
  if v_officer or cardinality(v_people) = 0 then
    v_officers := array(
      select x from public.safeguarding_post_member_ids('child_safety_officer') x
      where not public.is_guardian_of(x, p_athlete_id) and x <> p_athlete_id
    );
    v_people := v_people || v_officers;
    if cardinality(v_officers) = 0 then
      v_managers := array(
        select x from public.safeguarding_post_member_ids('complaints_manager') x
        where not public.is_guardian_of(x, p_athlete_id) and x <> p_athlete_id
      );
      v_people := v_people || v_managers;
      if cardinality(v_managers) = 0 then
        v_people := v_people || array(
          select c.id
          from (
            select p.id from public.profiles p
            where 'admin' = any (public.roles_of(p.role, p.extra_roles))
            offset 0
          ) c
          where public.can_be_safeguarding_contact(c.id)
            and not public.is_guardian_of(c.id, p_athlete_id)
            and c.id <> p_athlete_id
        );
      end if;
    end if;
  end if;

  return query select distinct unnest(v_people);
end;
$$;
revoke execute on function public.wellbeing_flag_people(uuid) from public, anon, authenticated;

-- The athletes whose flags reach the signed-in member (20261202100000), with
-- who gets each athlete's flags asked once for each athlete: the fence stops
-- Postgres asking it for every check-in.
create or replace function public.my_flagged_athletes(p_days integer)
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select f.athlete_id
  from (select distinct w.athlete_id from public.wellbeing_flag_rows(p_days) w offset 0) f
  where public.gets_wellbeing_flags_of(f.athlete_id);
$$;
revoke execute on function public.my_flagged_athletes(integer) from public, anon, authenticated;

-- How many athletes flagged on 3 days in the last 7 reach the member
-- (20261202100000), asked once for each athlete in the same way.
create or replace function public.wellbeing_flag_alerts()
returns integer
language sql stable security definer set search_path = ''
as $$
  select case
    when public.wellbeing_flag_recipient() then (
      select count(*)::int from (
        select f.athlete_id from public.wellbeing_flag_rows(7) f
        group by f.athlete_id
        having count(*) >= 3
        offset 0
      ) repeated
      where public.gets_wellbeing_flags_of(repeated.athlete_id)
    )
  end;
$$;
revoke execute on function public.wellbeing_flag_alerts() from public, anon;
grant execute on function public.wellbeing_flag_alerts() to authenticated;

-- The member's own community hours, and their children's (20261212310000),
-- asked only of the member and their children.
create or replace function public.community_hours_tracker_home()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select case when not public.community_hours_on() then null else jsonb_build_object(
    'season', public.conduct_season(),
    'target_hours', t.target_hours,
    'extra_label', t.extra_label,
    'target_set', t.is_set,
    'people', coalesce((
      select jsonb_agg(jsonb_build_object(
        'profile_id', p.id,
        'full_name', public.member_display_name(p.id),
        'relation', case when p.id = auth.uid() then 'self' else 'guardian' end,
        'target_hours', s.target_hours,
        'extra_hours', s.extra_hours,
        'approved_hours', s.approved_hours,
        'pending_hours', s.pending_hours,
        'returned_count', s.returned_count
      ) order by (p.id = auth.uid()) desc, public.member_display_name(p.id))
      from (
        select p.id from public.profiles p
        where p.id = auth.uid()
          or p.id in (select g.athlete_id from public.guardianships g where g.guardian_id = auth.uid())
        offset 0
      ) p
      cross join lateral public.community_hours_totals(p.id, public.conduct_season()) s
      where public.can_log_community_hours_for(p.id)
    ), '[]'::jsonb),
    'can_approve', public.is_committee(),
    'to_approve', case when public.is_committee() then (
      select count(*)::integer from public.community_hour_entries e
      where e.status = 'pending' and public.can_decide_community_hours(e.profile_id, e.logged_by)
    ) else 0 end,
    'sees_athletes', public.is_committee() or exists (
      select 1
      from public.team_members staff
      join public.teams g on g.id = staff.team_id and not g.archived
      where staff.profile_id = auth.uid() and staff.team_role in ('coach', 'manager')
        and (
          (staff.team_role = 'coach' and public.has_role('coach'))
          or (staff.team_role = 'manager' and public.has_role('manager'))
        )
    ),
    'can_set', public.is_admin()
  ) end
  from public.community_hours_target(public.conduct_season()) t;
$$;
revoke execute on function public.community_hours_tracker_home() from public, anon, authenticated;

-- What waits for the member about volunteering opportunities
-- (20261211800000), with "is anyone here someone they log hours for?"
-- asked only of the member and their children.
create or replace function public.community_opportunity_waiting()
returns jsonb
language sql stable security definer set search_path = ''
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
    'places', coalesce((
      select jsonb_agg(jsonb_build_object(
        'signup_id', s.id, 'opportunity_id', s.opportunity_id,
        'full_name', case when s.profile_id = auth.uid() then null
          else public.member_display_name(s.profile_id) end) order by s.promoted_at, s.id)
      from public.community_opportunity_signups s
      join public.community_opportunities o on o.id = s.opportunity_id
      where s.status = 'confirmed' and s.promoted_at is not null
        and o.cancelled_at is null and o.starts_at > now()
        and public.can_log_community_hours_for(s.profile_id)
        and s.promoted_at > coalesce(
          (select l.looked_at from public.community_opportunity_looks l where l.profile_id = auth.uid()),
          '-infinity'::timestamptz)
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
      and exists (
        select 1
        from (
          select p.id from public.profiles p
          where p.id = auth.uid()
            or p.id in (select g.athlete_id from public.guardianships g where g.guardian_id = auth.uid())
          offset 0
        ) p
        where public.can_log_community_hours_for(p.id)
      )
  ) n;
$$;
revoke execute on function public.community_opportunity_waiting() from public, anon, authenticated;

-- The Community hours card on Today (20261213700000), with its reminders
-- asked only of the member and their children.
create or replace function public.community_hours_home()
returns jsonb
language sql stable security definer set search_path = ''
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
        from (
          select p.id from public.profiles p
          where a.id is not null
            and (p.id = auth.uid()
              or p.id in (select g.athlete_id from public.guardianships g where g.guardian_id = auth.uid()))
          offset 0
        ) p
        where public.can_log_community_hours_for(p.id)
          and public.community_hours_left_to_log(p.id) > 0
      ), '[]'::jsonb)) end
  from (select public.community_hours_home_before_reminders() as home) h
  cross join (select public.community_hours_reminder_at() as id) a;
$$;
revoke execute on function public.community_hours_home() from public, anon;
grant execute on function public.community_hours_home() to authenticated;

-- Admins acting in an empty safeguarding post (20261124200000), asking
-- whether they act only of admins.
create or replace function public.safeguarding_post_acting_people(p_post text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', public.display_name(p), 'acting', true)
    order by public.display_name(p), p.id), '[]'::jsonb)
  from (
    select p.* from public.profiles p
    where 'admin' = any (public.roles_of(p.role, p.extra_roles))
    offset 0
  ) p
  where public.acting_in_safeguarding_post(p_post, p.id);
$$;
revoke execute on function public.safeguarding_post_acting_people(text) from public, anon, authenticated;

-- The club's safeguarding contacts for Me (20261121300000), with each
-- post's people worked out once.
create or replace function public.safeguarding_contacts()
returns table (
  child_safety_officer_id uuid,
  child_safety_officer_name text,
  complaints_manager_id uuid,
  complaints_manager_name text,
  governing_body_name text,
  governing_body_phone text,
  governing_body_url text,
  policy_url text,
  child_safety_officers jsonb,
  complaints_managers jsonb
)
language sql stable security definer set search_path = ''
as $$
  select
    (o.people -> 0 ->> 'id')::uuid, o.people -> 0 ->> 'name',
    (m.people -> 0 ->> 'id')::uuid, m.people -> 0 ->> 'name',
    s.governing_body_name, s.governing_body_phone, s.governing_body_url, s.policy_url,
    o.people, m.people
  from public.safeguarding_settings s
  cross join lateral (select public.safeguarding_post_people('child_safety_officer') as people offset 0) o
  cross join lateral (select public.safeguarding_post_people('complaints_manager') as people offset 0) m
  where s.id and auth.uid() is not null;
$$;
revoke execute on function public.safeguarding_contacts() from public, anon;
grant execute on function public.safeguarding_contacts() to authenticated;

commit;
