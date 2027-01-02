# To-dos, personal tasks and session plans

**Rule prefix:** TODO

## Intent

A member's to-do list tells them what needs them, worked out fresh from the club's records each time, so it can't go stale or be forgotten. Each to-do opens exactly where the work is done and says no more than it needs to. Members can add their own tasks, which nobody else ever sees, and, where the club turns it on, have one come back on chosen days and count a streak: a private habit, built so that it never pushes anyone to train through an injury or miss a rest day. Coaches keep a plan for each training session and share it with the people who need it.

## Rules

### TODO-1 The to-do list is worked out, never stored
Each member's to-dos are worked out from what the database says whenever the list is shown: there is no table of to-dos to fall out of date. A to-do goes away when the work is done. The same rules work out the to-dos the database pushes (PUSH-3).
- Decided: Matt, 7 October 2026 (#31); push to-dos 12 November 2026 (#84)
- Code: `src/lib/todos.ts`, `src/lib/member-todos.ts`, `db:member_todos`, `db:admin_safety_todos`
- Tests: `src/lib/__tests__/todos.test.ts::is empty with nothing to do`, `src/lib/__tests__/todos.test.ts::adds nothing when there is nothing to do, or nothing was loaded`, `src/lib/__tests__/todo-push-parity.test.ts::push notifications cover every to-do`
- Guide: [Today](../user-guide.md#today)
- Manual: `today`

### TODO-2 What comes first, and red and amber warnings
New concerns come first, marked Urgent, above everything however overdue. Then a to-do past its day is red, one due from today to 3 days ahead is amber, and the rest follow; within red and amber the earliest due comes first, undated last, and ties keep their order. A to-do only gets more urgent as days pass.
- Decided: Matt, 16 October 2026 (#133); urgent concerns 19 November 2026 (#244)
- Code: `src/lib/todos.ts::dueAlert`, `src/lib/todos.ts::sortByAlert`
- Tests: `src/lib/__tests__/todos.property.test.ts::is red before today, amber from today to 3 days ahead, and nothing after`, `src/lib/__tests__/todos.property.test.ts::only gets more urgent as the days go by`, `src/lib/__tests__/todos.test.ts::puts urgent above every red, even long-overdue ones`, `src/lib/__tests__/todos.test.ts::marks new concerns urgent: a red Urgent warning that goes above every other`
- Guide: [Today](../user-guide.md#today)
- Manual: `today`

### TODO-3 A to-do opens at the action
A to-do opens where the work is done, never a list to search. A member to-do for an admin opens the people it is about, and a member's page at the part that needs doing, with what's needed above it; a single item (one join request, one clearance, one vote) opens straight at it. A to-do that was dealt with in the meantime says so.
- Decided: Matt, 18 November 2026 (#235)
- Code: `src/lib/member-todos.ts`, `src/lib/todo-icons.ts`
- Tests: `src/lib/__tests__/todos.test.ts::opens the people each member to-do is about, never the whole member list`, `src/lib/__tests__/member-todos.test.ts::opens the to-do’s people from the home screen, and a member’s page at the action`, `src/__tests__/admin-member-todos.test.tsx::opens a single join request straight at its approval`, `src/__tests__/admin-member-todos.test.tsx::says what the join request needs, above the request’s summary and above the full record`, `src/lib/__tests__/todo-icons.test.ts::gives a to-do for a screen it doesn’t know a tick, never nothing`
- Guide: [Approving members](../user-guide.md#approving-members)
- Manual: `today`, `approving-members`

### TODO-4 A to-do says no more than it needs to
A to-do names only what the member may already see. Concern clocks chase each stage by the concern's reference, never the people in it. Selection to-dos count the athletes with nothing written, or the summaries still to sign, and never name anyone. Notifications carry even less (PUSH-2).
- Decided: Matt, 24 November 2026 (#296 concern clocks); selections 23 November 2026 (#282)
- Code: `src/lib/todos.ts`
- Tests: `src/lib/__tests__/todos.test.ts::chases each stage by reference only, opening the concern`, `src/lib/__tests__/todos.test.ts::counts the athletes with nothing written as a round runs out, and never names them`, `src/lib/__tests__/todos.test.ts::counts the summaries a selector still has to sign as the round ends, and never names anyone`
- Guide: [Today](../user-guide.md#today)
- Manual: `today`

### TODO-5 An admin's own check is for another admin
An admin with no current card is asked for theirs in red, but their own card is never on their own member to-dos: another admin checks it (ACC-3).
- Decided: Matt, 1 December 2026 (#345)
- Code: `src/lib/member-todos.ts`
- Tests: `src/lib/__tests__/member-todos.test.ts::is never on the admin’s own list, whatever is wrong with their card`, `src/lib/__tests__/member-todos.test.ts::is on another admin’s list`, `src/__tests__/admin-member-todos.test.tsx::leaves the signed-in admin’s own card off the list, for another admin (Matt, 1 December 2026)`, `src/lib/__tests__/todos.test.ts::asks an admin with no current card for theirs, in red (Matt, 1 December 2026)`
- Guide: [Who can become an admin](../user-guide.md#who-can-become-an-admin)
- Manual: `committee-admin-checks`

### TODO-6 Personal tasks are the member's alone
A member, a child included, can add their own tasks with an optional due day; they show in their to-dos and under Your tasks. Only that member sees or changes them: not admins, parents or coaches, and nobody can add one for someone else. A title can't be blank, and a member has at most 100 open. Ticking one off keeps it as done (with Undo) until the member deletes done tasks; Mark as done on the task's own screen deletes it, and says so. Tasks go when the member is deleted.
- Decided: Matt, 15 October 2026 (#127); Mark as done 20 November 2026 (#259)
- Code: `src/lib/personal-tasks.ts`, `src/app/tasks`, `db:personal_tasks_limit`
- Tests: `supabase/tests/personal-tasks.sql`, `src/__tests__/account-screens.test.tsx::a minor’s tasks work the same, and are theirs alone`, `src/__tests__/account-screens.test.tsx::marks a task done, which deletes it, with a note that says so and no delete button`, `src/__tests__/account-screens.test.tsx::deletes only ticked-off tasks, after asking`, `src/__tests__/account-screens.test.tsx::shows the database’s error, such as the 100-task limit, and stays`
- Guide: [Your own tasks](../user-guide.md#your-own-tasks)
- Manual: `own-tasks`

### TODO-7 Session plans
While Session plans is on, a coach who may work with children writes plans for the squads and teams they coach; an admin can for any group, recorded as Admin with who ran the session. A plan is shared with the group's other coaches; with its athletes (and so the parents of those under 18) only when ticked; and with coaches of other groups by name, only coaches. Athletes don't see who it was shared with by name. Each person it's shared with is told once (never the author, or a coach whose check lapsed); editing tells nobody again. Only the author or an admin changes a plan, and only admins delete one. A plan holds up to 5 photos, PDFs or Word documents of up to 10 MB each. Only admins get the session plans report. Plans follow the attendance keep period, and go only when Remove old records is on (REC-2). Sharing in the quiet hours is held (PUSH-1).
- Decided: Matt, 16 October 2026 (#130); quiet hours 20 November 2026 (#260)
- Code: `db:save_session_plan`, `db:can_add_session_plan`, `db:can_edit_session_plan`, `db:can_view_session_plan`, `db:admin_delete_session_plan`, `db:notify_session_plan_shared`, `db:session_plan_report`, `db:expired_session_plan_files`, `src/lib/session-plans.ts`
- Tests: `supabase/tests/session-plans.sql`, `src/__tests__/session-plans-screens.test.tsx::offers a coach only the groups they coach`, `src/__tests__/session-plans-screens.test.tsx::shares it with the group’s athletes and coaches of other groups only when ticked`, `src/__tests__/session-plans-screens.test.tsx::keeps 5 files at most`, `src/__tests__/session-plans-screens.test.tsx::offers nobody Add a session plan while the club has Session plans off`, `src/lib/__tests__/session-plans.test.ts::refuses anything over 10 MB`, `src/__tests__/session-plan-screen.test.tsx`
- Guide: [Session plans](../user-guide.md#session-plans)
- Manual: `session-plans`, `reading-session-plans`, `session-plans-admin`

### TODO-8 Daily streaks sit in the to-do list and belong to the member alone
While Daily streaks is on, a member, a child included, can have one of their own tasks repeat every day or on the days they pick (up to 20). On those days it is on their to-dos after everything else, with its streak, until they tick it off or say they won't do it today (TODO-11); Undo takes today's tick back, and a past day can't be filled in. Only that member sees or changes it: not admins, parents, coaches or teammates, and an AI assistant can't reach it. Nothing is ranked or shared, and a daily action is never red or amber. The member's own phone can remind them of the ones still to do, by number and never by name, when they choose (PUSH-13). Only the member's own actions build a streak: check-ins, training logs, attendance and goals don't, and nobody sets one for someone else. The tables are reached only through their functions.
- Decided: Matt, 2 January 2027, thread "Add daily streaks to to-dos" ("Add a feature for streaks (daily actions) which works with the todos"; on grouping other habits with it, "Nah. Leave it as streaks in todo"; a thumbs up on the design's six points)
- Decided: Matt, 2 January 2027, reminders ("Have notifications but allow the user to configure if it is sent in the morning or afternoon or both. Don’t send if actioned already of course.")
- Superseded: nothing about a streak was sent as a notification (2 January 2027, the same day, before the reminder was asked for)
- Superseded: streaks were left out of the first release, for overload and pressure on juniors (Matt, 7 October 2026). TODO-9's rest days, forgiven day and pause, and keeping it private, answer those worries
- Code: `supabase/migrations/20270102100000_daily_streaks.sql`, `db:my_daily_actions`, `db:save_daily_action`, `db:tick_daily_action`, `db:delete_daily_action`, `src/lib/daily-actions.ts`, `src/lib/today.ts::needsYouGroups`, `src/components/daily-action-row.tsx`, `src/components/repeat-field.tsx`, `src/app/tasks/daily/[id].tsx`
- Tests: `supabase/tests/daily-streaks.sql`, `supabase/tests/daily-streaks.sql::streaks never join the to-do list or its notifications`, `src/__tests__/daily-streaks-screens.test.tsx::ticks one off on Today, with its new streak and Undo`, `src/__tests__/daily-streaks-screens.test.tsx::works the same for an athlete under 18, and says only they can see it`, `src/lib/__tests__/today.test.ts::puts daily actions last, with no warning`
- Guide: [Daily streaks](../user-guide.md#daily-streaks)
- Manual: `daily-streaks`

### TODO-9 A streak forgives, rests and pauses
A streak counts the days an action was ticked off, by the club's day, worked out from the ticks. Days that aren't the action's are rest days and never count against it, nor does a day the member said they won't do it (TODO-11), nor today until it is over. One missed day in any 7 is forgiven; a second within 7 days, or the action's next day missed as well, starts the count at 0 and keeps the best. Pausing holds the streak for as long as the member likes. New days count from the day they're chosen and never change what earlier days were worth. The app never says a day was missed.
- Decided: Matt, 2 January 2027, thread "Add daily streaks to to-dos" (point 3 of the design); the next day missed as well also starting again is Claude's reading, so that a once-a-week action can't be missed for ever
- Code: `db:daily_action_streak`, `db:pause_daily_action`, `src/lib/daily-actions.ts::actionDetail`
- Tests: `supabase/tests/daily-streaks.sql::one missed day is forgiven`, `supabase/tests/daily-streaks.sql::a second miss within 7 days starts again`, `supabase/tests/daily-streaks.sql::rest days never break it`, `supabase/tests/daily-streaks.sql::once a week: two missed in a row start again`, `supabase/tests/daily-streaks.sql::a month later it is still held`, `supabase/tests/daily-streaks.sql::new days don''t turn past rest days into misses`, `src/lib/__tests__/daily-actions.test.ts::never says a day was missed`
- Guide: [Daily streaks](../user-guide.md#daily-streaks)
- Manual: `daily-streaks`

### TODO-10 Daily streaks starts off, and its records go with the member
Daily streaks is a club feature that starts off (CLUB-1). Turning it off hides daily actions and deletes nothing; the days while it is off are counted like any others when it is back. An action's ticks are kept until the member deletes the action or leaves the club, like their personal tasks, and aren't in the club's keep periods (REC-1), since no one at the club can see them.
- Decided: Matt, 2 January 2027, thread "Add daily streaks to to-dos" (points 5 and 6 of the design)
- Code: `src/lib/club.tsx::dailyStreaks`, `db:has_daily_streaks`
- Tests: `supabase/tests/daily-streaks.sql::switch on again: nothing was lost`, `supabase/tests/daily-streaks.sql::they go when the member is deleted`, `src/__tests__/daily-streaks-screens.test.tsx::offers no Repeat and asks for nothing while the club has it off`
- Guide: [Club features](../user-guide.md#club-features)
- Manual: `daily-streaks`

### TODO-11 Won't do takes a daily action off today's list
Beside each daily action on Today is **Won't do**, for a day the member has no intention of doing it or can't. One tap takes it off today's list and out of the day's reminder (PUSH-13), with no reason asked and nobody told; it is back on its next day. That day counts as a rest day: the streak is held, never added to and never broken, and the forgiven day isn't used up. Undo puts it back, on Today or any time that day under Your tasks, where it reads "Won't do today". A past day can't be changed, and there is no limit, as with Pause. To stop one for good the member pauses or deletes it. An older version of the app shows it as a rest day. Rehab exercises (INJ-20 to INJ-24) have no Won't do: a physio reads what was and wasn't done.
- Decided: Matt, 2 January 2027, thread "Let members skip a habit as won't do" ("Allow a habit to be marked as won’t do or not completed so it disappears from the todo list if the member has no intention or is unable to complete it."). Counting it as a rest day, for the day only, and leaving rehab out are Claude's choices, put to Matt in the pull request
- Code: `supabase/migrations/20270103100000_daily_action_skips.sql`, `db:skip_daily_action`, `db:daily_action_streak`, `db:my_daily_actions`, `src/lib/daily-actions.ts::withSkip`, `src/components/daily-action-row.tsx`
- Tests: `supabase/tests/daily-streaks.sql::a day they said they won''t do isn''t a miss`, `supabase/tests/daily-streaks.sql::it comes back the next day`, `supabase/tests/daily-reminders.sql::one they said they won''t do isn''t sent`, `src/__tests__/daily-streaks-screens.test.tsx::Won’t do takes it off the list, keeps the streak and offers Undo`, `src/__tests__/daily-streaks-screens.test.tsx::says which one won’t be done today, with Undo to put it back`
- Guide: [Daily streaks](../user-guide.md#daily-streaks)
- Manual: `daily-streaks`

### TODO-12 Undo on Today goes after 30 seconds
Ticking off a task or a daily action on Today, or tapping **Won't do**, shows a bar with **Undo** for 30 seconds. After that the member puts it back from Your tasks. The bar's space stays until they leave Today, so nothing moves on a timer (UI-12).
- Decided: Matt, 2 January 2027, thread "Let members skip a habit as won't do" ("Only show this for 30 seconds then let us disappear as the athlete can access via your tasks and undo if needed.")
- Superseded: the bar stayed until Today was opened afresh or something else was ticked off
- Code: `src/components/home/today.tsx::UNDO_MS`
- Tests: `src/__tests__/daily-streaks-screens.test.tsx::%s: Undo goes after 30 seconds, and its space stays`
- Guide: [Your own tasks](../user-guide.md#your-own-tasks)
- Manual: `daily-streaks`
