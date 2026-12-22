-- The details typed with a reported absence, for the attendance report (Matt,
-- 22 December 2026, thread "Improve attendance absence report": "Include it if
-- there is room."; docs/specs/attendance.md, ATT-8).
--
-- The report showed only the reason from the club's list. Its readers (admins,
-- and committee members with a current check) already see the details in
-- Attendance, and the form tells whoever reports an absence that they do.
--
-- Additive: one new function with the readers and period of
-- absence_report_details, which stays as it is for older apps. No table,
-- column or stored row changes.

begin;

create or replace function public.absence_report_typed_details(p_from date, p_to date)
returns table (absence_id uuid, details text)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, trim(a.reason)
  from public.attendance_absences a
  where public.can_read_reports()
    and a.from_day <= p_to
    and a.to_day >= p_from
    and nullif(trim(a.reason), '') is not null
  order by a.from_day, a.id;
$$;
revoke execute on function public.absence_report_typed_details(date, date) from public, anon;
grant execute on function public.absence_report_typed_details(date, date) to authenticated;

commit;
