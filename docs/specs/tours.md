# Tours

**Rule prefix:** TOUR

## Intent

When a team tours, whether a weekend away against the Diamonds on a tight budget or ten days at nationals, the team pitches in: meals to prep and clean up, the team bag to collect at the airport, ice to pick up on the way to games. Tours lets a team's manager share those jobs out across the team as a roster, and lets each person see what's theirs, accept it and mark it done. It is a roster, not a chat: nobody writes anything on a job, so it adds nothing a child could use to message anyone.

An admin sets up the tour; the touring team's managers run its roster (Matt, 12 December 2026: "yes managers are the most important. Make it just managers"). The design and Matt's choices are in the thread "Add tour rosters and tasks for managers" (12 December 2026, "Go with all recommendations", with tasks and skipping for managers only).

## Rules

### TOUR-1 Tours is a club feature that starts off, and admins set up tours
**Tours** is a switch under Club features and is off until an admin turns it on. While it's off nobody has its screens, card or to-dos, the database refuses every call, and every tour, task and roster is kept for when it's turned back on. It can be on for pilot teams only, like any feature. An admin sets up a tour from the **Tours** card in the Club tab's season area, and only there: a name of up to 60 characters, a first and last day (up to 31 days) and the touring teams, picked from the current season's teams (not squads). Moving the days fills in or drops days of daily tasks; a one-off task outside the new days, or taking off a team that has tasks, stops the change. Only admins set up, change or delete a tour.
- Decided: Matt, 12 December 2026, thread "Add tour rosters and tasks for managers" ("Admin created a tour in the season settings. The admin adds touring teams from the list of club teams."; off by default, "Go with all recommendations")
- Decided: Matt, 12 December 2026, same thread, after #443 merged ("We don't need tours under season->seasons and also have its own card under season->tours")
- Superseded: #443 also put a Tours card on the Seasons screen
- Code: `src/lib/club.tsx::tours`, `db:tours_on`, `db:admin_save_tour`, `db:admin_delete_tour`, `db:sync_tour_task_days`, `src/app/tours/edit.tsx`, `src/lib/club-areas.ts::tours`
- Tests: `supabase/tests/tours.sql::off by default: an admin cannot set up a tour`, `supabase/tests/tours.sql::a manager cannot set up a tour`, `supabase/tests/tours.sql::the committee cannot set up a tour`, `supabase/tests/tours.sql::a squad cannot tour`, `supabase/tests/tours.sql::a tour is at most 31 days`, `supabase/tests/tours.sql::daily tasks gain the new day`, `supabase/tests/tours.sql::moving the days past a one-off task is refused`, `supabase/tests/tours.sql::taking a team with tasks off the tour is refused`, `supabase/tests/tours.sql::off again: nothing is lost`, `src/lib/__tests__/club.test.tsx::starts every feature on except chat groups, squad and team events, training load flags, milestones, tests and records, club records, the game day card, Season KPIs, community hours, tours, the registers and selection assessments`, `src/__tests__/tours-screens.test.tsx::lets an admin set up and edit a tour`
- Guide: [Setting up a tour](../user-guide.md#setting-up-a-tour)
- Manual: `tours`

### TOUR-2 Who sees a tour's roster
A touring team's roster is seen by the team's people (athletes, coaches, managers and physios), the parents and guardians placed in the team with their children, and admins. Nobody else sees the tour: not the committee, not a coach of the squad only, not other teams. Tables are read only through functions, and an AI assistant's sign-in reads none of them.
- Decided: Matt, 12 December 2026, thread "Add tour rosters and tasks for managers" (choice 6, "The rest are correct")
- Code: `db:can_see_tour_team`, `db:tour_list`, `db:tour_roster`, `src/lib/route-access.ts::tours`
- Tests: `supabase/tests/tours.sql::Jordan, in the team, sees the roster`, `supabase/tests/tours.sql::Logan, Jordan''s parent in the team, sees the roster`, `supabase/tests/tours.sql::the committee does not see it`, `supabase/tests/tours.sql::a coach of the squad only does not see it`, `supabase/tests/tours.sql::members cannot read tour tasks directly`, `src/__tests__/tours-screens.test.tsx::lists the member’s team, opening its roster, with no setup`
- Guide: [Tours](../user-guide.md#tours)
- Manual: `tours`

### TOUR-3 Only the team's managers run its roster
Only the touring team's managers, while they hold the manager role (a current check, not stood down), add, change and delete its tasks, give them out, reassign them and skip a day. Admins set up the tour and read every roster but don't run one; coaches, athletes and parents read it.
- Decided: Matt, 12 December 2026, thread "Add tour rosters and tasks for managers" ("1) yes managers are the most important. Make it just managers. 2) just managers.")
- Code: `db:can_run_tour_team`, `db:save_tour_task`, `db:delete_tour_task`, `db:assign_tour_task_day`, `src/lib/route-access.ts::runTours`
- Tests: `supabase/tests/tours.sql::an admin cannot add a task`, `supabase/tests/tours.sql::a coach cannot add a task`, `supabase/tests/tours.sql::an athlete cannot add a task`, `supabase/tests/tours.sql::an admin cannot give out a task`, `supabase/tests/tours.sql::a coach cannot give out a task`, `supabase/tests/tours.sql::a coach cannot delete a task`, `supabase/tests/tours.sql::an admin cannot delete a task`, `supabase/tests/tours.sql::a stood-down manager no longer runs the roster`, `supabase/tests/tours.sql::an admin does not run the team''s tasks`, `src/__tests__/tours-screens.test.tsx::gets no Tasks tab and no way to give out or skip`
- Guide: [Running a tour roster](../user-guide.md#running-a-tour-roster)
- Manual: `tours`

### TOUR-4 Tasks: one-off or daily, meals, and sharing out
A task is one-off on a day of the tour or daily for every day of it, with an optional time. **Add meals** adds breakfast, lunch and dinner, each split into prep and cleanup, every day, and never twice. Each day of a task is given to one person: an athlete, coach, manager or physio in the team, never a parent. **Share out** gives a task's days that aren't done or skipped to chosen people in turn. Giving a day to someone else starts it afresh: they accept it again.
- Decided: Matt, 12 December 2026, thread "Add tour rosters and tasks for managers" ("meals (prep and cleanup can be split)", "a daily (repeated) task or a one off task", "Members of the team can be assigned tasks", "Managers can delete or reassign tasks"; choice 3, team members not parents)
- Code: `db:save_tour_task`, `db:add_tour_meals`, `db:share_out_tour_task`, `db:assign_tour_task_day`, `db:tour_team_people`, `src/app/tours/task.tsx`, `src/app/tours/day.tsx`
- Tests: `supabase/tests/tours.sql::a daily task has every day of the tour`, `supabase/tests/tours.sql::Add meals adds six daily tasks`, `supabase/tests/tours.sql::Add meals again adds nothing`, `supabase/tests/tours.sql::a parent cannot be given a task`, `supabase/tests/tours.sql::to Jordan, Kai, Jordan, in turn`, `supabase/tests/tours.sql::Kai must accept it afresh`, `supabase/tests/tours.sql::a one-off task must be on a day of the tour`, `src/__tests__/tours-screens.test.tsx::adds a one-off task with a time`, `src/__tests__/tours-screens.test.tsx::shares a daily task out to the people chosen`, `src/lib/__tests__/tours.test.ts::counts each person’s days, skipped ones left out, so share-outs stay even`
- Guide: [Running a tour roster](../user-guide.md#running-a-tour-roster)
- Manual: `tours`

### TOUR-5 Skipping one day of a task
The team's managers mark a single day of a task skipped, such as dinner prep when the team eats out, and can put it back. A skipped day can't be given out, accepted or done, leaves everyone's to-dos, and share-outs pass over it.
- Decided: Matt, 12 December 2026, thread "Add tour rosters and tasks for managers" ("mark a single task from a repeated task as skipped"; managers only, "Make it just managers")
- Superseded: Matt, 12 December 2026, first brief: an admin marks a day skipped
- Code: `db:skip_tour_task_day`, `db:can_skip_tour_task`
- Tests: `supabase/tests/tours.sql::the manager skips tomorrow''s dinner prep (the team eats out)`, `supabase/tests/tours.sql::an admin cannot skip a day`, `supabase/tests/tours.sql::a coach cannot skip a day`, `supabase/tests/tours.sql::Jordan cannot skip his own task`, `supabase/tests/tours.sql::a skipped day cannot be given out`, `supabase/tests/tours.sql::share out skips a skipped day`, `src/__tests__/tours-screens.test.tsx::gives a day to someone, and skips another`
- Guide: [Running a tour roster](../user-guide.md#running-a-tour-roster)
- Manual: `tours`

### TOUR-6 The person with a task accepts it, does it, or hands it back
The person a day is given to taps **Accept**, then **Done** (or **Not done after all**). **Can’t do it** hands it back with no text: nobody has it, and the team's managers get a to-do to give it out again. Nobody else acts on someone's task, a parent included, except that the team's managers can mark it done. A done task can't be handed back.
- Decided: Matt, 12 December 2026, thread "Add tour rosters and tasks for managers" ("Have the task owner accept/acknowledge the task and also be able to mark it completed"; choice 4, Can't do it with no text)
- Code: `db:tour_task_day_action`, `src/app/tours/roster.tsx`
- Tests: `supabase/tests/tours.sql::Jordan cannot accept Kai''s task`, `supabase/tests/tours.sql::Logan cannot accept for Jordan`, `supabase/tests/tours.sql::Kai accepts the team bag`, `supabase/tests/tours.sql::a done task cannot be handed back`, `supabase/tests/tours.sql::the manager is told to give it out again`, `src/__tests__/tours-screens.test.tsx::leads with their own tasks, and they accept one`, `src/__tests__/tours-screens.test.tsx::hands one back with no text`, `src/__tests__/tours-screens.test.tsx::shows their child’s task as theirs, with no buttons to act for them`
- Guide: [Tours](../user-guide.md#tours)
- Manual: `tours`

### TOUR-7 Tour to-dos, copied to a child's parents
A member gets a to-do when they have tasks to accept and on a day they have a task; a verified parent of a child under 18 gets the same, named for their child. The team's managers get one for days handed back. The to-dos and their notifications never say what the task is.
- Decided: Matt, 12 December 2026, thread "Add tour rosters and tasks for managers" (choice 5, parents of under 18s see their child's tasks and get a copy of each notification)
- Code: `db:tours_home`, `db:member_todos`, `db:tour_parent_of`, `src/lib/tours.ts::toursTodos`
- Tests: `supabase/tests/tours.sql::Logan is told Jordan has tasks to accept`, `supabase/tests/tours.sql::Morgan, Jordan''s other parent, is told too`, `supabase/tests/tours.sql::no to-do says what the task is`, `supabase/tests/tours.sql::the coach has no tour to-dos`, `src/lib/__tests__/tours.test.ts::gives one to-do for today’s tasks, never saying what they are`, `src/lib/__tests__/todo-push-parity.test.ts::push notifications cover every to-do`
- Guide: [Your child's tour tasks](../user-guide.md#your-childs-tour-tasks)
- Manual: `tours`

### TOUR-8 Each tour is on the calendar, and is changed only as a tour
Each tour is put on the calendar by itself as one all-day entry from its first day to its last, with nothing to add or keep in step. It shows to whoever may see the tour (TOUR-2): the touring teams' people and their athletes' parents see it for their own team, and admins see every tour. With one touring team in view it takes that team's colour, otherwise the club's. The entry offers **Open the tour** (the roster, or the list of tours when more than one team is in view) and **Edit**, shown only to admins and to the coaches and managers of a touring team in view: Edit takes an admin to the tour, and tells a coach or manager that only an admin can change a tour and to ask one. Athletes, parents and physios get no Edit. It is never copied or moved to another calendar, and it offers no session shortcuts such as absences or attendance. While Tours is off it isn't on the calendar.
- Decided: Matt, 12 December 2026, thread "Add tour rosters and tasks for managers" ("Put tours on the calendar automatically. If someone tries to edit the calendar entry they are taken to tours if they are an admin, or told to ask admin to update the tour info."; then "Only show the EDIT button for coaches and managers. Same message that they need to ask Admin. Athletes shouldn't see it, nor parents or physios.")
- Code: `src/lib/tours.ts::tourEvents`, `src/lib/tours.ts::tourEventLink`, `src/lib/use-events.ts::fetchTourEvents`, `src/app/event/[id].tsx::TourLinks`, `db:tour_list`
- Tests: `src/lib/__tests__/tours.test.ts::puts each tour on the calendar across all its days`, `src/lib/__tests__/tours.test.ts::takes the team's colour only when one team is in view`, `src/lib/__tests__/tours.test.ts::opens the roster for one team, the list for more`, `src/__tests__/tours-calendar.test.tsx::takes an admin to the tour from Edit`, `src/__tests__/tours-calendar.test.tsx::tells the touring team’s coaches and managers to ask an admin`, `src/__tests__/tours-calendar.test.tsx::gives athletes, parents and physios no Edit`, `src/__tests__/tours-calendar.test.tsx::gives a coach of another team no Edit`, `src/__tests__/tours-calendar.test.tsx::offers no copy or move and no session shortcuts`, `src/__tests__/tours-calendar.test.tsx::is not on the calendar while Tours is off`
- Guide: [Tours](../user-guide.md#tours), [Setting up a tour](../user-guide.md#setting-up-a-tour)
- Manual: `tours`
