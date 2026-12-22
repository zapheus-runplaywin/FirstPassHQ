# Attendance

**Rule prefix:** ATT

## Intent

Coaches and managers record who came to each session quickly, and families tell the club in advance when an athlete will be away, so an unexplained absence stands out. Attendance is part of an athlete's record: the athlete and their parents see their own, never anyone else's.

## Rules

### ATT-1 Taking attendance
Coaches and managers take attendance for a squad or team they lead, naming the session (often from the calendar or the session's page) and marking each athlete present or absent; athletes reported away start as Absent. Marking works courtside: each athlete has a tick and a cross at least 44 points each way, **Mark rest present** and **Save** stay at the bottom of the screen, and a session the calendar already names is one line with **Change**. It folds by itself only then, never while a name is being typed, once marking has begun, or while its event still needs an answer. For whole-squad and club events, any coach, manager, committee member or admin can take attendance for any current squad or the whole club. Sessions in the future are refused; a coach with a lapsed check can't take or correct attendance.
- Decided: Matt, 7 October 2026 (#29); pre-filled and from the session page #302; courtside layout: Matt, 22 December 2026, UX review item 3 ("Build all 16")
- Code: `db:save_attendance`, `db:can_take_attendance`, `db:attendance_roster`, `src/lib/attendance.ts`, `src/components/attendance-register.tsx`
- Tests: `supabase/tests/attendance-and-check-ins.sql::coach takes squad attendance`, `supabase/tests/attendance-and-check-ins.sql::session in the future refused`, `supabase/tests/attendance-and-check-ins.sql::committee takes club event attendance`, `supabase/tests/attendance-and-check-ins.sql::coach with a lapsed check cannot take attendance`, `e2e/specs/coach-attendance.spec.ts::an athlete reported away starts as Absent, and the coach marks the rest`, `e2e/specs/session.spec.ts::a coach takes attendance from the session`, `src/lib/__tests__/attendance.test.ts`, `src/__tests__/attendance-new-screen.test.tsx::the session on one line`, `src/components/__tests__/attendance-register.test.tsx::a tick and a cross for each athlete, each at least 44 points, named for a screen reader`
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
Admins, and committee members with a current check (REG-6), get an attendance report for a period and chosen squads and teams. On screen its totals are Sessions, Athletes, Attendance (present marks out of all marks), Present, Explained absences, Unexplained absences and Reported absences; tapping one lists the records behind it (REG-8): each absence at a session with its athlete, reason and who reported it and when, and each reported absence with its days, reason, who reported it and the sessions it covered. Each squad or team lists its athletes' totals with the sessions they missed and why, absences by reason name their athletes, and athletes with an unexplained absence are in red. The PDF prints across the page: for each squad or team, a row per athlete with a column per session (P present, E explained, U unexplained, a dash where they weren't on that register) and then their totals, the session columns running on over more pages when they don't fit (12 a page) with the totals after the last; then every session, every absence at a session, every reported absence and the totals by reason. **By squad or team** has every squad and team covered, and those with no attendance taken in the period are in red and counted in a total, **Squads and teams with none taken**, so a register nobody took doesn't look like a clean one. "This season" starts on the first day of the month the club sets (CLUB-7; May unless changed). Each absence shows its reason from the club's list and, in quote marks with it, the details the athlete or family typed, if any (up to 200 characters), in the lists of absences on screen and in the PDF; the totals by reason and the table of sessions don't show them. Its readers already see the details in Attendance, and the report-an-absence form says so.
- Decided: Matt, 22 December 2026, thread "Improve attendance absence report" ("Include it if there is room", the details typed with an absence)
- Decided: Matt, 19 December 2026, thread "Improve attendance absence report" ("can we make the report more detailed including absence reasons given and list the athletes against each reported absence", "The report should show a column for each session and then totals", "The report may have to be landscape rather than portrait"); none taken and the season's start, Matt, 22 December 2026 (admin reports review, "Go on all")
- Superseded: 19 December 2026 (#484): it showed the reason only, never the details a family typed
- Superseded: Matt, 9 October 2026 (#78); reasons #128: admins get an attendance report with absence reasons counted by reason, as a PDF; "This season" always started on 1 May (9 October 2026, #78), replaced 22 December 2026
- Code: `db:absence_report_details`, `db:absence_report_typed_details`, `db:attendance_absence_marks`, `src/lib/reports.ts::attendanceReport`, `src/app/admin/reports/attendance.tsx`, `src/lib/season-start.ts`
- Tests: `src/lib/__tests__/reports.test.ts::prints a column per session, P, E, U or a dash, then the totals`, `src/lib/__tests__/reports.test.ts::splits many sessions across pages, with the totals after the last`, `src/lib/__tests__/reports.test.ts::lists each absence at a session against its athlete, with the reason or a report made too late`, `src/lib/__tests__/reports.test.ts::lists each reported absence with its reason and the sessions it covered, and the details typed under the reason`, `src/lib/__tests__/reports.test.ts::sums the reported absences by reason in the club’s order, naming the athletes`, `src/__tests__/report-screens.test.tsx::lists the explained absences against their athletes, with the reason and who reported it`, `src/lib/__tests__/pdf.test.ts::leaves out a section laid out only for the screen, and prints one only for the PDF`, `supabase/tests/explained-absences.sql::admin reads the details a family typed`, `supabase/tests/explained-absences.sql::committee with a lapsed check reads no details`, `supabase/tests/explained-absences.sql::coach reads no details here`, `supabase/tests/committee-reports.sql`, `src/__tests__/absence-report-screen.test.tsx`, `src/lib/__tests__/report-gaps.test.ts::lists every squad and team, with the ones nobody took in red`, `src/lib/__tests__/report-gaps.test.ts::counts them in a figure that opens them`, `src/__tests__/report-screens.test.tsx::shows the squads and teams with no attendance taken`, `src/__tests__/report-screens.test.tsx::starts this season on the month the club set`
- Guide: [Reports](../user-guide.md#reports)
- Manual: `reports`

### ATT-9 Explained or unexplained is locked in when the register is taken
An athlete marked absent is an explained absence when they, or a parent or guardian, reported an absence covering that day before the coach marked them absent and hadn't withdrawn it by then; otherwise it is unexplained. It is locked in by the mark: an absence reported afterwards is still accepted and seen by the coaches, but leaves that session unexplained (the report shows the late report beside it), and withdrawing an absence afterwards leaves it explained. Only the coach changing the mark (present, then absent again) works it out again from then; saving the register without changing a mark keeps it. The report-an-absence form says so when a day already past is chosen. Only admins and committee members with a current check read it, through the report.
- Decided: Matt, 19 December 2026, thread "Improve attendance absence report" ("Differentiate between explained and unexplained absences. If the coach marks as absent then that locks this difference in, the athlete can't update later.")
- Code: `db:attendance_absence_marks`, `db:save_attendance`, `src/app/attendance/absence.tsx`
- Tests: `supabase/tests/explained-absences.sql::reported before the register: explained`, `supabase/tests/explained-absences.sql::reported after the register: still unexplained`, `supabase/tests/explained-absences.sql::withdrawn after the register: still explained`, `supabase/tests/explained-absences.sql::withdrawn before the register: unexplained`, `supabase/tests/explained-absences.sql::a mark the coach changes is worked out again: explained by Kai''s report`, `supabase/tests/explained-absences.sql::saving the register again without changing a mark keeps it unexplained`, `supabase/tests/explained-absences.sql::committee with a lapsed check sees no marks`, `supabase/tests/explained-absences.sql::athlete sees no marks, not even their own`, `src/__tests__/absence-report-screen.test.tsx::says a register already taken stays unexplained, only for days already past`
- Guide: [Reports](../user-guide.md#reports), [Your attendance and absences](../user-guide.md#your-attendance-and-absences)
- Manual: `reports`, `attendance-and-absences`

### ATT-10 One attendance record for each calendar event
A register taken for a calendar event is linked to it, and each event has one register for each squad, team or the whole club: a second one is refused, and the take-attendance screen says the event already has its record and opens it (or saves the new one as a different session, linked to no event). The screen links the event on now, the one the register was opened from, or one picked from the group's recent events still without attendance (the last 14 days up to the end of today, newest first, at most 6); "Not a calendar event" lets go of it. When a typed session name has a date in it (14/12, 14 Dec, 14th December 2026, 2026-12-14; day before month; a day with no year is the latest one up to today), the screen asks whether it is that day's event and links it on Yes. A register already saved with no event asks, for whoever may correct it, whether it is one of the group's events on the day in its name (or the day it was held); linking it moves it to the event's time and keeps every mark. Registers with no event still save, and older apps keep saving them.
- Decided: Matt, 21 December 2026, thread "Improve attendance absence report" ("Link the attendance to a calendar entry, one attendance per entry, where possible. Maybe show recent events without an attendance to choose from. Also if the title includes a Date, look at the date for a Relevant event and ask if it's a match.")
- Code: `db:save_attendance`, `db:attendance_events_taken`, `db:attendance_session_event_key`, `src/lib/attendance-events.ts`, `src/lib/use-attendance-events.ts`, `src/app/attendance/new.tsx`, `src/app/attendance/[id].tsx`
- Tests: `supabase/tests/attendance-calendar-events.sql::the register is linked to the event`, `supabase/tests/attendance-calendar-events.sql::a second register for the same event and squad is refused`, `supabase/tests/attendance-calendar-events.sql::the same event for another team is a register of its own`, `supabase/tests/attendance-calendar-events.sql::a register with no event still saves (five arguments, older apps)`, `supabase/tests/attendance-calendar-events.sql::linking kept every mark`, `supabase/tests/attendance-calendar-events.sql::linking another register to an event that has one is refused`, `supabase/tests/attendance-calendar-events.sql::a coach with a lapsed check cannot link a register`, `supabase/tests/attendance-calendar-events.sql::an athlete learns nothing about registers`, `src/lib/__tests__/attendance-events.test.ts`, `src/__tests__/attendance-new-screen.test.tsx::an event that already has its attendance says so, opens that record and is not saved twice`, `src/__tests__/attendance-new-screen.test.tsx::offers recent events still without attendance, newest first, leaving out ones that have it`, `src/__tests__/attendance-new-screen.test.tsx::a date in the name asks whether it is that day’s event, and links it on Yes`, `src/__tests__/attendance-screens.test.tsx::asks whether an unlinked register is one of the events on its day, and links the one chosen`
- Guide: [Taking attendance](../user-guide.md#taking-attendance)
- Manual: `taking-attendance`

### ATT-11 Athletes count from the day they joined
An athlete's absences from before the day they were added to a squad or team don't count. A register taken late, for a session before an athlete joined that squad or team, leaves them off; the attendance report leaves out an absent mark at a squad's or team's session from before the athlete joined it, and the days of a reported absence from before the athlete joined the first of the report's squads and teams. Present marks always count, whole-club sessions have every approved athlete as before, and an athlete no longer in the squad or team is left as they are. The joining day is the club day the athlete was added (the team member row's `created_at`); only admins and committee members with a current check read it, through the report.
- Decided: Matt, 21 December 2026, thread "Improve attendance absence report" ("Exclude absences for dates prior to the athlete being added to the team.")
- Code: `db:attendance_roster`, `db:athlete_team_joins`, `src/lib/reports.ts::leaveOutBeforeJoining`, `src/app/admin/reports/attendance.tsx`, `src/app/attendance/new.tsx`
- Tests: `supabase/tests/attendance-calendar-events.sql::a register for a session before Kai joined leaves Kai out`, `supabase/tests/attendance-calendar-events.sql::a register from the day Kai joined has Kai`, `supabase/tests/attendance-calendar-events.sql::committee with a lapsed check reads none`, `supabase/tests/attendance-calendar-events.sql::a coach reads none here`, `src/lib/__tests__/leave-out-before-joining.test.ts`, `src/__tests__/report-screens.test.tsx::leaves out absences from before an athlete joined the team (ATT-11)`, `src/__tests__/attendance-new-screen.test.tsx::offers recent events still without attendance, newest first, leaving out ones that have it`
- Guide: [Taking attendance](../user-guide.md#taking-attendance), [Reports](../user-guide.md#reports)
- Manual: `taking-attendance`, `reports`
