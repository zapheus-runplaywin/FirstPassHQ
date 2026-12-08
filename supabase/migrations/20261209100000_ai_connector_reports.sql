-- The FirstPass HQ connector's reports, for admins and committee members
-- (docs/specs/ai-connector.md, AI-3 and AI-10; Matt, 9 December 2026: "Add
-- the ability to use the MCP to do reporting as an admin or committee
-- member").
--
-- * agent_open(): the checks every connector question starts with (an
--   assistant's sign-in, the fence in place, the club's switch on), now shared
--   by agent_begin() (admins) and agent_begin_reports() (anyone who reads the
--   club's reports in the app: admins, and committee members with a current
--   check who are not stood down, can_read_reports(), REG-6).
-- * Four reports both may ask for: Working With Children Checks, Attendance,
--   Integrity training and Medical details checks. One more, Under 18s, stays
--   with admins as it does in the app. Award results, Injuries, Session plans
--   and Season KPIs are not offered: award standings and injuries name
--   children, and an assistant never sees injuries (AI-4).
-- * Children are only counted (AI-4): no report names or describes a member
--   under 18. Medical details checks are counts only, for everyone.
-- * ai_connector_access(): whether the connector is on and what this member's
--   assistant may ask, for the approval page and the app. Never through an
--   assistant (the fence lets an assistant call only agent_* functions).
--
-- Additive: new functions, and new versions of agent_begin() (same checks, a
-- refusal that names the report tools). No table, column or row changes.

begin;

-- The checks every connector question starts with (AI-1, AI-2).
create or replace function public.agent_open()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_agent_session() then
    raise exception 'Only an AI assistant connected through the FirstPass HQ connector can ask this'
      using errcode = '42501';
  end if;
  if not public.agent_fence_ready() then
    raise exception 'The FirstPass HQ connector isn''t ready in this club yet'
      using errcode = '42501';
  end if;
  if not coalesce((select s.ai_connector_on from public.club_settings s where s.id), false) then
    raise exception 'An admin hasn''t turned on the AI connector for this club. It''s under Club setup › AI connector in FirstPass HQ'
      using errcode = '42501';
  end if;
end;
$$;
revoke execute on function public.agent_open() from public, anon, authenticated;

-- Admins' questions (AI-3).
create or replace function public.agent_begin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.agent_open();
  if not public.is_admin() then
    raise exception 'Only admins can ask this through the FirstPass HQ connector. Committee members with a current check can use the report tools'
      using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;
revoke execute on function public.agent_begin() from public, anon, authenticated;

-- The reports: admins, and committee members who read the club's reports in
-- the app (AI-10, REG-6).
create or replace function public.agent_begin_reports()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.agent_open();
  if not public.can_read_reports() then
    raise exception 'Only admins, and committee members with a current Working With Children Check who aren''t stood down, can read the club''s reports'
      using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;
revoke execute on function public.agent_begin_reports() from public, anon, authenticated;

-- The season the reports default to: this season's squads and teams, else the
-- latest season with courses, else this year.
create or replace function public.agent_season()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select max(t.season) from public.teams t where not t.archived),
    (select max(r.season) from public.training_requirements r where not r.archived),
    extract(year from public.club_today())::integer
  );
$$;
revoke execute on function public.agent_season() from public, anon, authenticated;

-- Report: Working With Children Checks. Totals for every adult who needs a
-- check, the adults to sort out by name, children counted.
create or replace function public.agent_report_checks(p_days integer default 60)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 60), 1), 365);
  v_totals jsonb;
  v_rows jsonb;
  v_children integer;
  v_stood_down integer;
