# Community hours

**Rule prefix:** CH

## Intent

Clubs ask their athletes to give time back to the club and its community each season: helping at a junior clinic, scoring, setting up courts, a sausage sizzle. Community hours lets an athlete (or a parent for a child) log that time, lets the committee approve it, and shows each athlete, their family and the club where the athlete stands against the season's target. Some athletes owe more, such as AUSTEAM athletes, so an admin can add extra hours for an athlete under a name the club chooses.

It is a record between an athlete and the committee, not a leaderboard: athletes never see each other's hours, and coaches and managers see totals only. Under 18s are treated like everywhere else: their verified parents see and can act for them, and nobody approves their own or their own child's hours.

The design, with the eleven choices Matt accepted, is at https://claude.ai/artifact/GKLozeZeoef3Y3TZxoURNn. It has three parts. Part 1, the tracker, is the rules below. Part 2, opportunities the committee posts and athletes sign up to, and part 3 (calendar, waiting list, report, videos) are decided and not built (CH-9).

## Rules

### CH-1 Community hours is a club feature that starts off
**Community hours** is a switch under Club features and is off until an admin turns it on. While it's off nobody has its screens, cards or to-dos and the database refuses every call, and every log, target and extra hour is kept for when it's turned back on. It can be on for pilot teams only, like any feature: then athletes in the pilot squads and teams and their parents have it, the committee and admins keep it, and coaches and managers see only pilot athletes they look after.
- Decided: Matt, 11 December 2026, community hours design (build behind a Club features switch, off by default)
- Code: `src/lib/club.tsx::communityHours`, `db:community_hours_on`, `db:community_hours_home`, `src/lib/route-access.ts::communityHours`
- Tests: `supabase/tests/community-hours.sql::off by default: an athlete cannot log hours`, `supabase/tests/community-hours.sql::off again: every log, target and extra hour is kept`, `supabase/tests/community-hours.sql::pilot: an athlete outside it sees it as off`, `src/__tests__/route-guards-features.test.tsx::features that are off never open for anyone`, `src/lib/__tests__/club.test.tsx::starts every feature on except chat groups, squad and team events, training load flags, milestones, tests and records, the game day card, Season KPIs, community hours, the registers and selection assessments`
- Guide: [Community hours](../user-guide.md#community-hours)
- Manual: `community-hours`

### CH-2 A target for each season, and only athletes have one
An admin sets the club's target for the current season in hours, in half hours, from 0 to 500. The target belongs to the season: a new season uses the latest earlier target until an admin sets its own, and earlier seasons keep theirs. Only athletes have a target. Coaches, managers, committee members and parents have none unless they are also athletes. Until a target is set the app says so, and hours can still be logged.
- Decided: Matt, 11 December 2026, community hours design, choices 7 and 8
- Code: `db:admin_set_community_hours_target`, `db:community_hours_target`, `src/app/community-hours/settings.tsx`
- Tests: `supabase/tests/community-hours.sql::the committee cannot set the target`, `supabase/tests/community-hours.sql::next season uses the latest target`, `supabase/tests/community-hours.sql::a coach has no target of their own`, `src/__tests__/community-hours-screens.test.tsx::starts from what the club has saved and saves the target and the name`, `src/__tests__/community-hours-screens.test.tsx::asks an admin to set the target before anything else`
- Guide: [Community hours target and extra hours](../user-guide.md#community-hours-target-and-extra-hours)
- Manual: `community-hours`

### CH-3 Extra hours for an athlete, under the club's own name
An admin can give any athlete extra hours for the season on top of the club's target, and names them once for the whole club, such as "AUSTEAM" (the name starts as "Extra"). The athlete's goal is the target plus their extra hours. Extra hours are for athletes only, and an admin can't set their own.
- Decided: Matt, 11 December 2026, community hours design, choice 6
- Code: `db:admin_set_extra_community_hours`, `src/lib/community-hours.ts::goalHours`
- Tests: `supabase/tests/community-hours.sql::an admin gives an athlete extra hours`, `supabase/tests/community-hours.sql::extra hours are for athletes, not a coach`, `supabase/tests/community-hours.sql::an admin cannot set their own extra hours`, `src/lib/__tests__/community-hours.test.ts::aims for the club’s target plus their extra hours`, `src/__tests__/community-hours-screens.test.tsx::sets one athlete’s extra hours, in the club’s words`
- Guide: [Community hours target and extra hours](../user-guide.md#community-hours-target-and-extra-hours)
- Manual: `community-hours`

### CH-4 Athletes log their own hours; a verified parent logs for a child
An athlete logs hours they did: the day (not in the future, and no more than a year back), the hours in half hours up to 24, and what they did and where in 3 to 300 characters. There are no photos or files. A verified parent or guardian logs for their child under 18, and the log names the parent. Nobody else logs for an athlete: not coaches, managers, the committee or admins. A log waits for the committee. Until it's approved, the athlete (or the parent) can change it or withdraw it; a withdrawn log is kept in the database and no longer shows or counts. Once the athlete turns 18 the parent no longer reads or logs.
- Decided: Matt, 11 December 2026, community hours design, choice 4
- Code: `db:log_community_hours`, `db:change_community_hours`, `db:withdraw_community_hours`, `db:can_log_community_hours_for`, `src/app/community-hours/log.tsx`
- Tests: `supabase/tests/community-hours.sql::a verified parent logs for their child`, `supabase/tests/community-hours.sql::an unverified parent cannot log for the child`, `supabase/tests/community-hours.sql::a coach cannot log for their athlete`, `supabase/tests/community-hours.sql::an admin cannot log for an athlete`, `supabase/tests/community-hours.sql::a withdrawn log is kept`, `supabase/tests/community-hours.sql::at 18 the parent no longer logs for them`, `src/__tests__/community-hours-screens.test.tsx::sends the day, hours and what they did for the committee to approve`, `src/__tests__/community-hours-screens.test.tsx::withdraws a waiting log only after a second tap`
- Guide: [Community hours](../user-guide.md#community-hours)
- Manual: `community-hours`

### CH-5 The committee and admins approve, never their own or their own child's
Committee members and admins approve a log or send it back with a reason, which is needed. Only approved hours count towards the target. Nobody decides a log for themselves, one they logged, or one for a child they are a parent or guardian of: those logs aren't in their list and the database refuses them. A committee member whose Working With Children Check has lapsed can't approve or read logs. An approved log can't be changed, withdrawn or decided again. A log sent back shows its reason to the athlete and their parents, who change it and send it again, which clears the old answer.
- Decided: Matt, 11 December 2026, community hours design, choice 5
- Code: `db:decide_community_hours`, `db:can_decide_community_hours`, `db:community_hours_to_approve`, `src/app/community-hours/approve.tsx`
- Tests: `supabase/tests/community-hours.sql::an athlete cannot approve their own hours`, `supabase/tests/community-hours.sql::a committee member cannot approve their own child''s hours`, `supabase/tests/community-hours.sql::an admin cannot approve their own hours`, `supabase/tests/community-hours.sql::a coach cannot approve`, `supabase/tests/community-hours.sql::a committee member whose check expired cannot approve`, `supabase/tests/community-hours.sql::sending back needs a reason`, `supabase/tests/community-hours.sql::approved hours cannot be decided again`, `src/__tests__/community-hours-screens.test.tsx::needs a reason to send a log back`, `src/__tests__/community-hours-screens.test.tsx::approves in one tap and takes the log off the list`
- Guide: [Approving community hours](../user-guide.md#approving-community-hours)
- Manual: `community-hours`

### CH-6 Who sees an athlete's hours
An athlete sees their own hours and logs. A verified parent or guardian sees their child's, until the child turns 18. The committee and admins see every athlete's totals and logs. Coaches and managers see the totals of the athletes they coach or manage (hours approved, waiting and the goal) and never what the hours were for. Physios, guests, statisticians and teammates see nothing. Nothing is public and there is no leaderboard. The tables are closed to the app and read only through functions that apply these rules.
- Decided: Matt, 11 December 2026, community hours design, choice 8
- Code: `db:can_see_community_hours_of`, `db:community_hour_entries_of`, `db:community_hours_progress`, `src/app/community-hours/athletes.tsx`
- Tests: `supabase/tests/community-hours.sql::members cannot read the logs directly`, `supabase/tests/community-hours.sql::an athlete cannot read a teammate''s logs`, `supabase/tests/community-hours.sql::a coach cannot read what an athlete''s hours were for`, `supabase/tests/community-hours.sql::a coach sees only athletes they coach`, `supabase/tests/community-hours.sql::a physio sees no totals`, `supabase/tests/community-hours.sql::an unverified parent cannot read the child''s logs`, `supabase/tests/community-hours.sql::at 18 the parent no longer reads the logs`, `src/__tests__/community-hours-screens.test.tsx::shows a coach totals only: nothing opens, and it says why`
- Guide: [11. Who can see what](../user-guide.md#11-who-can-see-what)
- Manual: `community-hours`

### CH-7 To-dos only for what someone must act on
The committee and admins get one to-do while logs wait for them, counted ("Approve 3 logs of community hours"). An athlete gets a to-do for each of their logs sent back, and a parent gets it naming the child. A to-do never carries the reason. There is no to-do or reminder about hours still to do: the app doesn't nag.
- Decided: Matt, 11 December 2026, community hours design, choice 9
- Code: `db:member_todos`, `src/lib/todos.ts::communityHoursTodos`
- Tests: `supabase/tests/community-hours.sql::the committee has a to-do to approve one log`, `supabase/tests/community-hours.sql::the parent has a to-do naming the child`, `supabase/tests/community-hours.sql::the to-do never carries the reason`, `supabase/tests/community-hours.sql::the adult athlete has no community hours to-do`, `src/lib/__tests__/community-hours.test.ts::asks the committee to approve logs, counted, opening the list`, `src/lib/__tests__/community-hours.test.ts::tells a parent by the child’s name, one to-do for each child`
- Guide: [Community hours](../user-guide.md#community-hours)

### CH-8 Short screens that lead with where the athlete stands
Community hours opens on the athlete's hours against their goal, with what is left and what is waiting, and a bar in the text colour, never the club's colour. Logs sent back come first; a few logs show at a time and earlier seasons are folded away. A member with one person to look at and no other job sees that person straight away; others get a short list of people and jobs. The card sits in Me for an athlete, Family for a parent, Team for coaches and managers, and the Club tab's Season area for the committee and admins.
- Decided: Matt, 11 December 2026, community hours design; short screens (Matt, 23 November 2026, UI spec)
- Code: `src/components/community-hours.tsx`, `src/app/community-hours/index.tsx`, `src/lib/home-layout.ts::communityHours`
- Tests: `src/__tests__/community-hours-screens.test.tsx::leads with their hours against the target, extra hours named the club’s way`, `src/__tests__/community-hours-screens.test.tsx::shows a few logs at a time, and folds earlier seasons away`, `src/__tests__/community-hours-screens.test.tsx::shows one child’s hours and logs straight away, by name`, `src/lib/__tests__/community-hours.test.ts::fills the bar by approved hours, from empty to full and no further`
- Guide: [Community hours](../user-guide.md#community-hours)

### CH-9 Opportunities and the later parts are decided and not built
The committee and admins will post opportunities that athletes sign up to, with the hours logging themselves once the committee approves. The rules Matt accepted: a verified parent says yes before an under 18 holds a place; an opportunity run outside the club takes under 18s only with a named club adult who holds a current Working With Children Check, and the organiser gets nothing from the app; only the committee, admins and that named adult see who signed up, everyone else sees a count; one notification for a new opportunity; athletes withdraw before it starts and there is no waiting list at first. Later still: opportunities on the calendar, a waiting list, a community hours report and videos. Community hours aren't in the club's keep periods yet: until they are, logs stay until the athlete's account is deleted, and go with it.
- Decided: Matt, 11 December 2026, community hours design, choices 1 to 3 and 9 to 11
- Tests: not testable: decided, nothing built
- Not built: opportunities and sign-ups (part 2); calendar, waiting list, report and videos (part 3); a keep period for community hours under Record keeping (choice 11: the same as goals and attendance).
