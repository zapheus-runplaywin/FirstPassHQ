# Selections

**Rule prefix:** SEL

## Intent

Selection assessments turn a club's paper assessment sheet into a running record: coaches add to an athlete's picture bit by bit during a selection round (Matt, 23 November 2026: "allow coaches to add to the overall assessment bit by bit, building a picture over time"), sign an independent summary, and the head coach decides what an athlete and their parents are told. Selections affect children's sport and are often disputed, so the process is auditable without exposing what selectors wrote: admins see how the work was done, never what was said; committee auditors may read everything in the rounds they audit; athletes and parents see only what the head coach releases, and can't reply.

Matt asked for it to be quick for coaches to get around (#284, #288), and accepted every decision in the plan https://claude.ai/artifact/9EmvFeHT6CT2jWGa6D29Nf.

## Rules

### SEL-1 Off until an admin turns it on
Selection assessments are a club feature switch, off by default. With it off, nobody (selectors, auditors or admins) can reach rounds, criteria or game evidence.
- Decided: Matt, 23 November 2026 (#281)
- Code: `db:selection_assessments_on`
- Tests: `supabase/tests/selection-assessments.sql::the feature starts off`, `supabase/tests/selection-criteria-sets.sql::an admin with the switch off is refused the list`, `supabase/tests/selection-auditors.sql::nobody reads with the switch off: auditor`, `supabase/tests/selection-game-evidence.sql::with the feature off a selector is told nothing`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-2 Rounds, panels and observations
An admin opens a round for a squad or team, for a year at most, with a phase and round number; two rounds can't cover the same athletes on the same days. The round keeps its own copy of the criteria, so they never change under it. Its panel starts as the group's coaches; an admin can add other coaches, admins, or guests with a current check (never managers, physios, the committee, athletes or parents). Panel members add short observations: where it was seen (training, a game, a trial, on video or somewhere else), the criteria, an optional step on the scale, and a line of evidence (needed when there's no rating), dated inside the round. A selector never assesses their own child.
- Decided: Matt, 23 November 2026 (#281); phase, round and no overlaps 27 November (#321); Video 27 December 2026 ("Those, plus fitness results and Video")
- Code: `db:admin_save_selection_round`, `db:admin_add_selection_panel_member`, `db:save_assessment_observation`, `db:check_selection_round_overlap`, `db:can_assess_athlete`, `src/lib/assessments.ts`
- Tests: `supabase/tests/selection-assessments.sql::a round is a year at most`, `supabase/tests/selection-assessments.sql::the panel starts as the squad`, `supabase/tests/selection-assessments.sql::the choices leave out managers, physios, the committee, athletes and parents`, `supabase/tests/selection-assessments.sql::Jordan is left off Morgan`, `supabase/tests/selection-assessments.sql::with no rating it needs evidence`, `supabase/tests/selection-round-rules.sql::moving its dates is refused while it still overlaps`, `src/lib/__tests__/assessments.test.ts`, `src/lib/__tests__/assessments-rounds.test.ts`, `src/__tests__/assessments-screens.test.tsx`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`, `selection-admin`

### SEL-3 Admins see how the work was done, never what was said
Admins set rounds up and get an audit report of who wrote how much, about whom and when, with no ratings, evidence, criteria rated, summary words or feedback words; for internal notes they get one count per round. The committee, managers, physios, other coaches, athletes and parents see nothing of a round's assessments.
- Decided: Matt, 23 November 2026 (#281, #283, #286); admins counts only once auditors exist 27 November (#322)
- Code: `db:admin_selection_audit`, `db:admin_selection_rounds`, `src/components/selection-audit-report.tsx`
- Tests: `supabase/tests/selection-assessments.sql::the audit report carries no evidence, ratings or criteria`, `supabase/tests/selection-assessments.sql::the list carries no ratings or evidence`, `supabase/tests/selection-internal-notes.sql::an admin off the panel is refused the summary`, `src/__tests__/selection-audits-screens.test.tsx`
- Guide: [Selections for admins](../user-guide.md#selections-for-admins)
- Manual: `selection-reports`

### SEL-4 Criteria sets
An admin keeps any number of named criteria sets (names up to 60 characters, unique whatever their capitals), each for every squad and team or for chosen ones. A round picks its set when it opens and keeps its own copy. A set a round has used is archived, never deleted.
- Decided: Matt, 27 November 2026 (#320)
- Code: `db:admin_save_criteria_set`, `db:admin_archive_criteria_set`, `db:admin_delete_criteria_set`, `db:criteria_set_fits`
- Tests: `supabase/tests/selection-criteria-sets.sql::a name another set has is refused, whatever its capitals`, `supabase/tests/selection-criteria-sets.sql::a round opened before sets counts as a use of it`, `supabase/tests/selection-register.sql::a set that is gone is deleted`, `src/__tests__/criteria-sets-screens.test.tsx`
- Guide: [Selections for admins](../user-guide.md#selections-for-admins)
- Manual: `selection-admin`

### SEL-5 Dates and reminders
An admin gives a round its dates (steps such as "Observations complete" or "Teams named") and marks each done; who marked it and how late is kept, and a date taken off stays in the audit with who took it off. The panel gets a to-do for a date due within 7 days or overdue, and in the last 14 days for athletes with nothing written. "Observations complete" and "Panel meeting" start as the panel's only, because they are the selectors' own steps; the admin can share them. The round's athletes and their verified parents see the criteria and the dates the admin chose to share, never observations, ratings or counts. A panel member sees how many of the group's sessions an athlete attended during the round, never an absence reason.
- Decided: Matt, 23 November 2026 (#282: "If the app can build in process milestones and dates to help remind coaches that might be useful"); the panel's own steps start unshared, Matt, 27 December 2026 ("All 14 changes", selections review item 7)
- Code: `db:admin_save_selection_milestone`, `db:selection_round_dates`, `db:athlete_round_attendance`, `db:my_selection_todos`, `src/lib/assessments.ts`
- Tests: `supabase/tests/selection-dates.sql::dates taken off stay, marked with who took them off`, `supabase/tests/selection-dates.sql::an admin adds a date due in 8 days, kept from athletes`, `supabase/tests/selection-dates.sql::who marked it done is kept, and how late it was`, `src/lib/__tests__/selection-dates.test.ts`, `src/__tests__/selection-dates-screens.test.tsx::the selectors’ own step, as the panel’s only`
- Guide: [Your child's selection](../user-guide.md#your-childs-selection)
- Manual: `selection`

### SEL-6 Signed summaries, independent until signed
Each selector writes one summary per athlete: a step for the criteria they rate, a recommendation from the club's list, strengths, development priorities, comments, and internal notes beside criteria. Signing locks it. A selector sees the other selectors' summaries of an athlete only once they've signed their own. The head coach or an admin can reopen a signed summary; every signing and reopening is kept. Admins see who signed for whom and when, never the words.
- Decided: Matt, 23 November 2026 (#283); internal notes 27 November (#325)
- Code: `db:save_assessment_summary`, `db:reopen_assessment_summary`, `db:selection_round_summaries`, `src/lib/assessments.ts`
- Tests: `supabase/tests/selection-summaries.sql::nobody may write their own`, `supabase/tests/selection-summaries.sql::it is unsigned, with its words kept`, `supabase/tests/selection-summaries.sql::a step outside 1 to 3 is refused`, `src/lib/__tests__/selection-summaries.test.ts`, `src/__tests__/selection-summaries-screens.test.tsx`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-7 Internal notes are never released
Internal notes live in their own column, so nothing that feeds athletes, parents, reports or the register can pick them up. The panel (others only once their own summary is signed) and the round's auditors read them; admins get a count; athletes and parents never see them, even after a release.
- Decided: Matt, 27 November 2026 (#325: "internal notes never released, panel and auditors read")
- Code: `db:released_assessment_json`
- Tests: `supabase/tests/selection-internal-notes.sql::the athlete sees no note anywhere`, `supabase/tests/selection-internal-notes.sql::the parent sees no note anywhere`, `supabase/tests/selection-internal-notes.sql::after release again, the athlete sees no note`, `src/lib/__tests__/selection-internal-notes.test.ts`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-8 Feedback and released assessments, with no replies
The head coach of the round's group writes feedback (what went well, what to work on), a draft only they see until they share it. Shared feedback is read by the athlete and, for an under 18, their verified parents at the same time, and by the panel. The head coach can also release an athlete's assessment from their own signed summary: only the parts they tick, never an observation, evidence or another selector's summary. Nobody can reply. The head coach can take either back (reopening the summary takes a release back); every share, release, taking back and first read is kept. Admins and auditors see the record, admins never the words. What an athlete reads is filtered in the database.
- Decided: Matt, 23 November 2026 (#286); release 27 November (#324); both on one screen, called sharing, 27 December 2026 (SEL-24)
- Code: `db:save_assessment_feedback`, `db:withdraw_assessment_feedback`, `db:release_assessment`, `db:withdraw_assessment_release`, `db:my_released_assessments`, `db:my_selection_feedback`, `src/lib/assessments.ts`, `src/components/released-assessment.tsx`
- Tests: `supabase/tests/selection-feedback.sql::sharing with nothing written is refused`, `supabase/tests/selection-feedback.sql::the first read stays the first`, `supabase/tests/selection-feedback.sql::it is a draft again, unread, with its words kept`, `supabase/tests/selection-release.sql::the head coach releases Jordan`, `supabase/tests/selection-release.sql::releasing again while released is refused`, `src/lib/__tests__/assessment-release.test.ts`, `src/lib/__tests__/selection-feedback.test.ts::asks the head coach to talk first, and names an under 18’s verified parents and guardians as readers`, `src/__tests__/selection-feedback-screens.test.tsx`, `src/__tests__/selection-release-screens.test.tsx`
- Guide: [Your child's selection](../user-guide.md#your-childs-selection)
- Manual: `selection`

### SEL-9 Independent selectors
A guest on a panel, with no other role and in no squad, is marked Independent on the round and in the audit; a guest who also coaches, or is in a squad, is not.
- Decided: Matt, 23 November 2026 (#289)
- Code: `db:is_independent_selector`
- Tests: `supabase/tests/selection-independent.sql::the round: the guest is independent`, `supabase/tests/selection-independent.sql::a guest who is also a coach is not independent (round)`, `supabase/tests/selection-independent.sql::a guest in a squad is not independent (audit)`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-10 The panel sees game evidence
The panel sees which games an athlete played during the round, and each selector who can assess the athlete sees the athlete's own figures from games recorded in FirstPass Vantage between the round's first and last day, and the athlete's moments (video markers) in them. This widened "coaches only" for game stats, by Matt's decision. A selector taken off the panel is told nothing; never for their own child; the athlete and parents are told nothing new.
- Decided: Matt, 23 November 2026 (#287: the whole panel sees an athlete's game stats during the round); video markers 24 November (#290)
- Code: `db:selection_round_games`, `db:goal_game_stats_access`
- Tests: `supabase/tests/selection-game-evidence.sql::a selector taken off the panel is told nothing`, `supabase/tests/selection-game-evidence.sql::nor is an admin taken off it`, `src/__tests__/selection-games-screens.test.tsx`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `video-markers`

### SEL-11 Committee auditors
An admin puts one or more committee members with a current check on a round as its auditors. They read everything in that round (never their own child's or their own assessment) and change nothing. Their sign-off once it has finished is the one thing they write (SEL-31). An auditor whose check lapses, who is stood down or leaves the committee reads nothing.
- Decided: Matt, 27 December 2026 ("Both", the auditor's sign-off)
- Superseded: Matt, 27 November 2026 (#322), when an auditor wrote nothing at all
- Code: `db:admin_add_selection_auditor`, `db:audits_selection_round`, `db:auditor_athlete_assessment`, `db:can_audit_athlete`
- Tests: `supabase/tests/selection-auditors.sql::an athlete under 18 is refused`, `supabase/tests/selection-auditors.sql::an auditor whose check lapsed reads nothing`, `supabase/tests/selection-auditors.sql::a stood-down auditor reads nothing`, `supabase/tests/selection-auditors.sql::an auditor no longer on the committee reads nothing`, `supabase/tests/selection-auditors.sql::a coach on the panel gets none of the auditor`
- Guide: [Auditing a selection round](../user-guide.md#auditing-a-selection-round)
- Manual: `selection-auditors`

### SEL-12 The round record and the season's register
Admins (and a round's auditors) read a round's record: the criteria it used, where the set stands now, and every change. Admins read the season's Selection register: rounds, panels, auditors, counts, criteria sets and deleted rounds. Both carry staff names, counts and dates only, never an athlete's name or anything a selector wrote.
- Decided: Matt, 27 November 2026 (#323)
- Code: `db:admin_selection_round_record`, `db:admin_selection_register`
- Tests: `supabase/tests/selection-register.sql::sets with their round counts`, `supabase/tests/selection-register.sql::released counts current releases: none yet`, `src/lib/__tests__/selection-register.test.ts`, `src/__tests__/selection-register-screens.test.tsx`
- Guide: [Selections for admins](../user-guide.md#selections-for-admins)
- Manual: `selection-reports`

### SEL-13 Editing and deleting rounds
Admins edit a round's description (up to 500 characters) and squad or team; the group can change only until assessing starts, and the overlap and order rules still apply. A round that isn't running and has nothing written can be deleted; a round with assessments is refused, never cascaded. A short record of a deleted round (names, dates, changes, never an athlete) stays in the register.
- Decided: Matt, 27 November 2026 (#327)
- Code: `db:admin_delete_selection_round`, `db:admin_selection_round_deletions`
- Tests: `supabase/tests/selection-round-edit-delete.sql::a description over 500 characters is refused`, `supabase/tests/selection-round-edit-delete.sql::moving onto overlapping days of the same squad is refused`, `supabase/tests/selection-round-edit-delete.sql::the deleted rounds table has row level security`, `src/lib/__tests__/selection-navigation.test.ts`
- Guide: [Selections for admins](../user-guide.md#selections-for-admins)
- Manual: `selection-admin`

### SEL-14 Rounds are kept a year by default
A round, with its panel history, dates and observations, is removed a year after it ends unless the club chooses longer (up to 7 years), only while "Remove old records" is on, and never while a concern names anyone assessed in it.
- Decided: Matt, 23 November 2026 (#282)
- Code: `db:purge_expired_assessments`, `db:assessment_keep_months`, `db:admin_set_assessment_keep_months`
- Tests: `supabase/tests/assessment-retention.sql::with Remove old records off the clean-up says so`, `supabase/tests/assessment-retention.sql::turned on, it removes the one round past a year`, `supabase/tests/assessment-retention.sql::kept 2 years, a round that ended 13 months ago stays`
- Guide: [Record keeping](../user-guide.md#record-keeping)
- Manual: `keeping-records`

### SEL-15 Closing a round comes last
Closing a round stops sharing (SEL-24), so the app says closing comes last. When athletes in the round have had neither, it says how many before it closes, by count and never by name, and the admin can close it anyway. A closed round can be opened again.
- Decided: Matt, 27 December 2026 ("All 14 changes", selections review item 1)
- Superseded: until 27 December 2026 the Edit tab said to close the round once the teams were named, which came before feedback
- Code: `db:admin_selection_round_not_told`, `src/lib/assessments.ts::closeRoundLine`, `src/app/admin/assessments/round.tsx`
- Tests: `supabase/tests/selection-feedback.sql::the count is every athlete less those with feedback shared`, `supabase/tests/selection-feedback.sql::counting is not reading anyone`, `supabase/tests/selection-release.sql::an athlete whose assessment is released has been told`, `src/__tests__/assessments-screens.test.tsx::asks first when feedback is still to come`
- Guide: [Selections for admins](../user-guide.md#selections-for-admins)
- Manual: `selection-admin`

### SEL-16 A selector's words are never lost
Next, and going back, save a summary or feedback as a draft, never signed or shared. A summary also saves at each of its steps: the step still changes if the save fails, with the reason shown and the words kept to try again. Going on to another athlete, or going back, stays with the reason when it can't be saved; going back a second time leaves without them. Reading the screen again never replaces unsaved words, and a summary only looked at is not saved.
- Decided: Matt, 27 December 2026 ("All 14 changes", selections review item 2)
- Code: `src/hooks/use-draft-kept.ts`, `src/app/assessments/summary.tsx`, `src/app/assessments/feedback.tsx`, `src/lib/assessments.ts::summaryChanged`
- Tests: `src/__tests__/selection-summaries-screens.test.tsx::saves what was typed as a draft first, never signed`, `src/__tests__/selection-summaries-screens.test.tsx::moves on and says so when a step can’t be saved, then tries again at the next`, `src/__tests__/selection-summaries-screens.test.tsx::stays once when it can’t save, and leaves the second time`, `src/__tests__/selection-feedback-screens.test.tsx::saves a draft on the way back`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-17 One main button for each athlete
On an athlete's assessment the main button is the next job: add an observation while the round runs, the member's own summary once it is started or in the round's last week, then Share with athlete for a head coach who has signed and told the athlete nothing. The other jobs stay on the screen as smaller buttons.
- Decided: Matt, 27 December 2026 ("All 14 changes", selections review item 3)
- Code: `src/lib/assessments.ts::nextAthleteJob`, `src/app/assessments/athlete.tsx`
- Tests: `src/__tests__/selection-summaries-screens.test.tsx::the main button is the next job for the athlete`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-18 A round's list says one thing about each athlete
Each athlete on the panel's list has one line: the next thing they need from this member (nothing written yet, a summary to sign or finish, feedback to share for the head coach, nothing for 14 days), or, when they need nothing, what has been shared or how much is written. The filters above it are All, Nothing written, Summary to sign and, for the head coach, To share (signed for, nothing shared or released); a filter with nobody in it isn't offered. A to-do about the round opens the list on the athletes it counted. The search is folded away until it's tapped. It still never shows a rating, a score or an order.
- Decided: Matt, 27 December 2026 ("All 14 changes", selections review item 4)
- Superseded: until 27 December 2026 each athlete showed how much was written, the groups covered, every summary signed and any feedback, on up to three lines
- Code: `src/lib/assessments.ts::athleteRow`, `src/lib/assessments.ts::athleteFilters`, `src/app/assessments/round.tsx`, `src/lib/todos.ts`
- Tests: `src/lib/__tests__/assessments.test.ts::asks only the head coach to share, until something has been`, `src/lib/__tests__/selection-navigation.test.ts::offers To share to the head coach alone, for athletes they signed for and have told nothing`, `src/__tests__/selection-summaries-screens.test.tsx::opens on the filter a to-do asked for, and on everyone if nobody is left in it`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-19 An observation is a few taps
The criteria are picked one group at a time from a short list: a tap says the observation shows it, and a step on the scale is optional. A new observation can be saved with the next athlete on the list opened in one press, on an empty form that keeps only where and when. Changing or correcting one doesn't offer that.
- Decided: Matt, 27 December 2026 ("All 14 changes", selections review item 8)
- Code: `src/app/assessments/observe.tsx`, `src/lib/assessments.ts::toggleSeen`, `src/lib/assessments.ts::nextAthlete`
- Tests: `src/__tests__/assessments-screens.test.tsx::shows one group at a time, and a scale only for what was tapped`, `src/__tests__/assessments-screens.test.tsx::starts the next athlete with an empty form and says the last one was saved`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-20 A summary is written in steps
A summary is short steps: ratings, recommendation (left out when the club lists none), words, then a page that reads it all back and says what's still missing. The main button stays at the foot of the screen, and signing asks once more before it locks.
- Decided: Matt, 27 December 2026 ("All 14 changes", selections review item 9)
- Code: `src/lib/assessments.ts::summarySteps`, `src/app/assessments/summary.tsx`
- Tests: `src/lib/__tests__/selection-summaries.test.ts::is written in four steps, or three when the club lists no recommendations`, `src/__tests__/selection-summaries-screens.test.tsx::signs only after a second, clearly worded press`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-21 A round opens in steps, all at once
An admin opens a round in five short steps: squad or team with its criteria, when it runs, selectors, auditor, then a page that reads it all back. Nothing is saved until the last step, and then the round, its dates, its selectors and its auditors are saved together or not at all, under the same rules as adding each on its own (SEL-2, SEL-5, SEL-7): only people with a current check, never the same person as selector and auditor, never overlapping another round. Selectors and an auditor can still be added later; a running round that lacks dates, selectors or an auditor says what is still to do at the top of its page. The choice of people shows names and roles only.
- Decided: Matt, 27 December 2026 ("All 14 changes", selections review item 5)
- Code: `db:admin_set_up_selection_round`, `db:admin_selection_setup_people`, `src/lib/assessments.ts::stillToDo`, `src/app/admin/assessments/open.tsx`
- Tests: `supabase/tests/selection-set-up.sql`, `src/__tests__/criteria-sets-screens.test.tsx::opens a round with everything in it at once, and goes to it`, `src/__tests__/criteria-sets-screens.test.tsx::shows the database’s refusal and stays, with everything still chosen`, `src/__tests__/criteria-sets-screens.test.tsx::never offers someone twice, or without a check, and says who is waiting on one`, `src/lib/__tests__/selection-dates.test.ts::names what is missing, and nothing once it is set up or closed`
- Guide: [Selections for admins](../user-guide.md#selections-for-admins)
- Manual: `selection-admin`

### SEL-22 The usual dates come suggested
HQ suggests a day for each of the six usual steps from the round's first and last day: criteria shared on the first day, trials a quarter of the way in, observations complete on the last day, the panel meeting 3 days after, teams named 7 and feedback 14. The admin can change a day, who sees it, or leave one out, and the ones kept are added in one go; an open round with no dates offers the same. The panel's own steps start as the panel's only (SEL-5).
- Decided: Matt, 27 December 2026 ("All 14 changes", selections review item 6)
- Code: `db:admin_add_selection_dates`, `src/lib/assessments.ts::usualDates`, `src/components/round-form.tsx`, `src/app/admin/assessments/usual-dates.tsx`
- Tests: `supabase/tests/selection-set-up.sql`, `src/lib/__tests__/selection-dates.test.ts::are the usual six in order on suggested days, the panel’s own steps kept from athletes`, `src/__tests__/selection-dates-screens.test.tsx::adds the ones kept, in one go, then goes back`
- Guide: [Selections for admins](../user-guide.md#selections-for-admins)
- Manual: `selection-admin`

### SEL-23 One set of words
The app says the same thing the same way on every screen. The feature is **Selections**; an athlete's or parent's own view of it is **Selection**. The people who assess a round are its **selectors** (called the panel until 27 December 2026, and still in the database and these rules). What a selector writes on a day is an **observation**, their signed view is a **summary**, and what the head coach tells the athlete is **feedback**. A round goes by its own name, with its phase and round number in its details; one with no name goes by its numbers, and the season's register shows both so two rounds called the same are told apart. Naming a team and the recommendations a new criteria set starts with use the same words: Final team, Training partner, Not selected this time. A club's own recommendations, and dates already on a round, keep the words they were saved with. Ticks and arrows are drawn icons (UI-22).
- Decided: Matt, 27 December 2026 ("All 14 changes", selections review item 10)
- Superseded: until 27 December 2026 the feature was Selection assessments, its people the panel, and a round was shown everywhere as "Phase 1, Round 2 · Trials" (#321)
- Code: `src/lib/assessments.ts::roundTitle`, `src/lib/assessments.ts::roundNumbers`, `src/lib/assessments.ts::roundRecordTitle`, `src/lib/club.tsx`, `src/app/admin/team/[id].tsx`
- Tests: `src/lib/__tests__/assessments-rounds.test.ts::is the round’s own name, with the phase and round for its details`, `src/lib/__tests__/assessments-rounds.test.ts::keeps both in the season’s register, so two rounds called the same are told apart`, `src/lib/__tests__/selection-words.test.ts::no selections screen says panel or shows a typed tick`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-24 Share with athlete, on one screen
The head coach tells an athlete how they went on one screen: what went well and what to work on in their own words and, only if they choose to add it, parts of their own signed summary (SEL-8 says which). Both are shared together or not at all, and taken back together; one shared earlier stays as it is when the other is added. Before anything is shared the app reminds the head coach to talk to the athlete first, so the app is never first to tell someone, and says who will read it. Once the head coach has signed their own summary (SEL-6), what the other selectors signed (recommendation, strengths and priorities) is folded on the same screen to help them write; it is marked as never shown to the athlete, and nothing from it is shared or copied. Every selector's own summary stays as they signed it, for the selectors and the round's auditors, and nothing is averaged or merged. The auditor reads what was shared, and every sharing and taking back, on one tab. Sharing with every athlete signed for in one go stays, for parts of the summary only.
- Decided: Matt, 27 December 2026 ("All 14 changes", selections review item 12); keeping each selector's record apart while giving the athlete one message, Matt's question the same day
- Superseded: until 27 December 2026 feedback and releasing an assessment were two screens, shared one at a time, with no reminder to talk first
- Code: `db:share_with_athlete`, `db:take_back_from_athlete`, `src/app/assessments/feedback.tsx`, `src/components/share-parts.tsx`, `src/lib/assessments.ts::shareWarning`, `src/lib/assessments.ts::sharedStatusLine`, `src/app/audits/athlete.tsx`
- Tests: `supabase/tests/selection-share.sql::and the words weren''t shared by themselves`, `supabase/tests/selection-share.sql::everything is taken back in one go`, `src/__tests__/selection-release-screens.test.tsx::adds none of the summary until the head coach chooses to`, `src/__tests__/selection-release-screens.test.tsx::puts none of another selector’s words in what is shared or previewed`, `src/__tests__/selection-feedback-screens.test.tsx::asks the head coach to talk first and says who will read it before sharing`, `src/__tests__/selection-audits-screens.test.tsx::shows the head coach’s words, the parts of the summary and every sharing and taking back on one tab`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-25 The athlete's screen says how it works first
An athlete's or parent's Selection starts with what was shared, then how selections work in a few lines (selectors watch across the round, no score or ranking, the head coach tells each athlete how they went), then the rounds. A parent's card on Today names the child it is about. When the club has shared no dates it says so, with nothing to open.
- Decided: Matt, 27 December 2026 ("All 14 changes", selections review, the athlete's and parent's screens)
- Code: `src/app/selection.tsx`, `src/lib/assessments.ts::selectionInfoLabel`
- Tests: `src/__tests__/selection-feedback-screens.test.tsx::says there is no score, and how they will hear, above the rounds`, `src/__tests__/selection-feedback-screens.test.tsx::says when no dates are shared, with nothing to open`, `src/lib/__tests__/assessments-rounds.test.ts::says whose it is on a parent’s card, and nothing extra on the athlete’s own`
- Guide: [Selection](../user-guide.md#selection)
- Manual: `selection`

### SEL-26 What everyone signed
A selector reads, for each athlete they have signed a summary of, who else has signed and what each recommended. It is by name, athletes in alphabetical order, with nothing counted, added up, scored or ranked, and an athlete they haven't signed for isn't in it, so each view stays independent (SEL-6). Tapping an athlete opens the summaries. Looking is kept in an under 18's record views.
- Decided: Matt, 27 December 2026 ("All 14 changes", selections review item 13)
- Code: `db:selection_round_signed`, `src/app/assessments/signed.tsx`, `src/lib/proposed-teams.ts`
- Tests: `supabase/tests/selection-proposed-teams.sql::only the athlete the member signed for is listed`, `supabase/tests/selection-proposed-teams.sql::with no words, steps, counts or totals`, `supabase/tests/selection-proposed-teams.sql::looking is kept in an under 18''s record views`, `src/__tests__/selection-teams-screens.test.tsx::names each selector and what they recommended, and opens the summaries`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-27 The head coach proposes a team, an admin confirms it
The head coach of a round's squad or team sends an admin the places they propose for a team, or who stays in the squad (SEL-29): names and places, never a recommendation or a reason. Nothing in the team changes and no athlete or parent is told until an admin confirms it; the round's other selectors are asked whether they agree (SEL-33) and its auditors see it (SEL-34) (TEAM-3 stands: only admins name teams). The admin can change places before confirming, or send it back; the head coach can take it back until it is answered, and a new one replaces one still waiting. A head coach never proposes a place for themselves or their own child: the admin is told whose place is left to them. Who sent and answered each proposal, when, and whether the admin changed it, is kept with the round, so a round a team was proposed from is closed, never deleted. Saving any team first says who joins, leaves or changes place, and reminds the admin that everyone in it sees it at once.
- Decided: Matt, 27 December 2026 ("All 14 changes", selections review item 14); the other selectors and the auditors see it, Matt, 28 December 2026 ("Both")
- Superseded: until 28 December 2026 no other selector was told of a proposed team before an admin confirmed it
- Code: `db:propose_team`, `db:take_back_team_proposal`, `db:selection_round_proposals`, `db:admin_team_proposal`, `db:admin_confirm_team_proposal`, `db:admin_send_back_team_proposal`, `src/app/assessments/propose.tsx`, `src/app/admin/team/[id].tsx`, `src/lib/proposed-teams.ts`
- Tests: `supabase/tests/selection-proposed-teams.sql::the team hasn''t changed`, `supabase/tests/selection-proposed-teams.sql::their own child is refused`, `supabase/tests/selection-proposed-teams.sql::nothing a selector wrote`, `supabase/tests/selection-proposed-teams.sql::now the team changes`, `src/__tests__/selection-teams-screens.test.tsx::sends names and places after asking once, with nothing sent before`, `src/__tests__/admin-groups-screens.test.tsx::changes nothing until the admin uses it, then confirms it with the team`, `src/lib/__tests__/todos.test.ts::asks an admin to check a proposed team, and its head coach to send one again (SEL-27)`
- Guide: [Squads, teams and selections](../user-guide.md#squads-teams-and-selections)
- Manual: `squads-and-selections`

### SEL-28 A round keeps everyone who was in it
An athlete who leaves a squad or team, however it happens, stays in each of its rounds that had started and that they were in, for the same selectors and auditors: their summary can be finished, the head coach can share with them, and the register and audit report still count them. The list says they aren't in the squad now. They are in no round that hadn't started, can't be proposed for a team, and a selector isn't asked about one nobody wrote about. A selector who is their parent still can't see them. Someone who comes back is an ordinary athlete again, listed once. A deleted account is in no round.
- Decided: Matt, 27 December 2026 ("Those, plus fitness results and Video", cutting an expressions of interest squad)
- Superseded: until 27 December 2026 an athlete who left the squad dropped out of its rounds at once, and only the record stayed
- Code: `db:selection_round_people`, `db:keep_in_selection_rounds`, `db:in_selection_round`, `src/lib/assessments.ts::athleteRow`
- Tests: `supabase/tests/selection-squad-cut.sql::the round under way keeps those who left, marked`, `supabase/tests/selection-squad-cut.sql::a round not started has only who stayed`, `supabase/tests/selection-squad-cut.sql::so does the round before, without someone who joined after it`, `supabase/tests/selection-squad-cut.sql::and shares feedback with them`, `supabase/tests/selection-squad-cut.sql::a deleted account is in no round`, `supabase/tests/selection-assessments.sql::an athlete who left the squad stays open to the panel of the round they were in`, `src/__tests__/selection-teams-screens.test.tsx::keeps an athlete who has left the squad, said beside their name, without asking for more about them (SEL-28)`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-29 An admin cuts a squad on one screen
After a squad's rounds an admin chooses who isn't staying on one screen, by hand or from who the head coach proposed stays (sent, taken back, sent back and kept like a proposed team, SEL-27). Everyone starts as staying. Confirming names who leaves and says someone should have talked to them first; then they leave the squad and its teams, and any captaincy there, together or not at all. Nobody is deleted: they stay members of the club, and their rounds keep them (SEL-28). Parents follow their child. Someone in the squad on a temporary place isn't part of a cut, an admin never cuts themselves, and no notification is sent.
- Decided: Matt, 27 December 2026 ("Those, plus fitness results and Video", an expressions of interest squad cut after phase 1)
- Code: `db:admin_cut_squad`, `db:propose_team`, `src/app/admin/cut/[id].tsx`, `src/components/team/group-page.tsx`, `src/lib/proposed-teams.ts::cutWarning`
- Tests: `supabase/tests/selection-squad-cut.sql::those not staying have left the squad`, `supabase/tests/selection-squad-cut.sql::someone who isn''t its athlete stops it all`, `supabase/tests/selection-squad-cut.sql::everyone is still a member of the club`, `supabase/tests/selection-squad-cut.sql::which is kept as a change`, `src/__tests__/admin-groups-screens.test.tsx::starts with everyone staying, and names who leaves before anything changes`, `src/__tests__/selection-teams-screens.test.tsx::proposes who stays in the squad itself, with one place and nobody who has left (SEL-29)`, `src/__tests__/team-screens.test.tsx::offers an admin a squad’s cut while selection rounds are on, never a team’s (SEL-29)`
- Guide: [Squads, teams and selections](../user-guide.md#squads-teams-and-selections)
- Manual: `squads-and-selections`

### SEL-30 A round's selectors see tests done during it
While the club has Tests and records on, an athlete's assessment has a Tests tab with that athlete's own checked results from the days of the round. Only a selector who can assess the athlete sees it, never their own child's, and not the auditors. An under 18 has no lift there (FIT-7), nobody has a body weight or a ratio (FIT-14), and nothing is ranked or compared (FIT-8). Looking is kept in an under 18's record views.
- Decided: Matt, 27 December 2026 ("Those, plus fitness results and Video", rounds that are fitness testing)
- Code: `db:athlete_round_tests`, `src/app/assessments/athlete.tsx`
- Tests: `supabase/tests/selection-squad-cut.sql::a selector sees an under 18''s checked results from the round, and no lift`, `supabase/tests/selection-squad-cut.sql::never for body weight, or who recorded it`, `supabase/tests/selection-squad-cut.sql::never their own child''s`, `src/__tests__/selection-games-screens.test.tsx::lists the results from the round, in the order given, ranking nothing`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-31 An auditor signs each round off
Once a round's last day has passed, it is closed, or a squad or team is proposed from it (SEL-35), each of its auditors says whether what was shared and the squad or team fit what was signed (SEL-34), then signs it off: No concerns, or Something to follow up with a note (up to 500 characters). It is in their to-dos until they do, for 60 days. Something to follow up goes to the admins, one of whom writes how it was followed up, once. An auditor can sign again: the newer one counts and every one is kept. Neither note names an athlete: the screen says so and the database refuses one with the full name of an athlete in the round. Only admins and the round's auditors read them, and nobody but an auditor of the round signs, an admin included. The audit report starts with Things to check, in counts.
- Decided: Matt, 27 December 2026 ("Both"); the two questions and signing once something is proposed, Matt, 28 December 2026
- Superseded: until 28 December 2026 a round could be signed off only after its last day or once closed, with no question about what was signed
- Code: `db:sign_off_selection_round`, `db:selection_round_findings_list`, `db:admin_follow_up_finding`, `db:names_round_athlete`, `src/components/round-sign-off.tsx`, `src/components/round-findings.tsx`, `src/lib/selection-findings.ts`
- Tests: `supabase/tests/selection-sign-off.sql::not while the round runs`, `supabase/tests/selection-sign-off.sql::an athlete''s name is refused`, `supabase/tests/selection-sign-off.sql::the newer one counts and the first is kept`, `supabase/tests/selection-sign-off.sql::the auditor can''t answer their own`, `supabase/tests/selection-sign-off.sql::who can''t sign off after that`, `src/lib/__tests__/selection-findings.test.ts`, `src/__tests__/selection-audits-screens.test.tsx::needs a note for something to follow up`
- Guide: [Auditing a selection round](../user-guide.md#auditing-a-selection-round)
- Manual: `selection-auditors`

### SEL-32 The season's report for the committee
An admin builds a short report on the season's selections to share with the whole committee: things to check, how each round was run, what the auditors found and how it was followed up, and the squads and teams put forward, with how many selectors agree, who confirmed each and when, and whether that was before an auditor signed off (SEL-33 to SEL-35). It names no athlete and holds nothing a selector wrote. If the sign-offs can't be read the report isn't shown, so it never says there are none by mistake.
- Decided: Matt, 27 December 2026 ("Both")
- Code: `db:admin_selection_season_outcomes`, `db:admin_selection_register`, `src/app/admin/assessments/committee.tsx`, `src/lib/selection-findings.ts::committeeReport`
- Tests: `supabase/tests/selection-sign-off.sql::no athlete is named and nothing written is in it`, `supabase/tests/selection-sign-off.sql::an athlete told twice counts once`, `src/lib/__tests__/selection-findings.test.ts`, `src/__tests__/selection-audits-screens.test.tsx::shows no report when the sign-offs can’t be read, so it never says there are none`
- Guide: [Selections for admins](../user-guide.md#selections-for-admins)
- Manual: `selection-reports`

### SEL-33 Each selector says whether they agree with what was proposed
Once a head coach proposes a squad or team, every other selector of the round is asked to say Agree, or Don't agree with a reason (up to 500 characters). They see the proposed places only once they have signed a summary for every athlete they can assess who is still in the round, so their own view comes first (SEL-6). Their own child is never shown, and the app says only that someone was left out. Not agreeing never stops an admin. A selector can answer again until it is confirmed or sent back, each answer is kept, and one who is later taken off the panel still counts. A changed proposal asks everyone again. The head coach counts as agreeing, because they sent it. The head coach and the round's auditors read who said what and why, except a reason that names the reader's own child; admins and the committee get counts. A proposal from before this isn't counted.
- Decided: Matt, 28 December 2026 ("Both", after asking "how does the committee know it is a shared and agreed view?")
- Code: `db:selector_round_proposals`, `db:answer_team_proposal`, `db:team_proposal_answers_for`, `db:selection_left_to_sign`, `src/app/assessments/agree.tsx`, `src/components/selector-answers.tsx`, `src/lib/proposed-teams.ts::agreementLine`
- Tests: `supabase/tests/selection-agreement.sql::so nobody''s place is shown`, `supabase/tests/selection-agreement.sql::their children are nowhere in it`, `supabase/tests/selection-agreement.sql::a disagreement needs a reason`, `supabase/tests/selection-agreement.sql::the disagreement still counts`, `supabase/tests/selection-agreement.sql::an auditor doesn''t read a reason that names their own child`, `supabase/tests/selection-agreement.sql::an admin gets counts only`, `src/__tests__/selection-teams-screens.test.tsx::asks for their own summaries first, showing nobody’s place`, `src/__tests__/selection-teams-screens.test.tsx::needs a reason not to agree, and keeps it when it can’t be sent`, `src/lib/__tests__/todos.test.ts`
- Guide: [Selections](../user-guide.md#selections)
- Manual: `selection-assessments`

### SEL-34 An auditor compares what was decided and said with what was signed
A round's auditor sees, for each athlete, what every selector signed beside what the head coach told them and the place they were proposed and confirmed for; and, for each squad or team, who agrees and each place beside every selector's recommendation. The places as an admin confirmed them are kept with the proposal, so a change shows. Nothing is scored. HQ points out only a place an admin changed and where no other selector agrees with the head coach (SEL-36): the auditor judges. When they sign off they say whether what athletes were told, and the squad or team, fit what was signed. Something that doesn't fit is always Something to follow up. Never their own child, and looking is kept in an under 18's record views.
- Decided: Matt, 28 December 2026 ("Both", after asking "how does the auditor correlate the selector feedback against the summarised version from the head coach?")
- Code: `db:auditor_round_proposals`, `db:auditor_athlete_places`, `db:keep_confirmed_places`, `db:sign_off_selection_round`, `src/app/audits/athlete.tsx`, `src/components/audit-proposals.tsx`, `src/components/round-sign-off.tsx`, `src/lib/selection-findings.ts::fitLines`
- Tests: `supabase/tests/selection-agreement.sql::each athlete''s place and confirmed place, never their own child''s`, `supabase/tests/selection-agreement.sql::beside what each selector recommended`, `supabase/tests/selection-agreement.sql::something that didn''t fit isn''t No concerns`, `src/__tests__/selection-audits-screens.test.tsx::puts what each selector signed beside what the athlete was told and their place (SEL-34)`, `src/__tests__/selection-audits-screens.test.tsx::always follows up something that doesn’t fit what was signed`
- Guide: [Auditing a selection round](../user-guide.md#auditing-a-selection-round)
- Manual: `selection-auditors`

### SEL-35 An admin is warned before confirming what no auditor has signed off
An admin about to confirm a proposed squad or team is told when no auditor has signed the round off since it was proposed, when the round has no auditor, or when an auditor raised something not followed up; and when a selector doesn't agree or hasn't answered. They are told again at the last step, and it never stops them. The committee's report says when one was confirmed before an auditor signed off. So that the sign-off can cover who was picked, an auditor can sign as soon as something is proposed, and is asked again when one is proposed later, an admin changes it, or the round ends after they signed. Changing a squad or team by hand, with nothing proposed, warns of none of this.
- Decided: Matt, 28 December 2026 (a warning, not a block)
- Code: `db:team_proposal_audit`, `db:team_proposal_audited_first`, `db:selection_round_ready_to_sign`, `db:my_selection_todos`, `src/lib/proposed-teams.ts::beforeConfirming`, `src/app/admin/team/[id].tsx`, `src/app/admin/cut/[id].tsx`
- Tests: `supabase/tests/selection-agreement.sql::a sign-off from before it doesn''t cover it`, `supabase/tests/selection-agreement.sql::an admin can confirm it with a change, before the auditor and whoever hasn''t agreed`, `supabase/tests/selection-agreement.sql::and the report says it wasn''t signed off first`, `src/__tests__/admin-groups-screens.test.tsx::warns that the auditor hasn’t signed off and who doesn’t agree, in counts, and never stops the admin (SEL-33, SEL-35)`, `src/__tests__/selection-audits-screens.test.tsx::can be signed before the last day once a squad or team is proposed (SEL-35)`
- Guide: [Squads, teams and selections](../user-guide.md#squads-teams-and-selections)
- Manual: `squads-and-selections`

### SEL-36 Where no other selector agrees with the head coach
When a head coach's decision about an athlete is one no other selector recommended, HQ asks the head coach why before they can send the squad or team, and lists it for the round's auditors as "Head coach's view differs from the other selectors", with the reason. It works both ways: someone placed whom nobody else recommended for that place, and someone left out whom others recommended. At least one other selector must have signed for them, and one who agrees is enough for it not to be listed. HQ never calls it bias, never counts it against anyone and never blocks anything: it is a decision to look at again, and the auditor judges. The starting recommendations (Final team, Training partner, Not selected) are compared with the place decided; a club's own words are compared with what the head coach signed. Someone in no team is compared only once every team of the round has been proposed. The head coach is asked only about athletes they have signed for, so the others' views stay independent (SEL-6); anyone else is listed with no reason. The head coach's own child is the admin's decision and is never listed. Only the head coach and the auditors read a reason, an auditor never about their own child; the committee gets how many, and other selectors, admins, athletes and parents are told nothing of it.
- Decided: Matt, 29 December 2026 ("Yes", after asking whether only the head coach rating an athlete highly is "a reasonable test for bias")
- Code: `db:team_proposal_differences`, `db:recommended_place`, `db:round_teams_all_proposed`, `db:propose_team`, `db:auditor_round_proposals`, `src/lib/proposed-teams.ts::noOtherAgrees`, `src/app/assessments/propose.tsx`, `src/components/audit-proposals.tsx`
- Tests: `supabase/tests/selection-differences.sql::the head coach can''t send it without saying why`, `supabase/tests/selection-differences.sql::the auditor is shown it, and not where another selector agrees`, `supabase/tests/selection-differences.sql::leaving out someone the others recommended needs a reason too`, `supabase/tests/selection-differences.sql::an auditor isn''t shown their own child`, `supabase/tests/selection-differences.sql::another selector isn''t shown the reason`, `supabase/tests/selection-differences.sql::nor is an admin`, `supabase/tests/selection-differences.sql::and never who or why`, `src/lib/__tests__/proposed-teams.test.ts::finds it in either direction, and not once one agrees`, `src/__tests__/selection-teams-screens.test.tsx::asks why before it can be sent, for someone placed and someone left out`
- Guide: [Auditing a selection round](../user-guide.md#auditing-a-selection-round)
- Manual: `selection-auditors`

### SEL-37 Selector mode opens one round on a club tablet
An admin can hand a club tablet to a guest selector. From the round's Selectors tab the admin picks the guest and how long it lasts (2, 4, 8 or 12 hours) and starts selector mode. The admin is signed out of that tablet first (their notifications too; their other devices stay signed in), and if that fails it doesn't start. The tablet then opens that round and nothing else, as that guest: the same screens, the same rules (on the round, a current check, never their own child) and the same record of who looked at an under 18. It has no sign-in: it holds a random token, of which the database keeps only a hash, and one function answers to it, through a fixed list. A PDF can't be made on it, and game stats don't show. **Log out** is the only way out. It leads to sign-in, never back to the admin, and ends only the tablet: the guest's or admin's other devices aren't touched. It also ends when its time is up, after five wrong PINs, when an admin ends it from their own phone, when the guest gets another tablet, or as soon as the guest stops being a selector of the round, their check runs out or Selections is turned off. Only for guests; everyone else signs in themselves. Stopping someone switching to another app is the tablet's own setting (Guided Access on an iPad, app pinning on Android).
- Decided: Matt, 29 December 2026 ("Sounds great", to an admin signing in, choosing the round and the guest, and being signed out; "Log out sounds better" for the only way out)
- Code: `supabase/migrations/20261229100000_selector_mode.sql`, `db:admin_start_selector_mode`, `db:selector_mode_call`, `db:selector_mode_answer`, `db:admin_end_selector_mode`, `src/lib/selector-tablet.ts`, `src/lib/use-selector-mode.ts`, `src/app/selector-mode.tsx`, `src/components/selector-mode-start.tsx`, `src/components/selector-tablet-frame.tsx`, `src/app/_layout.tsx`
- Tests: `supabase/tests/selector-mode.sql::someone with no tablet is told nothing`, `supabase/tests/selector-mode.sql::another round doesn''t`, `supabase/tests/selector-mode.sql::their own child doesn''t open either`, `supabase/tests/selector-mode.sql::the look at an under 18 is recorded as the guest''s`, `supabase/tests/selector-mode.sql::a check that runs out ends it`, `supabase/tests/selector-mode.sql::an admin can, from their own phone`, `supabase/tests/selector-mode.sql::and logs itself out`, `src/__tests__/selector-mode-screens.test.tsx::starts it for the guest, off their own notifications and sign-in first`, `src/__tests__/selector-mode-screens.test.tsx::doesn’t start while the admin is still signed in here`, `src/__tests__/selector-mode-screens.test.tsx::opens nothing of the admin’s if their sign-in was left behind, and signs it out`, `src/__tests__/selector-mode-screens.test.tsx::is asked twice, and nothing leads back`, `src/lib/__tests__/selector-tablet.test.ts`, `scripts/test-check-migration-security.py`
- Guide: [Selector mode on a club tablet](../user-guide.md#selector-mode-on-a-club-tablet)
- Manual: `selector-mode`

### SEL-38 A guest signs with their own PIN
The guest chooses a PIN of four numbers when they are handed the tablet, before anything opens. It is kept only as a hash, can't be one that is easy to guess, and is forgotten when selector mode ends. A summary is signed with it, and the database checks it, so nobody who picks the tablet up can sign for them. It is also asked for when the tablet has not been used for ten minutes or the app is left; what was being written is still there afterwards. Five wrong PINs in a row log the tablet out. For admins and the round's auditors HQ keeps who had each tablet, which admin handed it to them, when, how it ended and how many summaries were signed on it, never what was written.
- Decided: Matt, 29 December 2026 ("Sounds great", to a guest setting a PIN and signing with it)
- Code: `db:selector_mode_call`, `db:selection_round_tablets`, `db:forget_signed_tablet`, `src/components/selector-lock.tsx`, `src/components/pin-field.tsx`, `src/app/assessments/summary.tsx`, `src/lib/selector-mode.ts::roundTabletLine`
- Tests: `supabase/tests/selector-mode.sql::before a PIN is chosen it opens nothing`, `supabase/tests/selector-mode.sql::so nothing was signed`, `supabase/tests/selector-mode.sql::in the guest''s name, with the tablet it was signed on`, `supabase/tests/selector-mode.sql::15 minutes unused locks it`, `supabase/tests/selector-mode.sql::the fifth logs it out`, `supabase/tests/selector-mode.sql::the auditor can`, `src/__tests__/selector-mode-screens.test.tsx::is asked for after ten minutes untouched, over the screen as it was`, `src/__tests__/selector-mode-screens.test.tsx::needs the guest’s PIN, sent with the summary and then cleared`, `src/lib/__tests__/selector-tablet.test.ts::asks again once the PIN is entered, so nothing typed is lost`
- Guide: [Selector mode on a club tablet](../user-guide.md#selector-mode-on-a-club-tablet)
- Manual: `selector-mode`

### SEL-39 A guest selector needs no account
An admin can add a guest selector by name and date of birth, checked against ID, with no email and no sign-in. They must be 18 or over, are only ever a Guest, and can't be chosen for a round until their Working With Children Check is recorded, like any selector (SEL-2). They use HQ only on a club tablet in selector mode.
- Decided: Matt, 29 December 2026 ("Sounds great", to a guest already in HQ with a current check needing no Google or Apple account)
- Code: `db:admin_add_guest_selector`, `db:admin_save_member_before_own_record`, `src/components/selector-mode-start.tsx`, `src/app/admin/[id].tsx`
- Tests: `supabase/tests/selector-mode.sql::they are an approved guest and nothing else`, `supabase/tests/selector-mode.sql::who can''t sign in`, `supabase/tests/selector-mode.sql::and to be 18 or over`, `supabase/tests/selector-mode.sql::never with a role that needs the app`, `supabase/tests/selector-mode.sql::without a check they can''t be a selector`, `supabase/tests/no-sign-in-athletes.sql`, `src/__tests__/selector-mode-screens.test.tsx::adds a guest with no account, then goes to their page for their check`
- Guide: [Selector mode on a club tablet](../user-guide.md#selector-mode-on-a-club-tablet)
- Manual: `selector-mode`