begin
  perform public.agent_begin_reports();

  with needing as (
    select p.*, public.agent_check_status(p, v_days) as check_status
    from public.profiles p
    where p.status = 'approved' and public.agent_needs_check(p) and not public.agent_is_child(p)
  )
  select
    jsonb_build_object(
      'adults_needing_a_check', (select count(*) from needing),
      'current', (select count(*) from needing where check_status = 'current'),
      'lapsing', (select count(*) from needing where check_status = 'lapsing'),
      'lapsed', (select count(*) from needing where check_status = 'lapsed'),
      'missing', (select count(*) from needing where check_status = 'missing'),
      'no_expiry_date_recorded', (select count(*) from needing where check_status = 'no expiry date recorded'),
      'application_in_progress', (select count(*) from needing where check_status = 'application in progress'),
      'exempt', (select count(*) from needing where check_status = 'exempt')
    ),
    coalesce((
      select jsonb_agg(jsonb_build_object(
          'name', public.agent_member_name(n.preferred_name, n.full_name, null),
          'roles', to_jsonb(public.roles_of(n.role, n.extra_roles)),
          'check', n.check_status,
          'expires_on', case when n.check_status in ('lapsed', 'lapsing') then n.wwcc_expires_on end,
          'stood_down', case when n.stood_down_at is not null then true end
        ) order by case n.check_status when 'lapsed' then 0 when 'missing' then 1
                     when 'no expiry date recorded' then 2 else 3 end,
                   public.agent_member_name(n.preferred_name, n.full_name, null))
      from needing n
      where n.check_status in ('missing', 'lapsed', 'lapsing', 'no expiry date recorded')
    ), '[]'::jsonb),
    (select count(*) from needing where stood_down_at is not null)
  into v_totals, v_rows, v_stood_down;

  select count(*) into v_children
  from public.profiles p
  where p.status = 'approved' and public.agent_needs_check(p) and public.agent_is_child(p);

  perform public.agent_log('report_checks', jsonb_array_length(v_rows));
  return jsonb_build_object(
    'report', 'Working With Children Checks',
    'today', public.club_today(),
    'lapsing_within_days', v_days,
    'totals', v_totals,
    'stood_down', v_stood_down,
    'to_sort_out', v_rows,
    'under_18_in_roles_needing_a_check', v_children,
    'note', 'Adults only by name; members under 18 are counted. Card numbers are never shared. The full report, with notices, stand-downs and exemptions, is under Reports in FirstPass HQ.'
  );
end;
$$;
revoke execute on function public.agent_report_checks(integer) from public, anon;
grant execute on function public.agent_report_checks(integer) to authenticated;

