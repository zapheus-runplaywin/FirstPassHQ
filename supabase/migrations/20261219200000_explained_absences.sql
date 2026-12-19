-- Explained and unexplained absences in the attendance report (Matt, 19
-- December 2026: "Differentiate between explained and unexplained absences.
-- If the coach marks as absent then that locks this difference in, the
-- athlete can't update later."; docs/specs/attendance.md, ATT-9).
--
-- An athlete marked absent at a session is explained when they, or a parent
-- or guardian, had reported an absence covering the session's day before the
-- coach marked them absent, and hadn't withdrawn it by then. It is worked out
-- from the moment of the mark (attendance_marks.marked_at, which
-- save_attendance only moves when the coach changes present or absent), so it
-- is locked in when the register is taken: an absence reported afterwards
-- leaves the mark unexplained (the report shows the late report beside it),
-- and withdrawing one afterwards leaves it explained. Only the coach changing
-- the mark works it out again.
--
-- Additive: two new report functions for admins and committee members with a
-- current check (can_read_reports, the same readers as absence_report). No
-- table, column or stored row changes, so marks taken before this migration
-- are classified the same way, and absence_report stays for older apps.
-- Reasons are the club's list only; the details a family types never leave
-- the absence.

begin;

-- Each absent mark in the period (by the club's day of the session), with
-- the reported absence that explains it, or, when none did, a report made
-- after the register was taken.
create or replace function public.attendance_absence_marks(p_from date, p_to date)
returns table (
  session_id uuid,
  athlete_id uuid,
  -- The absence reported before the mark: null when the absence is unexplained.
  explained_by uuid,
  -- An absence reported after the mark, which doesn't explain it.
  reported_late_by uuid
)
language sql
stable
security definer
set search_path = ''
as $$
  with marks as (
    select m.session_id, m.profile_id, m.marked_at,
      (s.held_at at time zone public.club_timezone())::date as day
    from public.attendance_marks m
    join public.attendance_sessions s on s.id = m.session_id
    where public.can_read_reports()
      and not m.present
      and (s.held_at at time zone public.club_timezone())::date between p_from and p_to
  )
  select k.session_id, k.profile_id, e.id,
    case when e.id is null then (
      select a.id from public.attendance_absences a
      where a.athlete_id = k.profile_id
        and k.day between a.from_day and a.to_day
        and a.created_at > k.marked_at
        and a.withdrawn_at is null
      order by a.created_at
      limit 1
    ) end
  from marks k
  left join lateral (
    select a.id from public.attendance_absences a
    where a.athlete_id = k.profile_id
      and k.day between a.from_day and a.to_day
      and a.created_at <= k.marked_at
      and (a.withdrawn_at is null or a.withdrawn_at > k.marked_at)
    order by a.created_at
    limit 1
  ) e on true
  order by k.day, k.session_id, k.profile_id;
$$;
revoke execute on function public.attendance_absence_marks(date, date) from public, anon;
grant execute on function public.attendance_absence_marks(date, date) to authenticated;

-- Each reported absence overlapping the period, with its reason, who reported
-- it (the athlete or a parent or guardian) and when. Withdrawn ones are
-- included with when they were withdrawn, because one withdrawn after the
-- register still explains that session. Never the details the family typed.
create or replace function public.absence_report_details(p_from date, p_to date)
returns table (
  id uuid,
  athlete_id uuid,
  from_day date,
  to_day date,
  category text,
  category_order int,
  reported_as text,
  reported_at timestamptz,
  withdrawn_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.athlete_id, a.from_day, a.to_day, c.name, c.sort_order,
    a.reported_as, a.created_at, a.withdrawn_at
  from public.attendance_absences a
  left join public.absence_categories c on c.id = a.category_id
  where public.can_read_reports()
    and a.from_day <= p_to
    and a.to_day >= p_from
  order by a.from_day, a.athlete_id, a.created_at;
$$;
revoke execute on function public.absence_report_details(date, date) from public, anon;
grant execute on function public.absence_report_details(date, date) to authenticated;

commit;
