# Squads, teams and seasons

**Rule prefix:** TEAM

## Intent

A club's athletes are grouped into squads and teams for a season. Some clubs pick squads first and name teams from them at selections; others have teams only. The grouping drives almost everything else: who coaches whom, who gets a message, which calendar and chat groups a member sees, where a parent is placed. It must stay simple: one squad and one team per athlete per season.

## Rules

### TEAM-1 Squads are optional
A club runs with squads and teams, or with teams only. With squads on, members join a squad first and teams are named from each squad at selections. With squads off, members join a team straight away. Screens talk about teams in a club without squads.
- Decided: Matt, 7 to 9 October 2026 (#11 "Squads now, teams later", #67 optional squads)
- Code: `db:club_uses_squads`, `src/lib/team-templates.ts`
- Tests: `supabase/tests/admin-seasons-and-teams.sql::four teams with no squads`, `src/lib/__tests__/season-steps.test.ts::talks about teams in a club without squads`, `src/lib/__tests__/club-setup.test.ts::calls the groups step Teams in a club without squads`
- Guide: [Squads and teams](../user-guide.md#squads-and-teams)
- Manual: `squads-and-selections`, `teams-without-squads`

### TEAM-2 One current squad and one current team per athlete
An athlete is in at most one current squad and one current team in a season, enforced by the database. Naming a team with an athlete moves them out of their other team; everyone stays in the squad. A team without a squad draws from the whole club. Next season's places are separate. Coaches, managers and physios can be in any number of teams. A temporary place (an athlete brought in for a tour, TOUR-9) sits beside the athlete's own team and isn't counted.
- Decided: Matt, 20 November 2026, thread "Fix squad-to-team allocation" (#253)
- Decided: Matt, 12 December 2026, thread "Add tour rosters and tasks for managers": temporary places for tours don't count (TOUR-9)
- Code: `db:check_one_group_per_athlete`, `db:admin_set_team_members`, `src/lib/team-placements.ts`
- Tests: `supabase/tests/one-team-per-athlete.sql::there is one current team place per athlete in the squad`, `supabase/tests/one-team-per-athlete.sql::Jordan moved from Open A to Open B`, `supabase/tests/one-team-per-athlete.sql::a coach can be in two squads`, `supabase/tests/one-team-per-athlete.sql::Jordan can be in next season`, `supabase/tests/guardian-views.sql::admin cannot put Jordan in both teams`, `src/lib/__tests__/team-placements.test.ts`
- Guide: [Squads and teams](../user-guide.md#squads-and-teams)
- Manual: `squads-and-selections`

### TEAM-3 Admins name teams and place members
Only admins name teams, put a team in a squad, cut a squad (SEL-29), and place members. Team members must come from the team's squad and take their squad roles. Only approved coaches, managers, physios and athletes join a team; a pending member can't. A coach doesn't see who is in other teams.
- Decided: Matt, 7 October 2026 (#11, #33); one team per athlete #253
- Code: `db:admin_set_team_members`, `db:admin_put_team_in_squad`, `db:admin_place_members`
- Tests: `supabase/tests/admin-seasons-and-teams.sql::coach cannot name teams`, `supabase/tests/admin-seasons-and-teams.sql::team members must be in its squad`, `supabase/tests/admin-seasons-and-teams.sql::a pending member cannot join a team`, `supabase/tests/one-team-per-athlete.sql::a coach does not see who is in other teams`
- Guide: [Squads and teams](../user-guide.md#squads-and-teams)
- Manual: `squads-and-selections`

### TEAM-4 Completing a squad's selections
An admin marks a squad's selections complete (and can undo it). After that, the squad's coaches no longer coach athletes left in the squad only, but still coach their teams; physios still look after them.
- Decided: Matt, 7 October 2026 (#33)
- Code: `db:set_selections_complete`
- Tests: `supabase/tests/admin-seasons-and-teams.sql::after selections the coach no longer coaches the squad-only athlete`, `supabase/tests/admin-seasons-and-teams.sql::admin undoes it`, `supabase/tests/admin-guide-audit.sql::and an athlete left in the squad only`
- Guide: [Squads, teams and selections](../user-guide.md#squads-teams-and-selections)
- Manual: `squads-and-selections`

### TEAM-5 Seasons
A club runs a season at a time, described generically (not May to May). An admin starts the next season (only the next one, once): it copies the squads, empty, and their calendars, not the teams. Members from last season are placed into the new one (guardians come with their children); the old season is archived once everyone is placed. The only season can't be archived. The change-over shows where it's up to in three steps.
- Decided: Matt, 7 to 12 October 2026 (#34, #86); where it's up to 1 December 2026 (#354)
- Code: `db:admin_start_season`, `db:admin_set_season_archived`, `db:returning_members`, `db:season_list`, `src/lib/season-steps.ts`
- Tests: `supabase/tests/admin-seasons-and-teams.sql::only the next season can start`, `supabase/tests/admin-seasons-and-teams.sql::new squads are empty, the team is not copied`, `supabase/tests/admin-seasons-and-teams.sql::admin cannot archive the only season`, `supabase/tests/admin-seasons-and-teams.sql::placed members, and the guardians placed with them, are no longer returning`, `src/lib/__tests__/season-steps.test.ts::is always the same three steps, in order`
- Guide: [Seasons](../user-guide.md#seasons)
- Manual: `seasons`

### TEAM-6 Starting setups
The first time an admin opens Squads and teams they pick a starting setup: AMMNA State Teams (four squads, squads on, no Lightning Academy), WA Netball League (four teams, squads off) or Blank. It can't be applied twice or to a club that already has teams. The app's list and the database's must match.
- Decided: Matt, 12 October 2026 (#88); Lightning Academy taken out 20 November 2026 (#256)
- Code: `src/lib/team-templates.ts::TEAM_TEMPLATES`, `db:admin_apply_team_template`, `db:club_team_template`
- Tests: `supabase/tests/admin-seasons-and-teams.sql::four AMMNA squads, in order`, `supabase/tests/admin-seasons-and-teams.sql::no Lightning Academy in the AMMNA setup`, `supabase/tests/admin-seasons-and-teams.sql::the setup cannot be applied twice`, `supabase/tests/admin-seasons-and-teams.sql::a club with teams cannot start over`
- Guide: [Set up your club](../user-guide.md#set-up-your-club)
- Manual: `starting-setup`

### TEAM-7 Captains
Captains and vice captains are per team only, any number of them, chosen by the team's coaches (not managers, athletes or a squad-only coach); there are no squad captains. Club captains are chosen by admins from the season's approved athletes. A captain can message their team (a club captain the whole club). The club can turn off captains' polls.
- Decided: Matt, 8 to 11 October 2026 (#64, #83); per team only 20 November 2026 (#253)
- Code: `db:set_group_captains`, `db:admin_set_club_captains`, `db:is_group_captain`, `db:is_club_captain`, `db:check_captains_in_teams`, `db:captain_polls_on`
- Tests: `supabase/tests/one-team-per-athlete.sql::no squad captains anywhere`, `supabase/tests/admin-seasons-and-teams.sql::manager cannot choose captains`, `supabase/tests/admin-seasons-and-teams.sql::club captains must be athletes`, `supabase/tests/admin-seasons-and-teams.sql::club captain messages the whole club`, `src/__tests__/route-guards-roles.test.tsx::a captain can no longer send polls, but keeps their polls’ results and still answers surveys`
- Guide: [Captains](../user-guide.md#captains)
- Manual: `captains`

### TEAM-8 Titles
Coaches and managers get a title from their team or squad (such as Head Coach, Sample Team). Admins can give a committee member a title of up to 40 characters. Safeguarding posts and captaincies show as titles on a member's home.
- Decided: Matt, 17 October 2026 (#139); home titles #265
- Code: `db:admin_set_member_title`, `db:can_hold_title`
- Tests: `supabase/tests/admin-seasons-and-teams.sql::admin gives a committee member a title`, `supabase/tests/admin-seasons-and-teams.sql::title over 40 characters refused`
- Guide: [Squads and teams](../user-guide.md#squads-and-teams)
- Manual: `coach-titles`

### TEAM-9 A feature can be piloted with chosen teams
An admin can turn a feature on for everyone, off, or for pilot teams and squads only. In a pilot, the feature shows to the members of those teams and squads (coaches, managers, physios, athletes and their parents) and to the committee and admins; everyone else sees it as off. A feature an admin turned off stays off for admins too.
- Decided: Matt, 16 November 2026, year-end launch plan (#217)
- Code: `db:feature_on_for`, `db:in_pilot`, `db:admin_set_pilot`, `src/lib/pilot.ts`
- Tests: `supabase/tests/team-pilot.sql::no team starts in the pilot`, `supabase/tests/team-pilot.sql::an admin pilots Injuries and Surveys with Sample Team`, `supabase/tests/team-pilot.sql::a squad-only coach is out`, `supabase/tests/team-pilot.sql::a feature an admin turned off stays off for admins`, `src/lib/__tests__/pilot.test.ts`
- Guide: [Club features](../user-guide.md#club-features)
- Manual: `club-features`

### TEAM-10 The Team tab
A coach's or manager's Team tab leads with readiness tiles (numbers), then the chosen squad or team on one screen with its people listed once; an athlete's Team tab is their squad and its people, names and positions only. The list of people says the exceptions first: for the group's coaches, managers and physios, **Needs a look** holds the athletes with a clearance waiting on that member, then those with goal reflections to answer, then those with a current injury. Everyone else has one line, under **Final team**, **Training partners** or **Athletes**, with a captaincy or a temporary place under the name, and the coaches, managers and physios fold behind **Staff**. The game the goals are for is said once above the list, and a row says its own only when it differs. Who sees a status or a goal count is unchanged (ROLE and GOAL rules): an athlete or parent has no **Needs a look**. Admins open one page per team. Team goals stay with the team (GOAL-3).
- Decided: Matt, 26 November 2026, HQ redesign item 11 (#307); flattened 26 November (#318); exceptions first, Matt, 22 December 2026, UX review item 9 ("Build all 16")
- Superseded: athletes then staff in one list, each row with a position and the whole name of the game, and a line above it counting current injuries (#318; 5 December 2026)
- Code: `src/lib/team-hub.ts::rosterGroups`, `src/lib/team-hub.ts::sharedNextGame`, `src/components/team/group-page.tsx`
- Tests: `src/lib/__tests__/team-hub.test.ts::puts those who need a look first: waiting on this member, a reflection to answer, then injured`, `src/__tests__/team-hub.test.tsx::lists its athletes under their place in the team, folds its staff, and counts them`, `src/__tests__/team-hub.test.tsx::someone whose next game is another, or who has none, says so on their own row`, `e2e/specs/team-hub.spec.ts::an athlete`, `src/lib/__tests__/team-hub.test.ts`, `src/__tests__/team-hub.test.tsx`, `src/__tests__/team-screens.test.tsx`
- Guide: [Team, Family and Club](../user-guide.md#team-family-and-club)
- Manual: `hubs`

### TEAM-11 Playing up is a temporary place beside the athlete's own team
An athlete who plays up is never moved: they keep their one current team (TEAM-2) and hold a temporary place in the higher team, for one PlayHQ game's day ([playing-up.md](playing-up.md), PLAY-3) or for a tour's dates ([tours.md](tours.md), TOUR-9 and TOUR-10). Nothing else puts an athlete in two teams at once.
- Decided: Matt, 12 December 2026, thread "Add tour rosters and tasks for managers" ("Build it then we can test it in real life")
- Superseded: until 12 December 2026 playing a child up into an older team's squad (play-up placement) was discussed and not built, to be built only when Matt asked (Matt, 20 November 2026)
- Code: `db:bring_in_for_game`, `db:give_play_up_place`
- Tests: `supabase/tests/one-team-per-athlete.sql::there is one current team place per athlete in the squad`, `supabase/tests/playing-up.sql::and keeps their own team`, `supabase/tests/playing-up.sql::their place is the game''s day only`
- Guide: [Playing up](../user-guide.md#playing-up)

### TEAM-12 Placing a new member when approving them
A join request's summary lets an admin correct the squad an athlete, coach, manager or physio asked for (or choose one when they asked for none), and place them straight into a team of the newest season's squads. Choosing a team puts them in its squad too, since team members come from their squad (TEAM-3). An athlete is in one squad and one team, so choosing another moves them (TEAM-2); a coach, manager or physio can be in several. An athlete's team comes from selections, so an athlete is offered only the teams of squads whose squad phase is complete (TEAM-4); a coach, manager or physio is offered every team of the newest season's squads, whatever the phase. Once an athlete is placed in a team there, **Selected as** says whether they are a final team athlete (the default) or a training partner (TOUR-13), as selections would have picked them. A coach's **Coach title**, Head Coach (the default) or Assistant Coach, is chosen on the summary too, and applies to every squad and team they're placed in there; a different title in each is set in the full record, and the summary then shows none chosen until the admin picks one for all. A club without squads joins teams straight away (TEAM-1). Parents follow their child and the other roles have no squad, so they get neither choice. Approve saves through the same checks as the full record.
- Decided: Matt, 19 December 2026, thread "Pick final team when accepting members" ("When accepting a member that is an athlete you can't select final team or training partner, this should be an option if the squad phase is over."): **Selected as** for an athlete placed in a team on the summary
- Decided: Matt, 8 December 2026, thread "Set coach title and team when approving members" ("When approving a coach as a new member there is no option to select head coach or assistant. And both squad and team. Make it easier by allowing this to be set at on boarding."): a coach's title on the summary, and teams for coaches, managers and physios before the squad phase is complete
- Superseded: Matt, 4 December 2026, thread "Let admins place new members in a team": teams offered to everyone only once a squad's squad phase was complete, and a coach's title only in the full record
- Code: `src/lib/team-placements.ts::teamsAfterSquadPhase`, `src/app/admin/[id].tsx`, `src/components/join-request.tsx`, `db:admin_save_member`
- Tests: `src/lib/__tests__/team-placements.test.ts`, `src/lib/__tests__/team-placements.test.ts::offers a coach, manager or physio every team of the newest season, whatever the phase (Matt, 8 December 2026)`, `src/__tests__/join-request-screen.test.tsx::corrects the squad an athlete asked for`, `src/__tests__/join-request-screen.test.tsx::offers the teams of a squad whose squad phase is complete`, `src/__tests__/join-request-screen.test.tsx::places a %s in every team chosen, with the squad`, `src/__tests__/join-request-screen.test.tsx::offers a coach, manager or physio teams before the squad phase is complete (Matt, 8 December 2026)`, `src/__tests__/join-request-screen.test.tsx::still waits for selections before offering an athlete a team`, `src/__tests__/join-request-screen.test.tsx::makes a new athlete a training partner in the team chosen (Matt, 19 December 2026)`, `src/__tests__/join-request-screen.test.tsx::asks whether an athlete is final team or training partner only once they’re in a team`, `src/__tests__/join-request-screen.test.tsx::asks a %s nothing about final team or training partner`, `src/__tests__/join-request-screen.test.tsx::makes a new coach an Assistant Coach in their squad and team (Matt, 8 December 2026)`, `src/__tests__/join-request-screen.test.tsx::shows no title chosen when the full record gave a coach a different one in each`, `src/__tests__/join-request-screen.test.tsx::offers no coach title for a %s`, `src/__tests__/join-request-screen.test.tsx::offers no squad or team for a parent`, `supabase/tests/admin-seasons-and-teams.sql::team members must be in its squad`
- Guide: [Approving members](../user-guide.md#approving-members)
- Manual: `approving-members`

### TEAM-13 An admin opens a member from a squad or team page
On a squad or team page, an admin taps anyone in its people list (athletes, coaches, managers and physios) to open their member page; an athlete's injury line still opens the injury. Nobody else gets member pages from the list: a coach's athlete rows still open game goals (GOAL-3), and athletes, parents, managers and physios see names and positions.
- Decided: Matt, 4 December 2026, thread "Click through report tiles to filtered lists" ("under squads and teams allow each member to be clicked on to see their account")
- Code: `src/components/team/group-page.tsx`
- Tests: `src/__tests__/team-hub.test.tsx::an admin opens each person’s member page, athletes and staff, and the injury line still opens the injury`, `src/__tests__/team-hub.test.tsx::a coach, manager or physio gets no member pages from the people list`, `src/__tests__/team-screens.test.tsx::an admin who isn’t in the team has no team goals, and the database isn’t asked for any`
- Guide: [Squads, teams and selections](../user-guide.md#squads-teams-and-selections)
- Manual: `hubs`
