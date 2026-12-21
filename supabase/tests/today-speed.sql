-- Faster Today (migration 20261221100000_faster_today_checks.sql): the
-- Community hours card and the wellbeing flags count now ask their checks
-- only of the people who could qualify (the member and their children; a
-- safeguarding post's holders and the admins), instead of every member of the
-- club, and Me's safeguarding contacts work out each post's people once
-- (docs/specs/engineering-rules.md, ENG-14). The rules didn't change, so
-- the functions as they were before it are kept here, word for word, and
-- their answers compared with the new ones: community_hours_home,
-- community_hours_tracker_home and community_opportunity_waiting for every
-- sample member, wellbeing_flag_people for every sample member as the
-- athlete and wellbeing_flag_alerts and my_flagged_athletes for every sample
-- member as the one reading them, under each way a club can route flags and each way its
-- safeguarding posts can be filled or left empty, and safeguarding_contacts
-- for every sample member under each of those ways of filling the posts. Run on a fresh database
-- with the migrations and seed-members.sql loaded. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned

-- The functions before 20261221100000, as pg_get_functiondef gave them.
CREATE OR REPLACE FUNCTION pg_temp.old_community_hours_tracker_home()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
      from public.profiles p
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
$function$;

CREATE OR REPLACE FUNCTION pg_temp.old_community_opportunity_waiting()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
      and exists (select 1 from public.profiles p where public.can_log_community_hours_for(p.id))
  ) n;
$function$;

CREATE OR REPLACE FUNCTION pg_temp.old_community_hours_home_before_reminders()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case when h.home is null then null
    else h.home || jsonb_build_object('opportunities', pg_temp.old_community_opportunity_waiting()) end
  from (select pg_temp.old_community_hours_tracker_home() as home) h;
$function$;

CREATE OR REPLACE FUNCTION pg_temp.old_community_hours_home()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  from (select pg_temp.old_community_hours_home_before_reminders() as home) h
  cross join (select public.community_hours_reminder_at() as id) a;
$function$;

CREATE OR REPLACE FUNCTION pg_temp.old_wellbeing_flag_people(p_athlete_id uuid)
 RETURNS SETOF uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_routes jsonb := public.wellbeing_flag_routes();
  v_roles text[] := array(select jsonb_array_elements_text(v_routes -> 'adult_roles'));
  v_committee uuid := (v_routes ->> 'committee_member')::uuid;
  v_officer boolean;
  v_people uuid[] := '{}';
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
$function$;

CREATE OR REPLACE FUNCTION pg_temp.old_safeguarding_post_acting_people(p_post text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', public.display_name(p), 'acting', true)
    order by public.display_name(p), p.id), '[]'::jsonb)
  from public.profiles p
  where 'admin' = any (public.roles_of(p.role, p.extra_roles))
    and public.acting_in_safeguarding_post(p_post, p.id);
$function$;

CREATE OR REPLACE FUNCTION pg_temp.old_safeguarding_post_people(p_post text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case
    when public.safeguarding_post_filled(p_post) then (
      select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', public.display_name(p), 'acting', false)
        order by public.display_name(p), p.id), '[]'::jsonb)
      from public.safeguarding_post_holders h
      join public.profiles p on p.id = h.profile_id
      where h.post = p_post and public.can_be_safeguarding_contact(p.id)
    )
    else pg_temp.old_safeguarding_post_acting_people(p_post)
  end;
$function$;

