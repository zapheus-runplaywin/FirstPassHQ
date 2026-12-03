# Game day

**Rule prefix:** GAME

## Intent

On game day four FirstPass products work from one record of the game, kept in the club's own HQ database: FirstPass Vantage records it, FirstPass Vision lets coaches follow it live and review it, FirstPass Studio streams it, and HQ uses it for game goals, selections and reports. HQ owns the rules for who may record a game and who may see one, so the same people are let in whichever app they open. Recording a game puts an adult beside children, so statisticians are checked like coaches, and a stand-down stops them at once.

These are the cross-product rules for games. The Vantage and Vision specs (`firstpassvisionvantage`, `docs/specs/`) and the Studio specs (`firstpassstudio`, `docs/specs/`) point here rather than repeat them.

## Rules

### GAME-1 One record of each game, in the club's database
A game, its events, snapshots and line-up live in the club's HQ project. Vantage creates and records games; Vision, Studio and HQ read them through database functions that apply the rules below, never through tables of their own. Events are numbered in order and read a page at a time. A game function has one signature: a second version with other arguments is refused, because it would get round the checks.
- Decided: Matt, 15 October 2026 (#120); cross-product review 15 November 2026 (`docs/new-app-conventions.md`)
- Code: `db:create_game`, `db:append_game_events`, `db:save_game_snapshot`, `db:set_game_status`, `db:broadcast_game_event`, `docs/new-app-conventions.md`
- Tests: `supabase/tests/vision-coach-view.sql::first page: 1000 events in seq order`, `supabase/tests/vision-coach-view.sql::next page carries on after the last seq`, `supabase/tests/game-helper.sql::no overloads of the game functions`, `supabase/tests/game-recording-stand-down.sql::no second append_game_events overload`
- Guide: [14. Game day: FirstPass Vantage and Vision](../user-guide.md#14-game-day-firstpass-vantage-and-vision)
- Manual: `game-day`, `game-day-apps`

### GAME-2 Statisticians record, and need a check
Statisticians and admins record games. A statistician needs a Working With Children Check like a coach, unless exempt with a reason or a parent volunteer; statisticians who held the role before the rule keep recording until a date an admin sets (90 days ahead by default), which can be brought forward but never pushed back or cleared. The check is asked again on every write, so a lapsed check stops recording without waiting for the app to notice.
- Decided: Matt, 23 October 2026 (#170)
- Code: `db:is_statistician`, `db:statistician_checks_from`, `db:admin_set_statistician_checks_from`, `db:needs_wwcc`
- Tests: `supabase/tests/statistician-checks.sql::a statistician needs a check`, `supabase/tests/statistician-checks.sql::expired check: cannot record games`, `supabase/tests/statistician-checks.sql::admin cannot push the date back`, `supabase/tests/statistician-checks.sql::no check: Vantage refuses a new game`
- Guide: [Statisticians](../user-guide.md#statisticians)
- Manual: `vantage-recording`, `wwcc`

### GAME-3 A stand-down stops recording at once
A statistician who is stood down can't add events, change a game or save a snapshot from that moment, even mid-game; what they recorded before stays. An admin can finish the game. Lifting the stand-down lets them record again.
- Decided: Matt, 15 November 2026, cross-product review (#212)
- Code: `db:append_game_events`, `db:set_game_status`, `db:save_game_snapshot`, `db:admin_stand_down`
- Tests: `supabase/tests/game-recording-stand-down.sql::nothing was written to G1 while they were stood down`, `supabase/tests/game-recording-stand-down.sql::what Sam and Quinn recorded before stays`, `supabase/tests/game-recording-stand-down.sql::Alex finishes G1 after the stand-down`, `supabase/tests/game-recording-stand-down.sql::lifted: Sam records on G1 again`
- Guide: [Statisticians](../user-guide.md#statisticians)
- Manual: `stand-downs`

### GAME-4 Who may see a game
Statisticians and admins see every game. Coaches and managers who may work with children (approved, not stood down, check current) see the games of their squads and teams, and of the teams in a squad they are on. Physios, athletes, parents and guardians, guests and the committee see none through HQ's game functions. A coach who leaves the team, or is stood down, stops seeing its games at once. One rule, `may_view_game`, decides it for the game list, its events, snapshots, the live Realtime topic and following.
- Decided: Matt, 15 October 2026 (#120); a squad's staff see its teams' games, 15 November 2026, cross-product review (#215)
- Code: `db:may_view_game`, `db:is_game_member`, `db:coach_team_games`, `db:may_view_team_games`
- Tests: `supabase/tests/squad-staff-games.sql::may_view_game explains the squad rule`, `supabase/tests/vision-coach-view.sql::physio, athletes and parents can`, `supabase/tests/vision-coach-view.sql::coach who left the team reads none of its events`, `supabase/tests/follow-game.sql::stood-down coach reads none of a game they followed`, `supabase/tests/vision-coach-view.sql::squad coach follows it on Realtime`
- Guide: [Following a game in Vision](../user-guide.md#following-a-game-in-vision)
- Manual: `vision-follow`

### GAME-5 Coaches follow a game without a code
A coach or manager who may see a game (GAME-4) opens it in Vision by choosing it: `follow_game` adds them as a viewer, as many times as they tap, and a finished game still opens after its code has expired. Following counts no failed attempts. The pair code is only for a statistician pairing a second device, and wrong codes are counted.
- Decided: Matt, 15 November 2026, cross-product review: "drop the Vision pair code for coaches" (#214)
- Code: `db:follow_game`, `db:pair_game`, `db:new_game_pair_code`
- Tests: `supabase/tests/follow-game.sql::head coach follows finished game 3 after its code expired`, `supabase/tests/follow-game.sql::twenty taps in a row all work`, `supabase/tests/follow-game.sql::following records no failed attempts`, `supabase/tests/follow-game.sql::misses still count for codes`, `supabase/tests/vision-coach-view.sql::the pair code no longer works for coaches`
- Guide: [Following a game in Vision](../user-guide.md#following-a-game-in-vision)
- Manual: `vision-follow`, `vision-live`

### GAME-6 A helper statistician
A game takes a second statistician as its helper only once its recorder turns the helper on (or an admin does). The helper joins with the game's code, saves substitutions and corrections on their own numbered stream, and the recorder keeps recording. A game has one helper: a new one makes the one before a viewer, and what they saved stays with the game. A wrong code is counted; a refusal for the helper being off or for role counts nothing.
- Decided: Matt, 17 November 2026 ("Off or Helper only"; cross-check mode dropped), built 18 November 2026 (#223)
- Code: `db:set_game_helper`, `db:pair_game_helper`
- Tests: `supabase/tests/game-helper.sql::a game takes no helper until its recorder says so`, `supabase/tests/game-helper.sql::the helper saves a substitution and a correction`, `supabase/tests/game-helper.sql::there is one helper`, `supabase/tests/game-helper.sql::the recorder keeps recording`, `supabase/tests/game-helper.sql::a refusal by role counts no failed attempt`
- Guide: [Helping with a game](../user-guide.md#helping-with-a-game)
- Manual: `vantage-helper`

### GAME-7 Shadow streams stay with the statisticians
A statistician who pairs with the code records as a shadow, on a stream of their own, to check the recording. Coaches, managers and Studio read only the game's main stream, never a shadow.
- Decided: Matt, 15 October 2026 (#120); Vision tests 13 November 2026 (#210)
- Code: `db:pair_game`, `db:is_game_member`
- Tests: `supabase/tests/follow-game.sql::a statistician pairs as a shadow with the code`, `supabase/tests/vision-coach-view.sql::coach never reads the shadow stream`, `supabase/tests/studio-access.sql::Studio never reads a shadow stream`
- Guide: [Recording a game in Vantage](../user-guide.md#recording-a-game-in-vantage)
- Manual: `vantage-recording`

### GAME-8 Studio reads only what it streams
The Studio operator (ACC-16) lists the live and finished PlayHQ games and reads their main events, latest snapshot and line-up, and nothing else in the club: no pair code, recorder, device or who made a game, no injuries, no rosters. A child is named with their own stats on a stream only while a verified parent's consent stands (CS-13).
- Decided: Matt, 13 November 2026 (#209); publish consent 15 November 2026 (#216)
- Code: `db:studio_games`, `db:studio_live`, `db:studio_lineup`, `db:can_studio_read_game`
- Tests: `supabase/tests/studio-access.sql::studio_games has no pair code, recorder, device or who made it`, `supabase/tests/studio-access.sql::Studio reads the live and the finished PlayHQ game, nothing else`, `supabase/tests/studio-access.sql::no injuries for Studio`
- Guide: [Studio](../user-guide.md#studio)
- Manual: `studio-streams`
