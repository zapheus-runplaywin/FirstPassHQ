# Awards

**Rule prefix:** AWD

## Intent

Clubs vote for their awards (best and fairest, rising star, match awards) in the app. Ballots are secret: members see only their own ballot, nobody can see who voted for whom, and only admins see results. Voting is for the people the club chooses, by role; parents don't vote as parents.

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