CREATE OR REPLACE FUNCTION pg_temp.old_safeguarding_contacts()
 RETURNS TABLE(child_safety_officer_id uuid, child_safety_officer_name text, complaints_manager_id uuid, complaints_manager_name text, governing_body_name text, governing_body_phone text, governing_body_url text, policy_url text, child_safety_officers jsonb, complaints_managers jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select
    (o.people -> 0 ->> 'id')::uuid, o.people -> 0 ->> 'name',
    (m.people -> 0 ->> 'id')::uuid, m.people -> 0 ->> 'name',
    s.governing_body_name, s.governing_body_phone, s.governing_body_url, s.policy_url,
    o.people, m.people
  from public.safeguarding_settings s
  cross join lateral (select pg_temp.old_safeguarding_post_people('child_safety_officer') as people) o
  cross join lateral (select pg_temp.old_safeguarding_post_people('complaints_manager') as people) m
  where s.id and auth.uid() is not null;
$function$;

CREATE OR REPLACE FUNCTION pg_temp.old_gets_wellbeing_flags_of(p_athlete_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select auth.uid() is not null
    and auth.uid() in (select pg_temp.old_wellbeing_flag_people(p_athlete_id));
$function$;

CREATE OR REPLACE FUNCTION pg_temp.old_my_flagged_athletes(p_days integer)
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select f.athlete_id
  from (select distinct w.athlete_id from public.wellbeing_flag_rows(p_days) w) f
  where pg_temp.old_gets_wellbeing_flags_of(f.athlete_id);
$function$;

CREATE OR REPLACE FUNCTION pg_temp.old_wellbeing_flag_recipient()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select public.is_approved() and (
    public.is_child_safety_officer()
    or (public.is_physio() and (public.wellbeing_flag_routes() -> 'adult_roles') ? 'physios')
    or exists (select 1 from pg_temp.old_my_flagged_athletes(14))
  );
$function$;

CREATE OR REPLACE FUNCTION pg_temp.old_wellbeing_flag_alerts()
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case
    when pg_temp.old_wellbeing_flag_recipient() then (
      select count(*)::int from (
        select f.athlete_id from public.wellbeing_flag_rows(7) f
        group by f.athlete_id
        having count(*) >= 3
      ) repeated
      where pg_temp.old_gets_wellbeing_flags_of(repeated.athlete_id)
    )
  end;
$function$;

create or replace function pg_temp.pid(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;

-- A club with something in every part of the Community hours card: a target,
-- logged and returned hours, a reminder, opportunities waiting for a parent,
-- places that came free and one that has been and gone.
update public.club_settings set features = coalesce(features, '{}') || '{"communityHours": true, "checkIns": true}' where id;
insert into public.community_hour_seasons (season, target_hours, extra_label) values (public.conduct_season(), 4, 'AUSTEAM');
insert into public.community_hour_entries (profile_id, season, done_on, hours, what, status, logged_by) values
  (pg_temp.pid('31'), public.conduct_season(), public.club_today() - 3, 1, 'Canteen shift', 'approved', pg_temp.pid('41')),
  (pg_temp.pid('31'), public.conduct_season(), public.club_today() - 2, 1, 'Scoring a junior game', 'pending', pg_temp.pid('41')),
  (pg_temp.pid('32'), public.conduct_season(), public.club_today() - 1, 2, 'Umpiring a junior game', 'pending', pg_temp.pid('32')),
  (pg_temp.pid('11'), public.conduct_season(), public.club_today() - 1, 1, 'Court set-up', 'returned', pg_temp.pid('11'));
insert into public.community_hour_reminders (season, sent_by, sent_at, ends_on)
  values (public.conduct_season(), pg_temp.pid('01'), now() - interval '1 day', public.club_today() + 7);
insert into public.community_opportunities (id, title, place, starts_at, ends_at, hours, places, created_by, created_at, season) values
  ('00000000-0000-0000-00c4-000000000001', 'Canteen roster', 'Club courts', now() + interval '2 days', now() + interval '2 days 2 hours', 2, 3, pg_temp.pid('21'), now() - interval '1 day', public.conduct_season()),
  ('00000000-0000-0000-00c4-000000000002', 'Court set-up', 'Club courts', now() + interval '3 days', now() + interval '3 days 1 hour', 1, 1, pg_temp.pid('01'), now() - interval '2 hours', public.conduct_season()),
  ('00000000-0000-0000-00c4-000000000003', 'Junior gala', 'Club courts', now() - interval '2 days', now() - interval '2 days' + interval '3 hours', 3, 5, pg_temp.pid('21'), now() - interval '9 days', public.conduct_season());
insert into public.community_opportunity_signups (opportunity_id, profile_id, status, signed_by, promoted_at) values
  ('00000000-0000-0000-00c4-000000000001', pg_temp.pid('31'), 'awaiting_parent', pg_temp.pid('31'), null),
  ('00000000-0000-0000-00c4-000000000002', pg_temp.pid('32'), 'confirmed', pg_temp.pid('32'), now() - interval '1 hour'),
  ('00000000-0000-0000-00c4-000000000002', pg_temp.pid('31'), 'confirmed', pg_temp.pid('41'), now() - interval '1 hour'),
  ('00000000-0000-0000-00c4-000000000003', pg_temp.pid('32'), 'confirmed', pg_temp.pid('32'), null),
  ('00000000-0000-0000-00c4-000000000003', pg_temp.pid('42'), 'confirmed', pg_temp.pid('42'), null);
insert into public.community_opportunity_looks (profile_id, looked_at) values (pg_temp.pid('41'), now() - interval '1 day');

-- Every sample member's three community hours answers, old and new, under
-- one club setting. Counts the members whose answers differ.
create temp table hours_answers (setting text, member uuid, same boolean, shown boolean);
create or replace function pg_temp.compare_hours(p_setting text) returns void language plpgsql as $$
declare v_member uuid;
begin
  for v_member in select id from public.profiles order by id loop
    perform set_config('request.jwt.claim.sub', v_member::text, false);
    insert into hours_answers values (p_setting, v_member,
      pg_temp.old_community_hours_home() is not distinct from public.community_hours_home()
        and pg_temp.old_community_hours_tracker_home() is not distinct from public.community_hours_tracker_home()
        and pg_temp.old_community_opportunity_waiting() is not distinct from public.community_opportunity_waiting(),
      public.community_hours_home() is not null);
  end loop;
  perform set_config('request.jwt.claim.sub', '', false);
end $$;

select pg_temp.compare_hours('athletes only');
update public.club_settings set community_hours_roles = array['athlete', 'coach', 'manager'] where id;
select pg_temp.compare_hours('athletes, coaches and managers');
update public.club_settings set community_hours_roles = array['coach'] where id;
select pg_temp.compare_hours('coaches only');
update public.club_settings set community_hours_roles = array['athlete'] where id;
update public.community_hour_reminders set stopped_at = now() where stopped_at is null;
select pg_temp.compare_hours('no reminder running');
update public.profiles set verified_at = null where id = pg_temp.pid('41');
select pg_temp.compare_hours('a parent not verified yet');
update public.profiles set verified_at = now() where id = pg_temp.pid('41');
update public.club_settings set features = features || '{"communityHours": false}' where id;
select pg_temp.compare_hours('Community hours off');
update public.club_settings set features = features || '{"communityHours": true}' where id;

select case when bool_and(same) then 'PASS ' else 'FAIL ' end
  || 'community hours: every member gets the same answers as before under ' || setting
  || ' (' || count(*) || ' members, ' || count(*) filter (where not same) || ' different)'
from hours_answers group by setting order by setting;
-- The comparison only means something if the card shows for someone.
select case when count(*) filter (where shown and setting = 'athletes, coaches and managers') >= 4 then 'PASS ' else 'FAIL ' end
  || 'community hours: the card shows for members under the settings compared (' || count(*) filter (where shown) || ' answers)'
from hours_answers;

-- Low check-ins for both sample athletes, three days in the last week.
insert into public.child_consents (athlete_id, kind, given_by, given_by_name, policy_version)
  select pg_temp.pid('31'), 'data', pg_temp.pid('41'), 'Sample Guardian', 1
  where not exists (select 1 from public.child_consents where athlete_id = pg_temp.pid('31') and kind = 'data');
insert into public.check_ins (athlete_id, day, sleep, soreness, stress, mood)
  select a, public.club_today() - d, 2, 3, 3, 3
  from unnest(array[pg_temp.pid('31'), pg_temp.pid('32')]) a, generate_series(1, 3) d
  on conflict do nothing;

-- Who gets each sample member's flags, old and new, under one way of
-- routing them and one way of filling the safeguarding posts.
create temp table flag_answers (setting text, athlete uuid, same boolean, people int);
create temp table alert_answers (setting text, member uuid, same boolean, flagged int);
create or replace function pg_temp.compare_flags(p_setting text) returns void language plpgsql as $$
declare v_athlete uuid;
begin
  for v_athlete in select id from public.profiles order by id loop
    insert into flag_answers values (p_setting, v_athlete,
      array(select x from pg_temp.old_wellbeing_flag_people(v_athlete) x order by x)
        = array(select x from public.wellbeing_flag_people(v_athlete) x order by x),
      (select count(*) from public.wellbeing_flag_people(v_athlete)));
    -- The same member, now reading their own flags.
    perform set_config('request.jwt.claim.sub', v_athlete::text, false);
    insert into alert_answers values (p_setting, v_athlete,
      pg_temp.old_wellbeing_flag_alerts() is not distinct from public.wellbeing_flag_alerts()
        and array(select x from pg_temp.old_my_flagged_athletes(14) x order by x)
          = array(select x from public.my_flagged_athletes(14) x order by x),
      (select count(*) from public.my_flagged_athletes(14)));
    perform set_config('request.jwt.claim.sub', '', false);
  end loop;
end $$;

-- Each way a club routes adults' flags, with and without under 18s' physios.
-- Every sample member's safeguarding contacts, old and new.
create temp table contact_answers (setting text, member uuid, same boolean, people int);
create or replace function pg_temp.compare_contacts(p_setting text) returns void language plpgsql as $$
declare v_member uuid;
begin
  for v_member in select id from public.profiles order by id loop
    perform set_config('request.jwt.claim.sub', v_member::text, false);
    insert into contact_answers values (p_setting, v_member,
      (select array_agg(o::text) from pg_temp.old_safeguarding_contacts() o)
        is not distinct from (select array_agg(n::text) from public.safeguarding_contacts() n),
      (select jsonb_array_length(n.child_safety_officers) + jsonb_array_length(n.complaints_managers)
       from public.safeguarding_contacts() n));
  end loop;
  perform set_config('request.jwt.claim.sub', '', false);
end $$;

create or replace function pg_temp.each_route(p_posts text) returns void language plpgsql as $$
declare v_roles text[]; v_under boolean;
begin
  perform pg_temp.compare_contacts(p_posts);
  foreach v_roles slice 1 in array array[
    array['physios', '', '', '', '', '', ''],
    array['cso', '', '', '', '', '', ''],
    array['head_coach', 'manager', '', '', '', '', ''],
    array['complaints_manager', '', '', '', '', '', ''],
    array['admins', '', '', '', '', '', ''],
    array['committee_member', '', '', '', '', '', ''],
    array['physios', 'cso', 'head_coach', 'manager', 'complaints_manager', 'admins', 'committee_member']
  ] loop
    foreach v_under in array array[false, true] loop
      update public.club_settings set
        wellbeing_flags_adult_roles = array_remove(v_roles, ''),
        wellbeing_flags_include_under_18 = v_under,
        wellbeing_flags_committee_member = pg_temp.pid('21')
      where id;
      perform pg_temp.compare_flags(p_posts || ', ' || array_to_string(array_remove(v_roles, ''), '+')
        || case when v_under then ', under 18s'' physios too' else '' end);
    end loop;
  end loop;
end $$;

select pg_temp.each_route('posts empty (admins act)');
insert into public.safeguarding_post_holders (post, profile_id) values ('child_safety_officer', pg_temp.pid('01'));
select pg_temp.each_route('an admin is the officer');
delete from public.safeguarding_post_holders where post is not null;
insert into public.safeguarding_post_holders (post, profile_id) values
  ('child_safety_officer', pg_temp.pid('42')), ('complaints_manager', pg_temp.pid('13'));
select pg_temp.each_route('a parent is the officer');
delete from public.safeguarding_post_holders where post is not null;
insert into public.safeguarding_post_holders (post, profile_id) values
  ('child_safety_officer', pg_temp.pid('22')), ('complaints_manager', pg_temp.pid('42'));
select pg_temp.each_route('the officer can''t act, a parent is the manager');
delete from public.safeguarding_post_holders where post is not null;
insert into public.safeguarding_post_holders (post, profile_id) values
  ('child_safety_officer', pg_temp.pid('11')), ('child_safety_officer', pg_temp.pid('21')),
  ('complaints_manager', pg_temp.pid('14'));
select pg_temp.each_route('two officers');

select case when bool_and(same) then 'PASS ' else 'FAIL ' end
  || 'wellbeing flags: every athlete''s flags reach the same people as before under ' || count(distinct setting) || ' settings ('
  || count(*) || ' answers, ' || count(*) filter (where not same) || ' different)'
from flag_answers;
select case when count(*) filter (where people > 0) > 100 and count(distinct people) >= 3 then 'PASS ' else 'FAIL ' end
  || 'wellbeing flags: the comparison covers flags going to different numbers of people ('
  || count(*) filter (where people > 0) || ' answers with someone, sizes ' || string_agg(distinct people::text, ', ') || ')'
from flag_answers;
select case when bool_and(same) then 'PASS ' else 'FAIL ' end
  || 'safeguarding contacts: every member sees the same contacts as before with ' || setting
  || ' (' || count(*) || ' members, ' || count(*) filter (where not same) || ' different, '
  || coalesce(max(people), 0) || ' people at most)'
from contact_answers group by setting order by setting;
select case when bool_and(same) then 'PASS ' else 'FAIL ' end
  || 'wellbeing flags: every member is told of the same flagged athletes as before under ' || count(distinct setting) || ' settings ('
  || count(*) || ' answers, ' || count(*) filter (where not same) || ' different)'
from alert_answers;
select case when count(*) filter (where flagged > 0) > 20 then 'PASS ' else 'FAIL ' end
  || 'wellbeing flags: the comparison covers members told of flagged athletes ('
  || count(*) filter (where flagged > 0) || ' answers with some)'
from alert_answers;
