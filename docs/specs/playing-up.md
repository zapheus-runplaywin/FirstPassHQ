# Playing up

**Rule prefix:** PLAY

## Intent

Competitions let an athlete play up: a 20 & Under athlete fills in for Open for a game, or Open A athletes join Open for a tour. Each competition sets its own rules, such as four games before the athlete must move up for good, and it is the competition that enforces them, for finals eligibility and for athletes elevated too many times. HQ keeps a clean record so the club knows where each athlete stands: which moves each competition allows, who was brought in for which game, and how many games each athlete has actually played up. It warns at a limit and never blocks, because the competition decides.

An athlete brought in for a game keeps their own team and is in the higher team for that game's day only, using the temporary team places tours use (TEAM-2, TOUR-10), so they're on its roster, chat groups and the game. Matt's choices are in the thread "Add tour rosters and tasks for managers" (12 December 2026: "Build it then we can test it in real life"; card "Build it as planned").

## Rules

### PLAY-1 What each PlayHQ competition is for
Each PlayHQ competition an admin adds on **Fixtures** has a type: **Main** (the season's league, at most one a season), **Preseason**, **Tour** (linked to one of the season's tours, whose games then show on the tour) or **Other**, the type a competition starts with. Only admins set it. A tour's games are the games of the competitions linked to it, seen by whoever sees the tour (TOUR-2).
- Decided: Matt, 12 December 2026, thread "Add tour rosters and tasks for managers" ("Tour games are likely to be a different competition in PlayHQ. So we need the ability to add extra PlayHQ competitions and associate with a tour. We should have a primary competition. But in WANL there might be a preseason comp prior to the main competition also.")
- Code: `db:admin_set_competition`, `db:admin_competition`, `db:tour_games`, `src/app/admin/competition.tsx`, `src/app/admin/fixtures.tsx`
- Tests: `supabase/tests/playing-up.sql::a coach cannot set what a competition is for`, `supabase/tests/playing-up.sql::a season has only one main competition`, `supabase/tests/playing-up.sql::a tour competition needs its tour`, `supabase/tests/playing-up.sql::the tour lists the linked competition''s games`, `supabase/tests/playing-up.sql::someone who doesn''t see the tour doesn''t see its games`, `src/__tests__/playing-up-screens.test.tsx::sets what a competition is for`
- Guide: [What each competition is for](../user-guide.md#what-each-competition-is-for)
- Manual: `playing-up`

### PLAY-2 Playing up is a club feature that starts off, and each competition lists its moves
**Playing up** is a switch under Club features and is off until an admin turns it on. Each competition lists the moves it allows, from one of the season's teams to another (never a squad), each with how many games before the athlete must move up for good, or no limit. A pair that isn't listed can't happen. An admin can copy another competition's moves, such as the main competition's into the preseason. Only admins set moves.
- Decided: Matt, 12 December 2026, same thread ("Outside of tours, the playing up should be a feature flag"; "The competitions enforce those rules about playing up, if allowed. So let's configure so we can track if that is something we can create a clean configuration for.")
- Code: `src/lib/club.tsx::playingUp`, `db:playing_up_on`, `db:admin_save_play_up_move`, `db:admin_delete_play_up_move`, `db:admin_copy_play_up_moves`
- Tests: `supabase/tests/playing-up.sql::a head coach cannot set the moves`, `supabase/tests/playing-up.sql::a move is between two teams, not a squad`, `supabase/tests/playing-up.sql::the preseason copies the main competition''s moves`, `supabase/tests/playing-up.sql::nobody brings anyone in while Playing up is off`, `supabase/tests/playing-up.sql::a move that isn''t listed can''t happen`, `src/__tests__/playing-up-screens.test.tsx::adds a move with a limit`
- Guide: [Playing up](../user-guide.md#playing-up)
- Manual: `playing-up`

### PLAY-3 Bringing an athlete in for one game
The head coach of the game's team, or an admin, brings in an athlete the competition's moves allow, for a game whose day hasn't passed. The athlete keeps their own team and has a temporary place in the game's team for that game's day only; if PlayHQ moves the game, the place moves with it. Assistant coaches, managers and athletes can't bring anyone in. Whoever brought someone in can take them off the game until it's counted.
- Decided: Matt, 12 December 2026, same thread ("A fixture would be a game. From PlayHQ most likely"; "Build it then we can test it in real life")
- Code: `db:can_play_up_for`, `db:play_up_choices`, `db:bring_in_for_game`, `db:cancel_play_up`, `db:give_play_up_place`, `db:fixture_moves_play_up_places`, `src/app/playing-up/[id].tsx`, `src/lib/route-access.ts::playUp`
- Tests: `supabase/tests/playing-up.sql::an assistant coach cannot bring anyone in`, `supabase/tests/playing-up.sql::nor an athlete`, `supabase/tests/playing-up.sql::and keeps their own team`, `supabase/tests/playing-up.sql::their place is the game''s day only`, `supabase/tests/playing-up.sql::the place follows the game to its new day`, `supabase/tests/playing-up.sql::nobody is brought in for a game whose day has gone`, `src/__tests__/playing-up-screens.test.tsx::brings an athlete in for a game, warning at the limit`
- Guide: [Playing up](../user-guide.md#playing-up)
- Manual: `playing-up`

### PLAY-4 The athlete's own head coach is told, and can be asked first
The head coach of the athlete's own team always knows: a to-do on Today names the athlete and the game. With the club option **Ask before bringing in** on, a head coach's bring-in is an ask: the athlete's own head coach releases them or keeps them, and only once released do they have a place. An ask nobody answers within 24 hours, or by 7 am on game day if that is sooner, goes to the admins, who can answer it. Admins never need to ask. A declined athlete can be asked again.
- Decided: Matt, 12 December 2026, same thread ("Yes the other head coach should know. Maybe it can be optional to have a request and release process where releases escalate to admin if not actioned."; 24 hours in the plan, card "Build it as planned")
- Code: `db:answer_play_up`, `db:can_answer_play_up`, `db:play_up_escalates_at`, `db:admin_set_play_up_ask_first`, `db:play_ups_home`, `src/lib/playing-up.ts::playUpTodos`
- Tests: `supabase/tests/playing-up.sql::their own head coach is told`, `supabase/tests/playing-up.sql::the head coach''s ask waits`, `supabase/tests/playing-up.sql::the asking head coach cannot release their own ask`, `supabase/tests/playing-up.sql::admins don''t, until it goes to them`, `supabase/tests/playing-up.sql::an ask nobody answered in 24 hours goes to the admins`, `supabase/tests/playing-up.sql::released, the athlete is in`, `supabase/tests/playing-up.sql::declined, they aren''t`, `supabase/tests/playing-up.sql::an admin''s bring-in doesn''t wait`, `src/lib/__tests__/playing-up.test.ts::lists asks, athletes playing up and games to confirm on Today`
- Guide: [Playing up](../user-guide.md#playing-up)
- Manual: `playing-up`

### PLAY-5 Games played are confirmed, never guessed
An athlete brought in counts a game only once it's confirmed: PlayHQ's lineup for the game names them (read by the playhq function, our side's names only, never a player PlayHQ hides, matched on full name or preferred first name and last name), or an admin marks **Played** or **Didn't play**. Until then a started game shows **To confirm** for admins. Counts are per athlete, competition and team; at a move's limit HQ warns the head coach and admins and never blocks.
- Decided: Matt, 12 December 2026, same thread ("PlayHQ should if there was rolling subs. Otherwise don't try and guess, admin can manage games played. The competition should track it to know if athletes are eligible for finals or if they have been elevated too many time.")
- Code: `db:play_up_playhq_game`, `db:admin_play_ups_from_playhq`, `db:admin_set_play_up_played`, `db:play_up_games_played`, `supabase/functions/playhq/play-ups.ts`, `src/lib/playing-up.ts::limitWarning`
- Tests: `supabase/tests/playing-up.sql::an empty lineup changes nothing`, `supabase/tests/playing-up.sql::named in the lineup, played`, `supabase/tests/playing-up.sql::not named, didn''t play`, `supabase/tests/playing-up.sql::a preferred first name matches too`, `supabase/tests/playing-up.sql::a head coach cannot mark games played`, `supabase/tests/playing-up.sql::the competition counts each athlete''s games`, `supabase/functions/playhq/__tests__/play-ups.test.ts::never gives a player PlayHQ hides from the public`, `supabase/functions/playhq/__tests__/play-ups.test.ts::refuses anyone the database refuses, without asking PlayHQ`, `src/lib/__tests__/playing-up.test.ts::warns at the limit and never before`
- Guide: [Playing up](../user-guide.md#playing-up)
- Manual: `playing-up`

### PLAY-6 Who sees playing up
A game's play-ups are seen by admins, the game's head coach and the head coaches of the athletes' own teams. Athletes and parents see a brought-in athlete as part of the team like anyone else, through the team itself. The tables are read only through functions, and an AI assistant's sign-in reads none of them.
- Decided: Matt, 12 December 2026, same thread (card "Build it as planned")
- Code: `db:game_play_ups`, `db:is_head_coach_of`
- Tests: `supabase/tests/playing-up.sql::members cannot read play-ups directly`, `supabase/tests/playing-up.sql::and an athlete doesn''t see who plays up`, `supabase/tests/playing-up.sql::and sees the game''s play-ups`
- Guide: [Playing up](../user-guide.md#playing-up)
- Manual: `playing-up`

### PLAY-7 The playing up report: asks and releases
Admins and committee members with a current check (REG-6) read a **Playing up** report in Reports while Playing up is on, for a season: every ask to bring an athlete in for a game, with the game, competition, athlete and teams, who asked and when, the answer (released, kept, not answered or taken back), who gave it and when, how long it took, whether it went to the admins (nobody answered by the time it goes to them, or an admin answered instead of the athlete's own head coach) and whether the athlete played; and every athlete brought in without an ask, with who brought them in and who took them off. HQ keeps each step as it happens, so an ask taken back, or kept and then asked again, stays in the report. It names athletes, teams and games only, nothing about health or development, read only, with totals that open their lists (REG-8). Nobody reads the history directly.
- Decided: Matt, 12 December 2026, same thread ("Committee report on athlete request and releases for "playing up"")
- Code: `db:play_up_history_write`, `db:play_up_escalation_time`, `db:play_up_report`, `db:play_up_report_seasons`, `src/lib/reports.ts::playUpReport`, `src/app/admin/reports/playing-up.tsx`
- Tests: `supabase/tests/playing-up-report.sql::the report keeps every ask, answer and take-back`, `supabase/tests/playing-up-report.sql::it names who asked and who answered`, `supabase/tests/playing-up-report.sql::an ask goes to the admins 24 hours later, or 7 am on game day if sooner`, `supabase/tests/playing-up-report.sql::a committee member with a current check reads it`, `supabase/tests/playing-up-report.sql::a committee member whose check has expired doesn''t read it`, `supabase/tests/playing-up-report.sql::nor does a head coach`, `supabase/tests/playing-up-report.sql::nobody reads it while Playing up is off`, `supabase/tests/playing-up-report.sql::members cannot read the history directly`, `src/lib/__tests__/playing-up-report.test.ts::counts asks by how they ended, and those brought in without one`, `src/__tests__/report-screens.test.tsx::shows the season’s asks, opens those that went to the admins, and another season when chosen`
- Guide: [Reports](../user-guide.md#reports)
- Manual: `playing-up`, `reports`
