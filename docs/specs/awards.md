# Awards

**Rule prefix:** AWD

## Intent

Clubs vote for their awards (best and fairest, rising star, match awards) in the app. Ballots are secret: members see only their own ballot, nobody can see who voted for whom, and only admins see results, with committee members who hold a current check once voting closes. Voting is for the people the club chooses, by role; parents don't vote as parents.

## Rules

### AWD-1 Setting up an award
An admin creates an award in six short steps: who votes (the whole club or chosen squads and teams, and which roles), who can be voted for (members, or listed names of people not in the app), how many places a ballot has (1 vote, or 3-2-1 and so on), when voting closes and optionally when it opens, whether there's a winner per squad or team, and whether it's voted after every match, with an optional preseason vote weighted against the season's matches. Annual awards can be duplicated into the next season.
- Decided: Matt, 7 to 8 October 2026 (#39, #59 Duplicate); six steps 1 December 2026 (#353)
- Code: `db:admin_save_award`, `db:admin_copy_awards`, `db:admin_delete_award`, `src/lib/award-steps.ts`, `src/lib/awards.ts`
- Tests: `supabase/tests/awards.sql::admin creates a club-wide 3-2-1 award`, `supabase/tests/awards.sql::award voted on by chosen groups needs groups`, `supabase/tests/awards.sql::listed nominees need names`, `supabase/tests/awards.sql::admin removes an award nobody voted in`, `src/lib/__tests__/award-steps.test.ts`, `src/lib/__tests__/awards.test.ts`, `src/__tests__/admin-awards-screens.test.tsx`
- Guide: [Awards](../user-guide.md#awards)
- Manual: `setting-up-awards`

### AWD-2 Ballots are secret
A member sees only their own ballot, and can change their vote until voting closes (still one ballot). Nobody reads anyone else's ballot, admins included. Results never name voters.
- Decided: Matt, 7 October 2026 (#39)
- Code: `db:save_award_ballot`, `db:award_results`, `db:award_vote_breakdown`
- Tests: `supabase/tests/awards.sql::athlete sees only their own ballot and vote`, `supabase/tests/awards.sql::admin cannot read anyone`, `supabase/tests/awards.sql::results never name the voter`, `supabase/tests/awards.sql::still one ballot, votes replaced`
- Guide: [Club awards](../user-guide.md#club-awards)
- Manual: `voting-in-awards`

### AWD-3 Only admins see results, and only once closed
Admins see the results; the full breakdown (places and points per nominee, per group and match) is empty while voting is open. Coaches and the committee see no turnout or breakdown.
- Decided: Matt, 7 to 9 October 2026 (#39, #78 award results PDF)
- Code: `db:award_results`, `db:award_vote_breakdown`, `db:award_turnout`
- Tests: `supabase/tests/awards.sql::breakdown is empty while voting is open`, `supabase/tests/awards.sql::committee sees no breakdown`, `supabase/tests/awards.sql::coach sees no turnout`
- Guide: [Awards](../user-guide.md#awards)
- Manual: `award-results`

### AWD-4 Who votes
Votes go only to athletes, coaches, managers, the committee and admins, as the award says. Parents and guardians don't vote as parents (a coach who is a parent votes as a coach), and physios, guests and temporary helpers don't vote. An athlete can't vote for themselves. A member is offered a vote only when it's open and there is someone to vote for.
- Decided: Matt, 8 October 2026 (#43); parents 17 October 2026 (#141); voting through roles only 21 November 2026 (#269)
- Code: `db:award_slots`, `db:award_voters`, `db:in_award_group`
- Tests: `supabase/tests/awards.sql::guardian cannot vote even when guardians are listed`, `supabase/tests/awards.sql::coach who is a parent votes as a coach`, `supabase/tests/awards.sql::physio cannot vote`, `supabase/tests/awards.sql::athlete cannot vote for themselves`, `supabase/tests/security-follow-ups.sql::squad award nominees are that squad only`
- Guide: [Club awards](../user-guide.md#club-awards)
- Manual: `voting-in-awards`

### AWD-5 Age limits for nominees
An award can limit nominees to an age range (at least one age, under another) on a day (or the day voting closes). People with no date of birth can't be voted for while there is a limit, and admins see how many that leaves out; listed names have no limit.
- Decided: Matt, 8 October 2026 (#63, #65)
- Code: `db:admin_set_award_ages`, `db:award_age_day`, `db:admin_award_missing_birthdays`
- Tests: `supabase/tests/awards.sql::minimum age must be below the maximum`, `supabase/tests/awards.sql::age of 0 refused`, `supabase/tests/awards.sql::coach cannot set ages`
- Guide: [Awards](../user-guide.md#awards)
- Manual: `setting-up-awards`

### AWD-6 An optional day voting opens
An award may have a day voting opens. Before it, nobody is offered a vote and a ballot is refused, whichever app version sends it; for a match award only matches from then on get a vote. Voting can't open after it closes.
- Decided: Matt, 26 November 2026 (#317: "Awards should have an optional voting period")
- Code: `db:admin_set_award_opens`, `db:award_slots`, `db:save_award_ballot`
- Tests: `supabase/tests/award-voting-opens.sql::coach cannot vote before it opens`, `supabase/tests/award-voting-opens.sql::admin is offered no vote before it opens`, `supabase/tests/award-voting-opens.sql::voting cannot open after it closes`, `supabase/tests/award-voting-opens.sql::guardian cannot set when voting opens`
- Guide: [Awards](../user-guide.md#awards)
- Manual: `setting-up-awards`

### AWD-7 Match awards follow PlayHQ fixtures
An admin links the club's teams to PlayHQ competitions; the `playhq` edge function reads the games from PlayHQ's public API and saves them, and match awards are voted on after each game.
- Decided: Matt, 7 to 8 October 2026 (#39, #56)
- Code: `supabase/functions/playhq/index.ts`, `supabase/functions/playhq/fixtures.ts`, `db:admin_save_playhq_season`, `db:save_playhq_fixtures`, `src/lib/playhq.ts`, `.github/workflows/playhq-function.yml`
- Tests: `supabase/tests/admin-seasons-and-teams.sql::admin adds a competition and links a team`, `supabase/functions/playhq/__tests__`, `src/lib/__tests__/playhq.test.ts`, `src/__tests__/admin-calendars-fixtures.test.tsx`
- Guide: [Fixtures](../user-guide.md#fixtures)
- Manual: `fixtures`

### AWD-8 Nominations first, as an option
An admin can have an award start with nominations (off unless chosen). Until the day nominations close, the people who vote in the award nominate one, up to two or up to three people each (the admin chooses) from those who could be voted for, never themselves, and can change their nominations until they close. Adults may add a reason of up to 300 characters; members under 18 pick names only, so no child writes anything. Nominations are secret: only admins see them, as how many each person got and the reasons, never who made them, and the clean-up forgets who nominated whom when it forgets who voted for whom. Voting can't open before nominations close (it opens the next day, or on a later day the admin picks). The ballot holds only people nominated, less any an admin takes off; the shortlist, and nominations themselves, can't change once anyone votes, and nominations can't be turned off once anyone has nominated. Parents, physios, guests and temporary helpers don't nominate, as they don't vote. Members are asked to nominate in their to-do list and on the Awards card.
- Decided: Matt, 13 December 2026 ("Add a nomination process for some awards as an option"); defaults proposed in the thread the same day: voters nominate, 1 to 3 each, everyone nominated on the ballot unless an admin takes them off, reasons from adults only and only admins read them
- Code: `db:admin_set_award_nominations`, `db:award_nomination_slots`, `db:award_nomination_choices`, `db:save_award_nominations`, `db:admin_award_nominations`, `db:admin_set_award_nominee_removed`, `db:award_nominee_rows`, `db:admin_set_award_opens`, `db:purge_expired_records`, `src/app/awards/nominate.tsx`, `src/app/admin/awards/edit.tsx`, `src/app/admin/awards/[id].tsx`, `src/lib/todos.ts`
- Tests: `supabase/tests/award-nominations-and-score-cards.sql::voting cannot open before nominations close`, `supabase/tests/award-nominations-and-score-cards.sql::coach cannot nominate themselves`, `supabase/tests/award-nominations-and-score-cards.sql::under-18 athlete cannot give a reason`, `supabase/tests/award-nominations-and-score-cards.sql::guardian cannot nominate`, `supabase/tests/award-nominations-and-score-cards.sql::committee sees no nominations list`, `supabase/tests/award-nominations-and-score-cards.sql::coach cannot vote for someone taken off`, `supabase/tests/award-nominations-and-score-cards.sql::the shortlist is locked once people vote`, `supabase/tests/award-nominations-and-score-cards.sql::who nominated whom is forgotten with who voted for whom`, `src/__tests__/awards-screens.test.tsx`, `src/__tests__/admin-awards-screens.test.tsx`, `src/lib/__tests__/todos.test.ts`
- Guide: [Club awards](../user-guide.md#club-awards), [Awards](../user-guide.md#awards)
- Manual: `award-nominations`

### AWD-9 Score cards instead of places, as an option
An award with a winner for each squad or team can use a score card instead of 1 vote or 3-2-1 (off unless chosen). Each voter gives each person they can vote for a whole-number score from 0 to 10, or 0 to 5 if the admin chooses, and can skip anyone (someone who didn't play); nobody scores themselves. It works once, after every match and with a preseason share. The winner has the highest total; admins also see how many scores each person got and the average. Score cards stay secret like every ballot (AWD-2) and can't be turned on or off once anyone votes. An older app that can't show a score card is refused, with a message to update.
- Decided: Matt, 13 December 2026 ("make it an option to have a score card for each athlete in a team, rather than vote 3-2-1"); 0 to 10 with 0 to 5 as the other choice, skips and highest total proposed in the thread the same day
- Code: `db:admin_set_award_scores`, `db:save_award_scores`, `db:save_award_ballot`, `db:award_ballot_checks`, `src/app/awards/vote.tsx`, `src/lib/awards.ts`, `src/lib/reports.ts`
- Tests: `supabase/tests/award-nominations-and-score-cards.sql::a club-wide award cannot have a score card`, `supabase/tests/award-nominations-and-score-cards.sql::a 3-2-1 ballot is refused on a score card`, `supabase/tests/award-nominations-and-score-cards.sql::a score above the top is refused`, `supabase/tests/award-nominations-and-score-cards.sql::athlete cannot score themselves`, `supabase/tests/award-nominations-and-score-cards.sql::guardian cannot score`, `supabase/tests/award-nominations-and-score-cards.sql::results add up the scores`, `supabase/tests/award-nominations-and-score-cards.sql::the score card is locked once people score`, `src/__tests__/awards-screens.test.tsx`, `src/lib/__tests__/reports.test.ts`
- Guide: [Club awards](../user-guide.md#club-awards), [Awards](../user-guide.md#awards)
- Manual: `award-score-cards`