-- Report: attendance between two days, by squad or team, with the reasons
-- given for absences. Counts only: nobody is named.
create or replace function public.agent_report_attendance(
  p_from date default null,
  p_to date default null,
  p_squad_or_team text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_to date := least(coalesce(p_to, public.club_today()), public.club_today());
  v_from date := coalesce(p_from, least(coalesce(p_to, public.club_today()), public.club_today()) - 27);
  v_group text := nullif(trim(p_squad_or_team), '');
  v_groups jsonb;
  v_totals jsonb;
  v_reasons jsonb;
begin
  perform public.agent_begin_reports();

  if v_from > v_to then
    raise exception 'The first day must be on or before the last day' using errcode = '22023';
  end if;
  if v_to - v_from > 366 then
    raise exception 'Ask for at most a year at a time' using errcode = '22023';
  end if;
  if v_group is not null and lower(v_group) <> 'whole club' and not exists (
      select 1 from public.teams t where lower(t.name) = lower(v_group)) then
    raise exception 'No squad or team is called %. Use a name from squads_and_teams, or "Whole club"', v_group
      using errcode = '22023';
  end if;

  with sessions as (
    select s.*,
      case when s.club_wide then 'Whole club' else coalesce(t.name, s.team_name) end as group_name
    from public.attendance_sessions s
    left join public.teams t on t.id = s.team_id
    where (s.held_at at time zone public.club_timezone())::date between v_from and v_to
  ),
  chosen as (
    select * from sessions s where v_group is null or lower(s.group_name) = lower(v_group)
  ),
  per_group as (
    select c.group_name,
      count(distinct c.id) as sessions,
      count(m.profile_id) as marked,
      count(m.profile_id) filter (where m.present) as present
    from chosen c
    left join public.attendance_marks m on m.session_id = c.id
    group by c.group_name
  )
  select
    coalesce((
      select jsonb_agg(jsonb_build_object(
          'squad_or_team', g.group_name,
          'sessions', g.sessions,
          'marked', g.marked,
          'present', g.present,
          'present_percent', case when g.marked > 0 then round(100.0 * g.present / g.marked) end
        ) order by g.group_name)
      from per_group g
    ), '[]'::jsonb),
    (select jsonb_build_object(
        'sessions', coalesce(sum(g.sessions), 0),
        'marked', coalesce(sum(g.marked), 0),
        'present', coalesce(sum(g.present), 0),
        'present_percent', case when sum(g.marked) > 0 then round(100.0 * sum(g.present) / sum(g.marked)) end)
     from per_group g)
  into v_groups, v_totals;

  -- Absences reported for the period, by reason. With a squad or team, only
  -- its athletes'.
  select coalesce(jsonb_agg(jsonb_build_object('reason', r.reason, 'absences', r.n)
           order by r.sort_order nulls last, r.reason), '[]'::jsonb)
  into v_reasons
  from (
    select coalesce(c.name, 'No reason given') as reason, min(c.sort_order) as sort_order, count(*) as n
    from public.attendance_absences a
    left join public.absence_categories c on c.id = a.category_id
    where a.withdrawn_at is null and a.from_day <= v_to and a.to_day >= v_from
      and (v_group is null or lower(v_group) = 'whole club' or exists (
        select 1 from public.team_members tm join public.teams t on t.id = tm.team_id
        where tm.profile_id = a.athlete_id and tm.team_role = 'athlete'
          and lower(t.name) = lower(v_group)))
    group by coalesce(c.name, 'No reason given')
  ) r;

  perform public.agent_log('report_attendance', jsonb_array_length(v_groups));
  return jsonb_build_object(
    'report', 'Attendance',
    'from', v_from,
    'to', v_to,
    'squad_or_team', v_group,
    'totals', v_totals,
    'by_squad_or_team', v_groups,
    'absences_reported_by_reason', v_reasons,
    'note', 'Counts only: nobody is named. Who came to each session is in the Attendance report in FirstPass HQ.'
  );
end;
$$;
revoke execute on function public.agent_report_attendance(date, date, text) from public, anon;
grant execute on function public.agent_report_attendance(date, date, text) to authenticated;

-- Report: Integrity training for a season. Each course's totals, the adults
-- not done by name, children counted.
create or replace function public.agent_report_integrity(p_season integer default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_season integer := coalesce(p_season, public.agent_season());
  v_courses jsonb;
begin
  perform public.agent_begin_reports();

  with required as (
    select r.id as requirement_id, p.preferred_name, p.full_name,
      public.agent_is_child(p) as child,
      coalesce((
        select c.status from public.training_certificates c
        where c.requirement_id = r.id and c.profile_id = p.id
        order by (c.status = 'sent_back'), c.created_at desc
        limit 1
      ), 'to_do') as course_status
    from public.training_requirements r
    join public.profiles p on p.status = 'approved' and public.training_applies(r.id, p.id)
    where r.season = v_season and not r.archived
  )
  select coalesce(jsonb_agg(x.item order by x.due_on, x.name), '[]'::jsonb)
  into v_courses
  from (
    select r.name, r.due_on, jsonb_build_object(
      'course', r.name,
      'due_on', r.due_on,
      'for_roles', to_jsonb(r.roles),
      'required', (select count(*) from required q where q.requirement_id = r.id),
      'done', (select count(*) from required q where q.requirement_id = r.id and q.course_status = 'approved'),
      'waiting_for_review', (select count(*) from required q where q.requirement_id = r.id and q.course_status = 'submitted'),
      'sent_back', (select count(*) from required q where q.requirement_id = r.id and q.course_status = 'sent_back'),
      'not_started', (select count(*) from required q where q.requirement_id = r.id and q.course_status = 'to_do'),
      'overdue', case when r.due_on < public.club_today() then (
        select count(*) from required q where q.requirement_id = r.id and q.course_status <> 'approved') else 0 end,
      'adults_not_done', coalesce((
        select jsonb_agg(jsonb_build_object(
            'name', public.agent_member_name(q.preferred_name, q.full_name, null),
            'status', case q.course_status when 'submitted' then 'waiting for review'
                        when 'sent_back' then 'sent back' else 'not started' end)
          order by public.agent_member_name(q.preferred_name, q.full_name, null))
        from required q
        where q.requirement_id = r.id and q.course_status <> 'approved' and not q.child
      ), '[]'::jsonb),
      'under_18_not_done', (
        select count(*) from required q
        where q.requirement_id = r.id and q.course_status <> 'approved' and q.child)
    ) as item
    from public.training_requirements r
    where r.season = v_season and not r.archived
  ) x;

  perform public.agent_log('report_integrity', jsonb_array_length(v_courses));
  return jsonb_build_object(
    'report', 'Integrity training',
    'season', v_season,
    'today', public.club_today(),
    'courses', v_courses,
    'note', 'Adults not done are named; members under 18 are counted. Certificates are checked in FirstPass HQ.'
  );
end;
$$;
revoke execute on function public.agent_report_integrity(integer) from public, anon;
grant execute on function public.agent_report_integrity(integer) to authenticated;

-- Report: Medical details checks. Counts only, for everyone: whether each
-- athlete's medical and emergency details were checked in the last year, never
-- the details or who.
create or replace function public.agent_report_medical_checks()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  perform public.agent_begin_reports();

  with athletes as (
    select public.agent_is_child(p) as child,
      public.medical_review_status(m.checked_at) as check_status,
      coalesce(jsonb_array_length(m.emergency_contacts), 0) > 0 as has_contacts
    from public.profiles p
    left join public.medical_profiles m on m.athlete_id = p.id
    where p.status = 'approved' and (p.role = 'athlete' or 'athlete' = any (p.extra_roles))
  ),
  counted as (
    select child,
      jsonb_build_object(
        'athletes', count(*),
        'current', count(*) filter (where check_status = 'current'),
        'due_within_30_days', count(*) filter (where check_status = 'due_soon'),
        'overdue', count(*) filter (where check_status = 'overdue'),
        'never_checked', count(*) filter (where check_status = 'missing'),
        'no_emergency_contact', count(*) filter (where not has_contacts)
      ) as totals
    from athletes
    group by child
  )
  select jsonb_build_object(
    'adults', coalesce((select totals from counted where not child), '{}'::jsonb),
    'under_18', coalesce((select totals from counted where child), '{}'::jsonb)
  ) into v_result;

  perform public.agent_log('report_medical_checks', 1);
  return jsonb_build_object(
    'report', 'Medical details checks',
    'today', public.club_today(),
    'totals', v_result,
    'note', 'Counts only. Medical details and who has or hasn''t checked them are never shared; the Medical details checks report in FirstPass HQ lists them.'
  );
end;
$$;
revoke execute on function public.agent_report_medical_checks() from public, anon;
grant execute on function public.agent_report_medical_checks() to authenticated;

-- Report: Under 18s, admins only as in the app. Counts only.
create or replace function public.agent_report_juniors()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_totals jsonb;
  v_groups jsonb;
begin
  perform public.agent_begin();

  with children as (
    select p.id,
      exists (
        select 1 from public.guardianships g join public.profiles gp on gp.id = g.guardian_id
        where g.athlete_id = p.id and gp.status = 'approved' and gp.verified_at is not null
      ) as verified_parent,
      exists (
        select 1 from public.guardianships g join public.profiles gp on gp.id = g.guardian_id
        where g.athlete_id = p.id and gp.status = 'approved'
      ) as any_parent
    from public.profiles p
    where p.status = 'approved' and public.agent_is_child(p)
  )
  select jsonb_build_object(
      'under_18', (select count(*) from children),
      'with_a_verified_parent_or_guardian', (select count(*) from children where verified_parent),
      'parent_or_guardian_not_yet_verified', (select count(*) from children where any_parent and not verified_parent),
      'no_parent_or_guardian_linked', (select count(*) from children where not any_parent),
      'join_requests_waiting', (
        select count(*) from public.profiles p
        where p.status = 'pending' and p.join_requested_at is not null and public.agent_is_child(p))
    ),
    coalesce((
      select jsonb_agg(jsonb_build_object('squad_or_team', g.name, 'under_18', g.n,
          'without_a_verified_parent', g.unverified) order by g.kind, g.name)
      from (
        select t.name, t.kind, count(*) as n, count(*) filter (where not c.verified_parent) as unverified
        from public.teams t
        join public.team_members tm on tm.team_id = t.id and tm.team_role = 'athlete'
        join children c on c.id = tm.profile_id
        where not t.archived
        group by t.id, t.name, t.kind
      ) g
    ), '[]'::jsonb)
  into v_totals, v_groups;

  perform public.agent_log('report_under_18s', 1);
  return jsonb_build_object(
    'report', 'Under 18s',
    'totals', v_totals,
    'by_squad_or_team', v_groups,
    'note', 'Counts only: no member under 18 is ever named. Open the Under 18s report in FirstPass HQ to see who.'
  );
end;
$$;
revoke execute on function public.agent_report_juniors() from public, anon;
grant execute on function public.agent_report_juniors() to authenticated;

-- What this member's assistant may ask, for the approval page and the app.
-- Whether the switch is on is told only to those who may connect.
create or replace function public.ai_connector_access()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'tools', case when public.is_admin() then 'all'
                  when public.can_read_reports() then 'reports'
                  else 'none' end,
    'on', case when public.can_read_reports()
               then coalesce((select s.ai_connector_on from public.club_settings s where s.id), false) end
  );
$$;
revoke execute on function public.ai_connector_access() from public, anon;
grant execute on function public.ai_connector_access() to authenticated;

commit;
