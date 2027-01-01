# Milestones

**Rule prefix:** MILE

## Intent

A club celebrates its people: games played for the club, years with the club, and anything else it wants to recognise, such as a captaincy or a state selection. The milestones wall shows them, newest first, once an admin has approved each one. It is a club noticeboard, not social media: nothing to like, share, comment on or reply to, no photos and no notifications.

HQ has no record of who took the court in each game, and knows nothing from before the club used it. So it suggests, and an admin checks: games come from the team's PlayHQ fixtures since the member was placed in it, less days they were away, plus a starting number the admin enters; years come from a year the admin enters. A child's milestone shows on the whole wall only with a parent's yes, by first name and last initial (CS-17).

The design, Matt's sixteen choices and the mockups: https://claude.ai/artifact/W6YXamkBZLvUaC2iojUDEC (11 December 2026). Part 2 (fitness tests, personal bests and coach-set goals, then open club records for adults) is decided there and built: [fitness-tests.md](fitness-tests.md).

## Rules

### MILE-1 Milestones is a club feature, off until an admin turns it on
Milestones is a Club features switch, off by default, and can be for everyone or pilot teams only (CLUB-1, TEAM-9). While it's off the wall, the card, the approving screens, the member-page link, the parents' question and the adult's choice are all gone, the database suggests and shows nothing and refuses approving, and nothing is deleted: turning it back on brings everything back as it was.
- Decided: Matt, 11 December 2026, "Go with all sixteen" on the milestones design (choice 1)
- Code: `src/lib/club.tsx::milestones`, `db:milestones_on`, `src/lib/route-access.ts::approveMilestones`, `src/app/_layout.tsx::milestones/index`
- Tests: `supabase/tests/milestones.sql::milestones are off by default`, `supabase/tests/milestones.sql::off: nothing can be approved`, `supabase/tests/milestones.sql::off: the wall is empty`, `supabase/tests/milestones.sql::off: nothing is deleted`, `supabase/tests/milestones.sql::on again: back as it was`, `src/lib/__tests__/route-access.test.tsx::Milestones off closes the wall and approving`, `src/__tests__/route-guards-features.test.tsx`, `src/__tests__/milestones-screens.test.tsx::asks the database for nothing while Milestones is off`, `src/__tests__/home-by-role.test.tsx::the milestones wall stays hidden until an admin turns it on`
- Guide: [Club features](../user-guide.md#club-features)
- Manual: `milestones`

### MILE-2 HQ suggests, an admin approves every one
Nothing shows on the wall until an admin approves it. HQ suggests games at 50 and every 50 after (the member's games before HQ plus the PlayHQ games of the squads and teams they were placed in as an athlete, since they were placed, 90 minutes after the start, byes left out, less days with a reported absence or an absent mark at that squad's or team's session), and years at 5 and every 5 after from the year the admin enters, and adults' new club records and goals reached (MILE-8). HQ suggests no debuts, and an admin can't approve one; a debut approved before that stays stored but no longer shows, on the wall or the admin's list. Each suggestion says how it was counted. The admin approves it (in their own words if they like, up to 120 characters) or chooses Not now, and either way it isn't suggested again; the same milestone can't be decided twice. An admin can add one by hand for any approved member who isn't a temporary helper, and take one down for everyone. Only admins approve, add, take down or enter the counts; coaches, managers and the committee can't. The suggestions are an admin to-do with no notification.
- Decided: Matt, 11 December 2026, milestones design (choices 2 to 4, 7); debuts taken away, Matt, 11 December 2026, thread "Add club milestones and records", "Debuts can be removed then"
- Superseded: "and a debut for the first counted game of each team, within 60 days" (milestones design, 11 December 2026), because juniors would be on the wall mostly for debuts and Matt removed them
- Code: `db:admin_milestone_suggestions`, `db:milestone_games`, `db:admin_save_milestone`, `db:admin_remove_milestone`, `db:admin_milestones`, `db:admin_milestone_details`, `db:admin_set_milestone_details`, `src/app/milestones/approve.tsx`, `src/app/milestones/details/[id].tsx`, `src/lib/milestones.ts`, `src/lib/todos.ts::milestones-to-approve`
- Tests: `supabase/tests/milestones.sql::the admin is told how it was counted, and the away day`, `supabase/tests/milestones.sql::a game before they were placed`, `supabase/tests/milestones.sql::games are every 50`, `supabase/tests/milestones.sql::years are every 5`, `supabase/tests/milestones.sql::no debut is suggested for Kai`, `supabase/tests/milestones.sql::a debut is refused`, `supabase/tests/milestones.sql::an approved debut isn`, `supabase/tests/milestones.sql::a coach can`, `supabase/tests/milestones.sql::the committee can`, `supabase/tests/milestones.sql::a decided milestone can`, `supabase/tests/milestones.sql::Not now: never suggested again`, `supabase/tests/milestones.sql::taken down: not suggested again, and its row is kept`, `src/lib/__tests__/milestones.test.ts`, `src/lib/__tests__/todos.test.ts::asks an admin to approve the milestones HQ suggests`, `src/lib/__tests__/todo-push-parity.test.ts::milestones-to-approve`, `src/__tests__/milestones-screens.test.tsx::approves a suggestion as it is`, `src/__tests__/milestones-screens.test.tsx::takes one down after a warning`, `src/__tests__/milestones-screens.test.tsx::saves the year and games`
- Guide: [Milestones](../user-guide.md#milestones)
- Manual: `approving-milestones`
- Why: HQ only knows a squad's or team's games, not who played, so the admin checks every count before it is shown.

### MILE-3 A child's milestone needs a parent's yes, and shows by first name and last initial
A milestone of a member under 18 shows only while a verified, approved parent or guardian has said yes to the **Milestones** question on the child's consent screen ("celebrate" consent). It then shows on the club's whole wall, to everyone who sees the wall (MILE-5), like an adult's, by first name and the first letter of their surname ("Jordan S."; a one-word name shows alone), never their full surname. If the child loses their last verified guardian it stops showing, and the yes is kept and counts again when one is verified. Withdrawing the yes hides it and keeps the milestone. The child, a coach or an unverified parent can't answer. The question is asked only while Milestones is on for the child, is never a Give consent to-do, and a yes given before stays withdrawable while the feature is off (CS-11, CS-12).
- Decided: Matt, 11 December 2026, milestones design (choices 5 and 6, CS-17); whole wall, Matt, 11 December 2026, thread "Add club milestones and records", "Why are milestones so locked down for under 18s? These are just games records ... It's just a list", then "Whole club, parent's yes kept" on the decision card (privacy assessment section 2, "The milestones wall", redone)
- Superseded: "and then only by first name, and only to the child, their verified parents and guardians, and members of a current (not archived) squad or team the child is in who can use their place there (a coach whose check has lapsed can't). Nobody else sees it, admins and the committee included." (milestones design, 11 December 2026)
- Code: `db:may_see_milestones_of`, `db:has_celebrate_consent`, `db:milestone_name`, `src/lib/milestones.ts::childWallName`, `db:set_child_celebrate_consent`, `db:my_child_consents`, `src/lib/consents.ts::celebrate`, `src/app/consent/[id].tsx::set_child_celebrate_consent`
- Tests: `supabase/tests/milestones.sql::without a parent`, `supabase/tests/milestones.sql::Jordan can`, `supabase/tests/milestones.sql::the coach can`, `supabase/tests/milestones.sql::the celebrate question makes no Give consent to-do`, `supabase/tests/milestones.sql::first name and last initial`, `supabase/tests/milestones.sql::a one-word name: no initial`, `supabase/tests/milestones.sql::never his surname`, `supabase/tests/milestones.sql::Logan (parent) sees Jordan`, `supabase/tests/milestones.sql::Harper (committee, not in his squad) sees Jordan`, `supabase/tests/milestones.sql::Quinn (another squad) sees Jordan`, `supabase/tests/milestones.sql::Alex (admin, not in his squad) sees Jordan`, `supabase/tests/milestones.sql::Gale (a guest) still sees nothing, Jordan`, `src/__tests__/milestones-screens.test.tsx::shows a child`, `supabase/tests/milestones.sql::the withdrawn consent is kept`, `supabase/tests/milestones.sql::no verified parent: Casey doesn`, `supabase/tests/milestones.sql::verified again: shown again`, `src/lib/__tests__/consents.test.ts::asks about milestones only while the club has Milestones on`, `src/__tests__/guardian-record-screens.test.tsx::says yes to milestones, then goes back`, `src/__tests__/guardian-record-screens.test.tsx::keeps a yes to milestones withdrawable while Milestones is off`
- Guide: [Giving consent](../user-guide.md#giving-consent)
- Manual: `consent`

### MILE-4 Members under 18 see the same wall as everyone
A member under 18 sees the club's whole wall, the same list as an adult: every milestone they may see (MILE-3, MILE-5), with the Last 12 months and Earlier tabs, on a card called Milestones.
- Decided: Matt, 11 December 2026, thread "Add club milestones and records", "Whole club, parent's yes kept" on the decision card
- Superseded: "A member under 18 never sees the club's whole wall: only milestones of people in a current squad or team they share (and their own), at most the newest five, on a card called Team milestones, with no Earlier tab." (milestones design, choice 6, 11 December 2026)
- Code: `db:milestone_wall`, `db:may_see_milestones_of`, `src/app/milestones/index.tsx`
- Tests: `supabase/tests/milestones.sql::Jordan sees Quinn`, `supabase/tests/milestones.sql::Riley sees Kai`, `supabase/tests/milestones.sql::a member under 18 sees them all`, `supabase/tests/milestones.sql::an adult sees them all`, `src/__tests__/milestones-screens.test.tsx::gives a member under 18 the same wall as everyone`, `src/__tests__/home-by-role.test.tsx::a member under 18 has the same milestones card as everyone`
- Guide: [Club milestones](../user-guide.md#club-milestones)
- Manual: `milestones`

### MILE-5 Who sees the wall
An adult's approved milestones, and a child's with a parent's yes, are seen by every approved member with a role, members under 18 included: not guests, temporary helpers or someone whose only role is Studio. The card is in Team for people who play or work in a squad or team, else Family for a parent, else Club for the committee and admins.
- Decided: Matt, 11 December 2026, milestones design (choice 6)
- Code: `db:may_see_milestones_of`, `src/lib/route-access.ts::milestones:`, `src/lib/home-layout.ts::milestones:`, `src/components/home/cards.tsx::Milestones`
- Tests: `supabase/tests/milestones.sql::Harper (committee, no team) sees Kai`, `supabase/tests/milestones.sql::Quinn (adult in another squad) sees Kai`, `supabase/tests/milestones.sql::Nico (Studio) sees nothing`, `supabase/tests/milestones.sql::Gale (a guest) sees nothing`, `src/lib/__tests__/route-access.test.tsx::Studio on its own never opens the milestones wall`, `src/__tests__/route-guards-roles.test.tsx`, `src/lib/__tests__/home-layout.test.ts`, `src/__tests__/home-by-role.test.tsx::guests and temporary helpers have no milestones card`
- Guide: [Club milestones](../user-guide.md#club-milestones)
- Manual: `milestones`

### MILE-6 Adults can leave the wall
A member 18 or over turns off **On the milestones wall** on Your details to leave it: nothing of theirs is suggested or shown, to anyone, themselves included, and admins see that they left. Turning it back on brings back what was approved. A member under 18 can't (their parent answers for them, MILE-3).
- Decided: Matt, 11 December 2026, milestones design (choice 8)
- Code: `db:set_my_milestones_off`, `db:my_milestones_off`, `src/app/my-details.tsx::MilestonesChoice`
- Tests: `supabase/tests/milestones.sql::a member under 18 can`, `supabase/tests/milestones.sql::Casey no longer sees Kai`, `supabase/tests/milestones.sql::nor does Kai`, `supabase/tests/milestones.sql::Casey sees Kai`, `src/__tests__/account-screens.test.tsx::lets an adult leave the wall, saving straight away`, `src/__tests__/account-screens.test.tsx::a member under 18 (a parent answers for them)`
- Guide: [Club milestones](../user-guide.md#club-milestones)
- Manual: `milestones`

### MILE-7 Nothing social, nothing outside the database's rules
The wall has nothing to like, share, comment on or reply to, no photos and no notifications. The milestones table is reached only through its functions (no direct reads or writes), and an AI assistant can't reach it.
- Decided: Matt, 11 December 2026, milestones design (choice 7, CS-17)
- Code: `db:milestone_wall`, `src/components/milestones.tsx::MilestoneRow`
- Tests: `supabase/tests/milestones.sql::members can`, `supabase/tests/milestones.sql::the table refuses an AI assistant`, `supabase/tests/table-grants.sql`, `src/__tests__/milestones-screens.test.tsx::has nothing to like, share or answer`
- Guide: [12. Child safety and safeguarding](../user-guide.md#12-child-safety-and-safeguarding)
- Manual: `milestones`

### MILE-8 Adults' club records and goals reached are suggested too
While Club records is on (FIT-10), HQ suggests each new open club record set in the last 60 days ("Club record: Bronco, 4:40"; a lift's body-weight record by its ratio, never a weight); and while Tests and records is on, each coach-set goal for this season that an adult first reached in the last 60 days, by a result a coach saw ("Reached their Bronco goal: 4:50"). Only adults, approved and still on the wall: never a member under 18, whatever a parent has said. Each is decided once for its test and day like any other (beating a record again on another day is a new one), and an admin approves it the same way (MILE-2). A member under 18 sees the wall without record milestones (FIT-12); goals reached show to everyone who sees the wall.
- Decided: Matt, 11 December 2026, "Go with all sixteen" on the milestones design (part 2b, records and goals on the wall); built after "Part 2b, go", 12 December 2026
- Code: `db:admin_milestone_suggestions`, `db:admin_save_milestone`, `db:fitness_result_text`, `db:milestone_wall`, `src/lib/milestones.ts::badgeLabel`
- Tests: `supabase/tests/club-records.sql::Sam`, `supabase/tests/club-records.sql::an admin approves Sam`, `supabase/tests/club-records.sql::decided once for its test and day`, `supabase/tests/club-records.sql::a record needs its test`, `supabase/tests/club-records.sql::a record has no number`, `supabase/tests/club-records.sql::his faster Bronco is suggested again`, `supabase/tests/club-records.sql::not while he`, `supabase/tests/club-records.sql::met today: suggested`, `supabase/tests/club-records.sql::Jordan`, `supabase/tests/club-records.sql::no record suggests Jordan either`, `supabase/tests/club-records.sql::records off: goals still suggested`, `src/lib/__tests__/milestones.test.ts::marks an adult’s club record and a goal reached`
- Guide: [Milestones](../user-guide.md#milestones)
- Manual: `approving-milestones`

