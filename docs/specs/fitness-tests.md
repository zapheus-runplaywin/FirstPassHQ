# Tests and personal bests

**Rule prefix:** FIT

## Intent

A high-performance club tests its athletes: the yo-yo, the Bronco, time trials and lifts. Matt wants goals to achieve, not competition over the wrong measures, and no comparing juniors, "not even" inside their own team. So HQ keeps each athlete's results, personal bests and the goals their coach sets them, and shows them only to the athlete, a junior's parents, their coaches and admins. Nothing is ranked and there are no leaderboards. Open club records for adults are part 2b of the milestones design and are not built yet.

Every result is one a coach saw, which keeps goals honest. An athlete can add their own 1 km or 2 km time, but it counts for nothing until a coach confirms it.

The design, Matt's sixteen choices and the mockups: https://claude.ai/artifact/W6YXamkBZLvUaC2iojUDEC (11 December 2026, "Go with all sixteen"; part 2a).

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

### FIT-6 Only the athlete, a junior's parents, their coaches and admins see results
An athlete's results, goals and personal bests are seen by the athlete, a verified parent or guardian of an athlete under 18, the athlete's current coaches (with a check, not stood down) and admins. Never teammates, other athletes, managers, physios, the committee, guests or an unverified parent, and never an adult's parents. A body weight is seen only by the athlete and their coaches, not admins. A coach's or admin's look at an under 18's page goes in the child's record views.
- Decided: Matt, 11 December 2026, milestones design (part 2, "Under 18s get goals" and "Body weight")
- Code: `db:may_see_fitness_of`, `db:fitness_athlete_page`, `db:fitness_home`, `src/lib/record-access.ts::tests`
- Tests: `supabase/tests/fitness-tests.sql::Logan (verified parent) sees Jordan`, `supabase/tests/fitness-tests.sql::Kai doesn`, `supabase/tests/fitness-tests.sql::a manager doesn`, `supabase/tests/fitness-tests.sql::the committee doesn`, `supabase/tests/fitness-tests.sql::Logan unverified`, `supabase/tests/fitness-tests.sql::an admin doesn`, `supabase/tests/fitness-tests.sql::logged in Jordan`, `supabase/tests/fitness-tests.sql::a parent`, `src/lib/__tests__/record-access.test.ts`, `src/__tests__/fitness-tests-screens.test.tsx::gives a parent their child`
- Guide: [Tests and personal bests](../user-guide.md#tests-and-personal-bests)
- Manual: `fitness-tests`

### FIT-7 Under 18s: no body weight and no lifts
No body weight is ever recorded for a member under 18, and no lift result or lift goal is saved for them: a coach's sheet for a lift leaves them out, and their page shows no lift, even one saved before lifts closed (it stays stored, not shown). Chin-ups and every other test that isn't a lift stay open to them. An adult's lift may carry a body weight, and their page shows about how much they could lift once (Epley) and their lift for body weight.
- Decided: Matt, 11 December 2026, milestones design (part 2, "Body weight"); no lifts, Matt, 12 December 2026, thread "Add club milestones and records", "Close lifts for under 18s"
- Superseded: "A lift for an under 18 is 3 or more reps, never a 1-rep max, and no 1-rep max is worked out from it: their lifts compare by weight, then reps." (11 December 2026, my reading of "no maximal lifts", which Matt replaced)
- Code: `db:fitness_value_problem`, `db:fitness_team_sheet`, `db:fitness_athlete_page`, `src/lib/fitness-tests.ts::testsForAthlete`, `src/lib/fitness-tests.ts::repsProblem`, `src/lib/fitness-tests.ts::estimatedMax`, `src/lib/fitness-tests.ts::forBodyWeight`
- Tests: `supabase/tests/fitness-tests.sql::no 1-rep max for an under 18`, `supabase/tests/fitness-tests.sql::no body weight for an under 18`, `supabase/tests/fitness-tests.sql::never a 1-rep goal for an under 18`, `supabase/tests/fitness-tests.sql::no lift of any reps for an under 18`, `supabase/tests/fitness-tests.sql::no lift goal for an under 18`, `supabase/tests/fitness-tests.sql::the squat sheet leaves Jordan out`, `supabase/tests/fitness-tests.sql::an old lift isn`, `supabase/tests/fitness-tests.sql::an under 18''s chin-ups`, `src/lib/__tests__/fitness-tests.test.ts::an under 18’s page has no lifts`, `src/__tests__/fitness-tests-screens.test.tsx::shows an under 18 no lift`, `src/__tests__/fitness-tests-screens.test.tsx::offers no lift goal for an under 18`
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
