# Wellbeing and training load

**Rule prefix:** WB

## Intent

Daily check-ins and session logs let athletes tell their coaches how they are, and let a coach start a conversation before a problem grows. They are private like injuries: the athlete, their parents and their coaches see an athlete's own answers; nobody else sees a name. The committee, admins and physios see only averages, and only once enough athletes have checked in that nobody can be picked out. Training load prompts are conversation starters resting on published sources, never predictions and never for selection, medical or return-to-play decisions.

## Rules

### WB-1 Daily check-in
Once a day an athlete rates sleep, soreness, stress and mood from 1 (bad) to 5 (good), with an optional note, in four taps on a sheet over Today. Every answer is a word button, never a number ("Very stressed" to "Very relaxed"), and the athlete, their parents and their coaches read answers back in those words: a low one is said as the athlete said it ("Very stressed, low mood"), never as "Low stress", which reads as calm. Coaches also see a short bar for each answer of a flagged athlete. Averages stay numbers out of 5, saying 5 is best. A score of 2 or less flags them to their coaches. Only athletes check in. Check-ins are a club feature switch.
- Decided: Matt, 7 October 2026 (#31); sheet over Today #306; answers in words both ways: Matt, 22 December 2026, UX review item 1 ("Build all 16")
- Superseded: number buttons 1 to 5 with words at the ends, and scores read back as "Sleep 4 · Soreness 2" and "Low stress" (until 22 December 2026), because a coach could read a very stressed athlete as calm
- Code: `db:save_check_in`, `src/lib/check-ins.ts`, `src/components/check-in-sheet.tsx`, `src/components/check-in-scale.tsx`, `src/components/check-in-bars.tsx`
- Tests: `supabase/tests/attendance-and-check-ins.sql::admin cannot check in`, `e2e/specs/athlete-check-in.spec.ts::an athlete does the daily check-in in four taps, on a sheet over Today`, `src/lib/__tests__/check-ins.test.ts`, `src/__tests__/check-in-sheet.test.tsx`, `src/__tests__/check-in-screen.test.tsx`, `src/lib/__tests__/check-ins.test.ts::never says "low stress" for someone who is very stressed`, `src/components/__tests__/check-in-scale.test.tsx`
- Guide: [Daily check-in](../user-guide.md#daily-check-in)
- Manual: `daily-check-in`

### WB-2 Who sees a check-in
An athlete's check-ins are seen by the athlete, their verified parents (until 18) and their coaches (for an under 18, only with a parent's data consent, CS-11). Managers, the committee and admins never read them.
- Decided: Matt, 7 October 2026 (#31); consent #96
- Code: `db:can_view_check_ins`, `db:visible_check_in_athletes`, `db:check_in_board`
- Tests: `supabase/tests/attendance-and-check-ins.sql::manager reads no check-ins`, `supabase/tests/attendance-and-check-ins.sql::committee reads no check-ins`, `supabase/tests/consents.sql::coach board leaves the child out`, `supabase/tests/consents.sql::coach now sees the answers`, `src/__tests__/check-ins-screens.test.tsx::tells a coach under-18s show once a guardian consents, when the board is empty`
- Guide: [Athletes' check-ins](../user-guide.md#athletes-check-ins)
- Manual: `coach-check-ins`

### WB-3 Averages show from 3 athletes, never names
The committee, admins and physios see only counts and averages for a group, shown on a day 3 or more athletes checked in and hidden otherwise. They never see who checked in.
- Decided: Matt, 17 October 2026 (#144: from 3, because teams have 11 or 12 athletes); first set at 5 on 12 October (#90)
- Superseded: averages from 5 with a 5-apart rule (12 October 2026, #90), replaced by from 3 with no apart rule (17 October 2026, #144)
- Code: `db:check_in_overview`, `db:check_in_summary`, `db:check_in_trend`
- Tests: `supabase/tests/check-in-averages-from-3.sql::committee overview shows 3 check-ins`, `supabase/tests/check-in-averages-from-3.sql::committee overview hides 2 check-ins`, `supabase/tests/check-in-averages-from-3.sql::no existing check-ins lost`
- Guide: [Check-in averages](../user-guide.md#check-in-averages)
- Manual: `check-in-averages`

### WB-4 Session logs
An athlete logs each training session, game or gym session: minutes and how hard it felt (session RPE 1 to 10). Minutes times effort is the load. Logs are seen exactly as check-ins are (WB-2), never by teammates, the committee or admins, and are removed with check-ins under Keeping records. No Strava. Test results (times, distances, lifts) are a separate feature, Tests and records (FIT-1), and never go in a session log.
- Decided: Matt, 23 October 2026 (#179, R10: "Session log beside check-ins"); test results moved to their own feature, 11 December 2026 (milestones design, FIT-1)
- Superseded: until 11 December 2026 this rule said "No Strava or testing results", when HQ kept no test results anywhere
- Code: `db:save_session_log`, `db:delete_session_log`, `src/lib/session-logs.ts`
- Tests: `supabase/tests/session-logs.sql::an adult athlete logs training`, `supabase/tests/session-logs.sql::eight days ago is refused`, `supabase/tests/session-logs.sql::signed-in members cannot insert directly`, `src/lib/__tests__/session-logs.test.ts`, `src/__tests__/session-log-screens.test.tsx`
- Guide: [Training sessions](../user-guide.md#training-sessions)
- Manual: `training-sessions`

### WB-5 Training load prompts
Off until an admin turns on "Training load flags", which needs Daily check-ins. Prompts, each resting on a source the app names: the 7-day against 28-day load ratio, exponentially weighted ("1.5 or more", the default, "above 1.3", or off; only once the athlete logged in each of the 3 weeks before); an under 18 whose last 7 days add up to more hours than their age (on unless turned off); a session logged while injured with restrictions; and low check-ins alongside any of these. Fitness, fatigue and form charts are drawn for adults only.
- Decided: Matt, 28 October 2026, thread "Check load management feature coverage" (#194)
- Code: `db:load_numbers`, `db:coach_load_flags`, `db:admin_set_load_monitoring`, `db:load_monitoring_settings`, `src/lib/load-monitoring.ts`, `src/lib/load-sources.ts`
- Tests: `supabase/tests/load-monitoring.sql::the hours flag defaults to on`, `supabase/tests/load-monitoring.sql::a sharp rise is over 1.5`, `supabase/tests/load-monitoring.sql::a committee member sees no one`, `src/lib/__tests__/load-monitoring.test.ts`, `src/__tests__/load-monitoring-screens.test.tsx::draws no fitness chart for an under 18`
- Guide: [Training load](../user-guide.md#training-load)
- Manual: `training-load`

### WB-6 Who sees load prompts
Coaches of the athlete (with data consent for an under 18) see every flag and mark "Talked with them", which closes the flags for 7 days with an optional note only coaches read. The athlete sees their own flags and who talked with them. Parents see nothing until a coach has talked with the athlete, then the date, the coach and what it was about, never the note or the numbers. Admins, the committee and teammates see no names. Patterns go to the Child Safety Officer (SG-12).
- Decided: Matt, 28 October 2026 (#194)
- Code: `db:review_load_flag`, `db:athlete_load`
- Tests: `supabase/tests/load-monitoring.sql::the coach doesn`, `supabase/tests/load-monitoring.sql::a parent sees no live flags or numbers`, `supabase/tests/load-monitoring.sql::a parent never sees the note`, `supabase/tests/load-monitoring.sql::an admin sees no one`, `supabase/tests/load-monitoring.sql::a teammate sees no one`
- Guide: [Your child's training load](../user-guide.md#your-childs-training-load)
- Manual: `childs-training-load`
