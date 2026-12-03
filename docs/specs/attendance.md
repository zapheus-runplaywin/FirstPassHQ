# Attendance

**Rule prefix:** ATT

## Intent

Coaches and managers record who came to each session quickly, and families tell the club in advance when an athlete will be away, so an unexplained absence stands out. Attendance is part of an athlete's record: the athlete and their parents see their own, never anyone else's.

## Rules

### ATT-1 Taking attendance
Coaches and managers take attendance for a squad or team they lead, naming the session (often from the calendar or the session's page) and marking each athlete present or absent; athletes reported away start as Absent. For whole-squad and club events, any coach, manager, committee member or admin can take attendance for any current squad or the whole club. Sessions in the future are refused; a coach with a lapsed check can't take or correct attendance.
- Decided: Matt, 7 October 2026 (#29); pre-filled and from the session page #302
- Code: `db:save_attendance`, `db:can_take_attendance`, `db:attendance_roster`, `src/lib/attendance.ts`, `src/components/attendance-register.tsx`
- Tests: `supabase/tests/attendance-and-check-ins.sql::coach takes squad attendance`, `supabase/tests/attendance-and-check-ins.sql::session in the future refused`, `supabase/tests/attendance-and-check-ins.sql::committee takes club event attendance`, `supabase/tests/attendance-and-check-ins.sql::coach with a lapsed check cannot take attendance`, `e2e/specs/coach-attendance.spec.ts::an athlete reported away starts as Absent, and the coach marks the rest`, `e2e/specs/session.spec.ts::a coach takes attendance from the session`, `src/lib/__tests__/attendance.test.ts`
- Guide: [Taking attendance](../user-guide.md#taking-attendance)
- Manual: `taking-attendance`

### ATT-2 A warning, not a block, for a session within 3 hours
When attendance is taken within 3 hours of another session for the same group, the taker is warned about it so the same session isn't recorded twice.
- Decided: Matt, 7 October 2026 (#29)
- Code: `db:nearby_attendance_sessions`
- Tests: `supabase/tests/attendance-and-check-ins.sql::manager is warned about the session an hour ago`, `supabase/tests/attendance-and-check-ins.sql::nothing within 3 hours of tomorrow`
- Guide: [Taking attendance](../user-guide.md#taking-attendance)
- Manual: `taking-attendance`

### ATT-3 Who sees attendance
Coaches, the committee and admins see athletes' attendance records; managers see the sessions of the squads and teams they manage, and anyone sees sessions they took, to check and correct them. Physios don't see attendance.
- Decided: Matt, 7 October 2026 (#29); family attendance 13 October 2026 (#109)
- Code: `db:athlete_attendance_summary`, `db:can_see_attendance_session`, `db:visible_attendance_sessions`
- Tests: `supabase/tests/attendance-and-check-ins.sql::committee counts the adult athlete`, `supabase/tests/attendance-and-check-ins.sql::manager sees no attendance records`, `supabase/tests/family-attendance.sql::physio does not see attendance`
- Guide: [Attendance records](../user-guide.md#attendance-records)
- Manual: `attendance-records`

### ATT-4 Families see their own attendance and report absences
An athlete and their parents (until 18) see the athlete's own sessions and whether they were present, never anyone else on the register. Either can report an absence in advance or up to 14 days after, with a reason from the club's list and optional details.
- Decided: Matt, 13 October 2026, child-safety finding 12 (#109)
- Code: `db:report_absence`, `db:withdraw_absence`, `db:athlete_attendance`, `db:my_absences`, `src/lib/absences.ts`
- Tests: `supabase/tests/family-attendance.sql::athlete does not see another athlete`, `supabase/tests/family-attendance.sql::guardian cannot see the register`, `supabase/tests/family-attendance.sql::more than 14 days back refused`, `supabase/tests/family-attendance.sql::guardian of an adult cannot report an absence`, `e2e/specs/parent.spec.ts::a guardian sees their child in Family and reports them away tomorrow`, `src/lib/__tests__/absences.test.ts`
- Guide: [Your attendance and absences](../user-guide.md#your-attendance-and-absences)
- Manual: `attendance-and-absences`

### ATT-5 Absence reasons are the club's list, never deleted
Absences have a reason from a list the club keeps, starting with eleven (Planned holidays, Personal illness, Caring duties, Planned event, National team, Volunteering, West Coast Fever, Representative or elite program, School or uni exam, Work commitment, Other). Admins turn reasons off and add their own; a reason is never deleted, so absences keep theirs. Injured is not an absence reason: injured athletes come and are shown as injured (ATT-6).
- Decided: Matt, 15 October 2026 (#128); elite program reason 20 October 2026 (#164, I16)
- Code: `db:absences_on`, `src/app/admin/absence-reasons.tsx`
- Tests: `supabase/tests/absence-categories.sql::starting list has 11 reasons in order`, `supabase/tests/absence-categories.sql::admin cannot delete a reason`, `supabase/tests/absence-categories.sql::a turned-off reason is refused`, `supabase/tests/absence-categories.sql::coach cannot add a reason`
- Guide: [Absence reasons](../user-guide.md#absence-reasons)
- Manual: `absence-reasons`

### ATT-6 Injured athletes show on the register
Everyone who takes attendance sees which athletes are injured on the day and when they are expected back, without any injury details (a manager still can't see the injury itself).
- Decided: Matt, 15 October 2026 (#128: "everyone taking attendance sees it")
- Code: `db:injured_on`
- Tests: `supabase/tests/absence-categories.sql::manager sees Jordan injured today with return date`, `supabase/tests/absence-categories.sql::manager still cannot see the injury itself`, `supabase/tests/absence-categories.sql::injured_on has no details columns`
- Guide: [Taking attendance](../user-guide.md#taking-attendance)
- Manual: `taking-attendance`

### ATT-7 Coaches review new and withdrawn absences
Coaches and managers are told about new and withdrawn absences in their groups through an absence review to-do, which clears once they mark them reviewed. A coach with an expired check, and an admin who doesn't coach the squad, don't get it; a coach-parent's own report isn't on their list.
- Decided: Matt, 16 October 2026 (#129)
- Code: `db:absences_to_review`, `db:mark_absences_reviewed`
- Tests: `supabase/tests/absence-reviews.sql::coach sees the new absence with its reason`, `supabase/tests/absence-reviews.sql::coach with an expired check does not`, `supabase/tests/absence-reviews.sql::admin who does not coach the squad does not`, `supabase/tests/absence-reviews.sql::their own report is not on their list`
- Guide: [Taking attendance](../user-guide.md#taking-attendance)
- Manual: `attendance-records`

### ATT-8 The attendance report
Admins get an attendance report with absence reasons, as a PDF.
- Decided: Matt, 9 October 2026 (#78); reasons #128
- Code: `db:absence_report`, `src/app/admin/reports`
- Tests: `supabase/tests/committee-reports.sql`, `src/__tests__/absence-report-screen.test.tsx`
- Guide: [Reports](../user-guide.md#reports)
- Manual: `reports`
