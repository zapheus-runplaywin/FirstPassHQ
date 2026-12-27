# Tests and personal bests

**Rule prefix:** FIT

## Intent

A high-performance club tests its athletes: the yo-yo, the Bronco, time trials and lifts. Matt wants goals to achieve, not competition over the wrong measures, and no comparing juniors, "not even" inside their own team. So HQ keeps each athlete's results, personal bests and the goals their coach sets them, and shows them only to the athlete, a junior's parents, their coaches and admins. Nothing is ranked and there are no leaderboards. The one exception is open club records (part 2b): one record for each test, at open level, for adults only, kept like an honour board, behind its own switch (FIT-10 to FIT-13).

Every result is one a coach saw, which keeps goals honest. An athlete can add their own 1 km or 2 km time, but it counts for nothing until a coach confirms it.

The design, Matt's sixteen choices and the mockups: https://claude.ai/artifact/W6YXamkBZLvUaC2iojUDEC (11 December 2026, "Go with all sixteen"; part 2a, and part 2b, which Matt started on 12 December 2026 with "Part 2b, go").

## Rules

### FIT-1 Tests is a club feature, off until an admin turns it on
**Tests and records** is a Club features switch, off by default, and can be for everyone or pilot teams only (CLUB-1, TEAM-9). While it's off the Tests card, the screens and the database's answers are all gone, and nothing is deleted: turning it back on brings everything back as it was.
- Decided: Matt, 11 December 2026, "Go with all sixteen" on the milestones design (part 2, "Which tests")
- Code: `src/lib/club.tsx::fitnessTests`, `db:fitness_tests_on`, `src/lib/route-access.ts::fitnessTests:`, `src/app/_layout.tsx::tests/index`
- Tests: `supabase/tests/fitness-tests.sql::tests are off by default`, `supabase/tests/fitness-tests.sql::off: a coach can`, `supabase/tests/fitness-tests.sql::off: no page`, `supabase/tests/fitness-tests.sql::off: nothing lost`, `supabase/tests/fitness-tests.sql::off: no home`, `src/lib/__tests__/route-access.test.tsx::Tests off closes tests, recording and choosing tests`, `src/__tests__/route-guards-features.test.tsx`, `src/__tests__/fitness-tests-screens.test.tsx::asks the database for nothing while Tests is off`
- Guide: [Club features](../user-guide.md#club-features)
- Manual: `fitness-tests`

### FIT-2 The club chooses its tests from a set list, and can add its own
The set list is Yo-yo IR1 (level and shuttle), Bronco, 1 km and 2 km time trials, back squat, bench press, trap bar deadlift (each lift as a weight and reps) and chin-ups, all in use to start. An admin takes a test out of use (its results and goals are kept) or adds one of the club's own: timed, a distance or reps, never a lift. Only admins choose; coaches and the committee can't.
- Decided: Matt, 11 December 2026, milestones design (part 2, "Which tests")
- Code: `db:fitness_tests_in_use`, `db:admin_fitness_tests`, `db:admin_set_fitness_test_in_use`, `db:admin_add_fitness_test`, `src/app/tests/setup.tsx`
- Tests: `supabase/tests/fitness-tests.sql::the set list`, `supabase/tests/fitness-tests.sql::a coach can`, `supabase/tests/fitness-tests.sql::the committee can`, `supabase/tests/fitness-tests.sql::an admin adds a timed test`, `supabase/tests/fitness-tests.sql::is never a lift`, `supabase/tests/fitness-tests.sql::out of the list`, `src/__tests__/fitness-tests-screens.test.tsx::switches one off`, `src/__tests__/fitness-tests-screens.test.tsx::reps test`
- Guide: [The club's tests](../user-guide.md#the-clubs-tests)
- Manual: `fitness-tests`

### FIT-3 Coaches record what they saw, never their own
A squad's or team's coaches (approved, with a check, not stood down, while it runs) and admins record one test for the whole squad or team at once, on a day in the last year. Each athlete shows their last result and this season's goal; an athlete with an open injury is shown as "Injured, left out", from the same markers the registers show (an under 18's only with a parent's consent for injuries, except to admins). Results are all saved or none are, only for the squad's or team's own athletes, and nobody records their own result or sets their own goal, an admin who plays included. Managers, physios, the committee and athletes can't record.
- Decided: Matt, 11 December 2026, milestones design (part 2, "Who records results")
- Code: `db:fitness_teams`, `db:fitness_team_sheet`, `db:save_fitness_results`, `db:fitness_coaches_team`, `db:fitness_may_coach`, `src/app/tests/team/[id].tsx`
- Tests: `supabase/tests/fitness-tests.sql::Casey records for the squad and team they coach`, `supabase/tests/fitness-tests.sql::Drew (lapsed check) records for none`, `supabase/tests/fitness-tests.sql::a manager can`, `supabase/tests/fitness-tests.sql::a physio can`, `supabase/tests/fitness-tests.sql::an athlete can`, `supabase/tests/fitness-tests.sql::an admin sees Jordan injured, left out`, `supabase/tests/fitness-tests.sql::not for an athlete outside the squad`, `supabase/tests/fitness-tests.sql::all or nothing`, `supabase/tests/fitness-tests.sql::an admin who plays can`, `src/__tests__/fitness-tests-screens.test.tsx::leaves the injured out`, `src/__tests__/fitness-tests-screens.test.tsx::saves what was entered, leaving blanks out`
- Guide: [Recording tests and setting goals](../user-guide.md#recording-tests-and-setting-goals)
- Manual: `recording-tests`

### FIT-4 An athlete's own 1 km and 2 km times wait for a coach
An athlete adds their own time in a test that allows it (only the 1 km and 2 km time trials). It shows as not checked, and counts for no goal or personal best, until one of their coaches or an admin confirms it. The athlete can take it back until then, never after; a coach or admin can remove any result.
- Decided: Matt, 11 December 2026, milestones design (part 2, "Who records results")
- Code: `db:add_my_fitness_result`, `db:confirm_fitness_result`, `db:remove_fitness_result`, `src/components/fitness-tests.tsx::AddOwnTime`
- Tests: `supabase/tests/fitness-tests.sql::Kai adds a 2 km time`, `supabase/tests/fitness-tests.sql::not a Bronco`, `supabase/tests/fitness-tests.sql::Casey confirms it`, `supabase/tests/fitness-tests.sql::once checked, Kai can`, `src/lib/__tests__/fitness-tests.test.ts::counts for nothing until a coach confirms it`, `src/__tests__/fitness-tests-screens.test.tsx::keeps an athlete`, `src/__tests__/fitness-tests-screens.test.tsx::lets a coach confirm it`
- Guide: [Tests and personal bests](../user-guide.md#tests-and-personal-bests)
- Manual: `fitness-tests`

### FIT-5 Coaches set each athlete's goals, every season
One of the athlete's coaches or an admin sets a goal for each test each season (the newest season with squads or teams running), for adults and juniors alike, and changes or removes it. A lift's goal is a weight for a number of reps. A goal is reached by a checked result from the day it was set: at or under a time, at or over anything else, and for a lift the weight for at least the reps. The athlete and parents only see goals; they can't set them.
- Decided: Matt, 11 December 2026, milestones design (part 2; "Records are open level not age based. We want goals to achieve")
- Code: `db:save_fitness_goal`, `db:remove_fitness_goal`, `db:fitness_season`, `src/lib/fitness-tests.ts::goalProgress`, `src/components/fitness-tests.tsx::SetGoal`
- Tests: `supabase/tests/fitness-tests.sql::Casey sets Kai a Bronco goal`, `supabase/tests/fitness-tests.sql::for this season`, `supabase/tests/fitness-tests.sql::Drew (lapsed) can`, `supabase/tests/fitness-tests.sql::a parent can`, `supabase/tests/fitness-tests.sql::the committee can`, `src/lib/__tests__/fitness-tests.test.ts::only checked results since the goal was set count`, `src/__tests__/fitness-tests-screens.test.tsx::shows each goal with their best since it was set`, `src/__tests__/fitness-tests-screens.test.tsx::sets a Bronco goal from minutes and seconds`
- Guide: [Recording tests and setting goals](../user-guide.md#recording-tests-and-setting-goals)
- Manual: `recording-tests`

### FIT-6 Only the athlete, a junior's parents, their coaches, a round's selectors and admins see results
An athlete's results, goals and personal bests are seen by the athlete, a verified parent or guardian of an athlete under 18, the athlete's current coaches (with a check, not stood down) and admins. A selection round's selectors also see an athlete's checked results from the days of the round, and nothing else on this page (SEL-30). Never teammates, other athletes, managers, physios, the committee, other guests or an unverified parent, and never an adult's parents. No body weight is taken or shown to anyone (FIT-14). A coach's or admin's look at an under 18's page goes in the child's record views.
- Decided: Matt, 11 December 2026, milestones design (part 2, "Under 18s get goals" and "Body weight"); no body weight at all, Matt, 14 December 2026 (FIT-14)
- Decided: Matt, 27 December 2026 ("Those, plus fitness results and Video"): a round's selectors see results from its days
- Superseded: until 27 December 2026 no selector saw a result unless they coached the athlete
- Superseded: "A body weight is seen only by the athlete and their coaches, not admins." (11 December 2026), when Matt had coaches enter a ratio instead
- Code: `db:athlete_round_tests`, `db:may_see_fitness_of`, `db:fitness_athlete_page`, `db:fitness_home`, `src/lib/record-access.ts::tests`
- Tests: `supabase/tests/selection-squad-cut.sql::a selector sees an under 18''s checked results from the round, and no lift`, `supabase/tests/fitness-tests.sql::Logan (verified parent) sees Jordan`, `supabase/tests/fitness-tests.sql::Kai doesn`, `supabase/tests/fitness-tests.sql::a manager doesn`, `supabase/tests/fitness-tests.sql::the committee doesn`, `supabase/tests/fitness-tests.sql::Logan unverified`, `supabase/tests/fitness-tests.sql::logged in Jordan`, `supabase/tests/fitness-tests.sql::a parent`, `src/lib/__tests__/record-access.test.ts`, `src/__tests__/fitness-tests-screens.test.tsx::gives a parent their child`
- Guide: [Tests and personal bests](../user-guide.md#tests-and-personal-bests)
- Manual: `fitness-tests`

### FIT-7 Under 18s: no body weight and no lifts
No body weight is ever recorded for a member under 18, and no lift result or lift goal is saved for them: a coach's sheet for a lift leaves them out, and their page shows no lift, even one saved before lifts closed (it stays stored, not shown). Chin-ups and every other test that isn't a lift stay open to them. An adult's lift may carry a lift for body weight, entered as a ratio (FIT-14), and their page shows about how much they could lift once (Epley) and that ratio.
- Decided: Matt, 11 December 2026, milestones design (part 2, "Body weight"); no lifts, Matt, 12 December 2026, thread "Add club milestones and records", "Close lifts for under 18s"
- Superseded: "An adult's lift may carry a body weight, and their page shows ... their lift for body weight." (11 December 2026), replaced by the ratio a coach enters (FIT-14, 14 December 2026)
- Superseded: "A lift for an under 18 is 3 or more reps, never a 1-rep max, and no 1-rep max is worked out from it: their lifts compare by weight, then reps." (11 December 2026, my reading of "no maximal lifts", which Matt replaced)
- Code: `db:fitness_value_problem`, `db:fitness_team_sheet`, `db:fitness_athlete_page`, `src/lib/fitness-tests.ts::testsForAthlete`, `src/lib/fitness-tests.ts::repsProblem`, `src/lib/fitness-tests.ts::estimatedMax`, `src/lib/fitness-tests.ts::forBodyWeight`
- Tests: `supabase/tests/fitness-tests.sql::no 1-rep max for an under 18`, `supabase/tests/fitness-tests.sql::no lift for body weight for an under 18`, `supabase/tests/fitness-tests.sql::never a 1-rep goal for an under 18`, `supabase/tests/fitness-tests.sql::no lift of any reps for an under 18`, `supabase/tests/fitness-tests.sql::no lift goal for an under 18`, `supabase/tests/fitness-tests.sql::the squat sheet leaves Jordan out`, `supabase/tests/fitness-tests.sql::an old lift isn`, `supabase/tests/fitness-tests.sql::an under 18''s chin-ups`, `src/lib/__tests__/fitness-tests.test.ts::an under 18’s page has no lifts`, `src/__tests__/fitness-tests-screens.test.tsx::shows an under 18 no lift`, `src/__tests__/fitness-tests-screens.test.tsx::offers no lift goal for an under 18`
- Guide: [For parents and guardians](../user-guide.md#for-parents-and-guardians)
- Manual: `fitness-tests`

### FIT-8 Nothing is ranked
No leaderboards, places or rankings for anyone, adults or juniors. A page shows one athlete's own results; only a coach's sheet for entering a test lists a squad's athletes together. The tables are reached only through their functions (no direct reads or writes), and an AI assistant can't reach them.
- Decided: Matt, 11 December 2026 ("Not even that"; "Just club records at open level")
- Code: `src/components/fitness-tests.tsx::AthleteTests`
- Tests: `supabase/tests/fitness-tests.sql::members can`, `supabase/tests/fitness-tests.sql::the results refuse an AI assistant`, `supabase/tests/table-grants.sql`, `src/__tests__/fitness-tests-screens.test.tsx::ranks nothing and names nobody else`
- Guide: [12. Child safety and safeguarding](../user-guide.md#12-child-safety-and-safeguarding)
- Manual: `fitness-tests`

### FIT-9 Results and goals are kept like goals
Once an admin turns on Remove old records, a result goes the club's goals keep period after the day it was done, and a goal after it was set (REC-1), unless the athlete is on legal hold. An athlete's results and goals go with their account.
- Decided: Matt, 11 December 2026, milestones design (part 2, "How long results are kept")
- Code: `db:purge_expired_records`
- Tests: `supabase/tests/fitness-tests.sql::off: the clean-up keeps everything`, `supabase/tests/fitness-tests.sql::year-old result goes`, `supabase/tests/fitness-tests.sql::results went with the account`
- Guide: [Record keeping](../user-guide.md#record-keeping)

### FIT-10 Club records is its own switch, off until an admin turns it on
**Club records** is a Club features switch, off by default, and works only while **Tests and records** is on too. While either is off the records screen, the ways to it and the database's answers are all gone, and HQ suggests no record milestones; nothing is deleted, and records keep being worked out from new results, so turning it on shows them as they stand.
- Decided: Matt, 11 December 2026, "Go with all sixteen" on the milestones design (part 2b, "Each part behind its own switch"); built after "Part 2b, go", 12 December 2026
- Code: `src/lib/club.tsx::clubRecords`, `db:club_records_on`, `src/lib/route-access.ts::clubRecords:`, `src/app/_layout.tsx::tests/records`
- Tests: `supabase/tests/club-records.sql::records are off by default`, `supabase/tests/club-records.sql::off while tests are off`, `supabase/tests/club-records.sql::records off: nobody sees them`, `supabase/tests/club-records.sql::records off: none suggested`, `src/lib/__tests__/route-access.test.tsx::club records open only to adults, and only with tests on`, `src/__tests__/route-guards-features.test.tsx::club records stay closed while Tests and records is off`, `src/__tests__/club-records-screens.test.tsx::asks the database for nothing while Club records is off`
- Guide: [Club features](../user-guide.md#club-features)
- Manual: `club-records`

### FIT-11 One open record for each test, set by adults, from what a coach saw
Each test in use has one club record at open level, not by age: the best result (the lowest time, otherwise the highest), and a lift has two, the heaviest (the weight, then more reps on the same weight) and the most for body weight (the ratio the coach entered with it, FIT-14; for a result saved before that, its weight over the body weight saved with it). Only a result a coach or admin recorded counts: never an athlete's own time, even once confirmed. Only a result from a day the athlete was 18 or over counts, so a member under 18 is never on the records, even later. A tie never takes a record; the first to set it keeps it. The holder shows by the first letter of their name and their surname ("S. Ortiz"). A test taken out of use hides its record and keeps it.
- Decided: Matt, 11 December 2026 ("Records are open level not age based"; "Just club records at open level"; "Go with all sixteen", part 2b: adults only, strength as heaviest and for body weight)
- Code: `db:fitness_record_counts`, `db:fitness_beats`, `db:fitness_consider_record`, `db:fitness_results_record_trigger`, `db:record_holder_name`, `db:club_records`
- Tests: `supabase/tests/club-records.sql::Kai`, `supabase/tests/club-records.sql::a slower time doesn`, `supabase/tests/club-records.sql::a tie doesn`, `supabase/tests/club-records.sql::a faster time does`, `supabase/tests/club-records.sql::Jordan (14) is faster, but never a record`, `supabase/tests/club-records.sql::Sam`, `supabase/tests/club-records.sql::his yo-yo since he turned 18 is`, `supabase/tests/club-records.sql::a 1 km a coach recorded is`, `supabase/tests/club-records.sql::heaviest: Kai`, `supabase/tests/club-records.sql::the same weight for more reps takes heaviest`, `supabase/tests/club-records.sql::a reps test has no body-weight record`, `supabase/tests/club-records.sql::a test taken out hides its record`, `src/lib/__tests__/fitness-tests.test.ts::puts fitness first, then lifts with heaviest before body weight`
- Guide: [Club records](../user-guide.md#club-records)
- Manual: `club-records`

### FIT-12 Adults with a role see the records; under 18s never do, and no body weight shows
The records are seen by approved members 18 or over with a role other than guest, temporary helper or Studio on its own: athletes, parents, coaches, managers, physios, the committee and admins. A member under 18 never sees them, not on the records screen and not as a record milestone on the wall. No body weight is ever shown, and a lift's body-weight record shows its ratio and reps but not the weight lifted. When one result holds both of a lift's records, its weight and ratio together hint at the holder's body weight; Matt accepted that, as a ratio record is an adult's. The record table is reached only through its functions, and an AI assistant can't reach it.
- Decided: Matt, 11 December 2026, "Go with all sixteen", part 2b ("under 18s never on records or the records page", "body weight never shown"); the hint from one result holding both records, Matt, 14 December 2026 ("not really a worry")
- Code: `db:may_see_club_records`, `db:club_records`, `db:milestone_wall`, `src/lib/fitness-tests.ts::recordResult`, `src/app/tests/records.tsx`, `src/app/tests/index.tsx::ClubRecordsLink`, `src/app/milestones/index.tsx::can.clubRecords`
- Tests: `supabase/tests/club-records.sql::members can`, `supabase/tests/club-records.sql::the records refuse an AI assistant`, `supabase/tests/club-records.sql::Harper (committee) sees them`, `supabase/tests/club-records.sql::Logan (parent) sees them`, `supabase/tests/club-records.sql::Jordan (14) never sees them`, `supabase/tests/club-records.sql::Gale (a guest) doesn`, `supabase/tests/club-records.sql::Nico (Studio) doesn`, `supabase/tests/club-records.sql::an unapproved member doesn`, `supabase/tests/club-records.sql::for body weight: Sam`, `supabase/tests/club-records.sql::no body weight in what members get`, `supabase/tests/club-records.sql::Jordan (14) sees the wall, but never a record on it`, `supabase/tests/table-grants.sql`, `src/lib/__tests__/fitness-tests.test.ts::never says a weight for a body-weight record`, `src/__tests__/club-records-screens.test.tsx::gives a lift its heaviest and its body-weight record, never a body weight`, `src/__tests__/club-records-screens.test.tsx::an athlete under 18 is never offered them`, `src/__tests__/club-records-screens.test.tsx::an athlete under 18 sees the wall with no way to them`
- Guide: [12. Child safety and safeguarding](../user-guide.md#12-child-safety-and-safeguarding)
- Manual: `club-records`

### FIT-13 Records are kept like an honour board
A record keeps its holder's name, result and day when the result is removed by Remove old records or the holder's account is deleted; the link to them goes and the name stays, until someone beats it. Only when a coach or admin removes the very result that holds a record, as a mistake, is the record worked out again from the results left that count (or goes, if none does).
- Decided: Matt, 11 December 2026, "Go with all sixteen", part 2b ("kept like an honour board"); the name stays after the account goes, Matt, 14 December 2026 ("The record is the record and isn't an account")
- Code: `db:remove_fitness_result`, `db:fitness_recount_records`
- Tests: `supabase/tests/club-records.sql::the record is his 280 again`, `supabase/tests/club-records.sql::no 1 km result a coach saw is left`, `supabase/tests/club-records.sql::the result gone, the yo-yo record stays`, `supabase/tests/club-records.sql::with no link to anyone`, `supabase/tests/club-records.sql::Kai`
- Guide: [Record keeping](../user-guide.md#record-keeping)
- Manual: `club-records`

### FIT-14 A lift for body weight is entered as a ratio, never a body weight
With an adult's lift, a coach may enter their lift for body weight as a ratio: the weight lifted over their body weight for those reps, 0.1 to 5 with at most two decimals, such as 1.4. No body weight is taken, stored or shown for anyone: the database refuses one. The ratio is seen by whoever sees the result (FIT-6) and makes the body-weight club record (FIT-11). Body weights saved before this stay stored, are never shown, and stand in as their weight over that body weight where no ratio was entered.
- Decided: Matt, 14 December 2026, thread "Add club milestones and records" ("Why would it be recorded? It doesn't need to be", then "Change it so that the ratio is entered not the lift amount or body weight"; my reading: the lift's weight is still entered for the heaviest record, and the ratio replaces the body weight)
- Code: `db:save_fitness_results`, `db:fitness_athlete_page`, `db:fitness_consider_record`, `src/lib/fitness-tests.ts::ratioProblem`, `src/lib/fitness-tests.ts::forBodyWeight`, `src/app/tests/team/[id].tsx`
- Tests: `supabase/tests/fitness-tests.sql::a body weight is refused`, `supabase/tests/fitness-tests.sql::a lift for body weight is 0.1 to 5`, `supabase/tests/fitness-tests.sql::a lift for body weight has two decimals at most`, `supabase/tests/fitness-tests.sql::only a lift has a lift for body weight`, `supabase/tests/fitness-tests.sql::no body weight is stored with it`, `supabase/tests/fitness-tests.sql::Kai sees their lift for body weight`, `supabase/tests/fitness-tests.sql::an admin sees it too`, `supabase/tests/fitness-tests.sql::an old body weight shows only as its ratio`, `supabase/tests/fitness-tests.sql::no page holds a body weight`, `supabase/tests/club-records.sql::an old body weight counts only as its ratio`, `src/lib/__tests__/fitness-tests.test.ts::a lift for body weight is optional`, `src/lib/__tests__/fitness-tests.test.ts::for body weight, the ratio the coach entered`, `src/__tests__/fitness-tests-screens.test.tsx::asks an adult’s lift for weight, reps and an optional ratio`, `src/__tests__/fitness-tests-screens.test.tsx::refuses a body weight typed where the ratio goes`
- Guide: [Recording tests and setting goals](../user-guide.md#recording-tests-and-setting-goals)
- Manual: `recording-tests`

