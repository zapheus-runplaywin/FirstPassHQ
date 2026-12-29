# Goals, KPIs and game stats

**Rule prefix:** GOAL

## Intent

Athletes set goals for their next game and reflect on them afterwards with their coaches; teams set team goals together; people have season KPIs to work towards. These belong to the athlete, their team and their coaches. Goals live in the team's context, not on Today. Game stats recorded in FirstPass Vantage help coaches talk with an athlete, and are not for anyone else.

## Rules

### GOAL-1 Game goals for the next game
An athlete sets goals for their team's next PlayHQ game, from 7 days before it until it starts (end of that day when there's no time), up to 300 characters each; coaches can add goals for the athlete. Only one game is open at a time; byes are left out. The game counts as played 90 minutes after it starts; then the athlete rates and reflects on each goal and their coaches comment. Played games stay until the season is archived.
- Decided: Matt, 8 October 2026 (#62: "Where there is a fixtured game in the next 7 days allow an athlete to set goals against that game"); by team #66
- Code: `db:save_game_goal`, `db:reflect_on_game_goal`, `db:add_game_goal_comment`, `db:next_goal_game`, `db:fixture_goals_close_at`, `src/lib/goals.ts`
- Tests: `supabase/tests/game-goals.sql::athlete sets a goal for the next game`, `supabase/tests/game-goals.sql::goal over 300 characters refused`, `supabase/tests/game-goals.sql::goal more than 7 days out refused`, `supabase/tests/game-goals.sql::reflection before the game refused`, `src/lib/__tests__/goals.test.ts`, `src/__tests__/goals-screens.test.tsx`
- Guide: [Game goals](../user-guide.md#game-goals)
- Manual: `game-goals`, `coaching-game-goals`

### GOAL-2 Parents view goals, they don't set them
An athlete's goals, reflections and coach comments are seen by the athlete, their parents and their coaches (with a current check). Parents only view: they can't add, change, remove or reflect on goals. The committee, admins, managers and physios don't see individual goals. An athlete under 18 is told their parents see them too.
- Decided: Matt, 9 October 2026 (#82: "Guardians should only see goals and reflections")
- Code: `db:can_view_game_goals`, `db:acts_for_athlete`
- Tests: `supabase/tests/game-goals.sql::guardian cannot set goals`, `supabase/tests/game-goals.sql::physio cannot set goals`, `supabase/tests/game-goals.sql::admin cannot set goals`, `supabase/tests/game-goals.sql::coach with a lapsed check cannot set goals`, `src/__tests__/goals-screens.test.tsx::an athlete under 18 is told their parents or guardians see them too`
- Guide: [Game goals](../user-guide.md#game-goals-1)
- Manual: `game-goals`

### GOAL-3 Team goals stay with the team
Coaches set team goals for a game; the team's athletes and coaches comment on them, and parents read them. Only the team's own people read them: its athletes, its coaches with a current check, and its athletes' parents. Its managers and physios don't read or comment on them, and nor do admins or the committee (any of them only as one of those people). A member removes their own comment; the team's coaches remove any.
- Decided: Matt, 8 to 11 October 2026 (#62, #81); admins out 27 November 2026 (#318: "An admin doesn't need to see the team goals. This is a team thing and somewhat private to that team"); lapsed coaches out 6 November 2026 (#202); managers confirmed out 30 December 2026 ("The app is correct, please update the spec")
- Superseded: managers could comment on team goals too (#81, 11 October 2026), until the coach guide audit took them out on 17 October 2026 (`supabase/migrations/20261017040000_coach_guide_audit.sql`). This rule still said they could until 30 December 2026.
- Code: `db:can_view_team_goals`, `db:save_team_game_goal`, `db:add_team_game_goal_comment`, `src/components/team-goals.tsx`
- Tests: `supabase/tests/team-goals-stay-with-the-team.sql::admin reads no team goals`, `supabase/tests/team-goals-stay-with-the-team.sql::committee reads no team goals`, `supabase/tests/team-goals-stay-with-the-team.sql::manager reads no team goals`, `supabase/tests/coach-guide-audit.sql::manager cannot comment`, `supabase/tests/team-goals-stay-with-the-team.sql::parent reads the team goal`, `supabase/tests/team-goals-current-check.sql::lapsed coach reads no team goals`, `supabase/tests/team-goals-current-check.sql::current coach reads the comments`, `supabase/tests/game-goals.sql::guardian cannot comment on team goals`
- Guide: [Team goals](../user-guide.md#team-goals)
- Manual: `game-goals`

### GOAL-4 Game stats beside goals are for coaches only
An athlete's own figures from a game recorded in FirstPass Vantage (shots, gains, turnovers, time on court, Net Points) show on that game's goals page to the athlete's coaches only, and to a selection panel during a round (SEL-10). The athlete and their parents don't see them; nor a coach whose check lapsed or who is stood down, or the statistician. Nothing new is stored: the `game-stats` edge function works out one athlete's figures with the same engine Vantage and Vision use.
- Decided: Matt, 22 November 2026 (#273)
- Code: `supabase/functions/game-stats/index.ts`, `supabase/functions/game-stats/stats.ts`, `db:goal_game_stats_access`, `src/lib/game-stats.ts`, `.github/workflows/game-stats-function.yml`
- Tests: `supabase/tests/game-stats-in-goals.sql::the athlete is not told about their own game`, `supabase/tests/game-stats-in-goals.sql::their verified parent is not`, `supabase/tests/game-stats-in-goals.sql::a stood-down coach of the team is not`, `supabase/tests/game-stats-in-goals.sql::the statistician who recorded it is not`, `supabase/functions/game-stats/__tests__`, `src/lib/__tests__/game-stats.test.ts`
- Guide: [Game goals](../user-guide.md#game-goals)
- Manual: `coaching-game-goals`

### GOAL-5 Season KPIs
Season KPIs and OKRs are off by default (a club feature). Each belongs to one person in one squad or team and stays with that season's group as history. The committee and admins set them for coaches and managers; a head coach for their assistant coaches; a group's coaches for its athletes. A KPI is one measure with a target; an OKR has 1 to 5 key results. The person and whoever set it record progress; only a setter records the final result. Admins set each season's review dates; setters get a to-do to write each review, then the person to confirm it.
- Decided: Matt, 16 October 2026 (#131)
- Code: `db:save_season_kpi`, `db:record_kpi_progress`, `db:set_kpi_result`, `db:save_kpi_review`, `db:kpi_review_todos`, `db:admin_save_kpi_review_point`, `src/lib/kpis.ts`
- Tests: `supabase/tests/season-kpis.sql::committee set a review date`, `supabase/tests/season-kpis.sql::coach set own result`, `supabase/tests/season-kpis.sql::six key results allowed`, `src/lib/__tests__/kpis.test.ts`, `src/__tests__/kpis-screens.test.tsx`
- Guide: [Season KPIs](../user-guide.md#season-kpis)
- Manual: `season-kpis`, `setting-kpis`, `kpis-for-staff`

### GOAL-6 Who reads KPIs
KPIs are read by the person, whoever can set them, admins, and an under 18's parents. The committee doesn't see athletes' KPIs. Teammates never see each other's, and athletes and parents never see coaches' or managers'. A coach's or admin's view of an under 18's KPIs goes in the record access log.
- Decided: Matt, 16 October 2026 (#131)
- Code: `db:kpi_relation`, `db:season_kpi_sheet`
- Tests: `supabase/tests/season-kpis.sql::committee can read an athlete`, `supabase/tests/season-kpis.sql::coach reads the manager`, `supabase/tests/record-access.sql::coach logs goals`
- Guide: [Season KPIs](../user-guide.md#your-season-kpis)
- Manual: `season-kpis`

### GOAL-7 Admins see which games were recorded
Admins see a Games list of the club's PlayHQ games and whether each was recorded in Vantage; for games nobody recorded, PlayHQ's results fill in the score.
- Decided: Matt, 22 November 2026 (#273, #274)
- Code: `db:admin_games`, `db:playhq_unrecorded_games`, `src/app/admin/games.tsx`
- Tests: `supabase/tests/game-stats-in-goals.sql::signed-in members can call admin_games (it answers admins only)`, `supabase/tests/playhq-season-results.sql`, `src/__tests__/admin-games-screen.test.tsx`
- Guide: [Games](../user-guide.md#games)
- Manual: `games-recorded`
