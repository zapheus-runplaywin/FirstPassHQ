# Roles and access

**Rule prefix:** ACC

## Intent

Everyone in a club holds one or more roles, and the roles decide what they see and do. The rules are simple on purpose: each role sees what it needs for its job and nothing more, and the database enforces the same rules as the screens (Matt, 21 November 2026: "match all database access to the app's role rules"). Role-based access is the priority of the test suite: every access rule is tested for every kind of member, both ways (`docs/testing-strategy.md`).

The kinds of member: athletes, parents and guardians, coaches, managers, committee, physios, guests, statisticians, temporary helpers, admins, and the Studio operator. The table in section 11 of the user guide ("Who can see what") is the summary for members; this spec is the rule.

Child-specific rules are in [child-safety.md](child-safety.md) and screening checks in [screening-checks.md](screening-checks.md).

## Rules

### ACC-1 The roles
The roles are athlete, parent or guardian, coach, manager, committee, physio, guest, statistician, temporary helper (stored as `volunteer`), admin and Studio. Partner was removed on 8 October 2026 and can't be given. The first role in a member's list is their main role; one "Roles they hold" list holds the rest.
- Decided: Matt, 7 to 8 October 2026 (#46 removed Partner, limited guests, added physio); statistician #120; Studio #209; temporary helper #102, #104; one list #340
- Code: `db:has_role`, `db:roles_of`, `db:reject_partner_role`, `src/lib/roles.ts`
- Tests: `src/lib/__tests__/roles.test.ts::puts the main role first`, `src/lib/__tests__/roles.test.ts::checks the main role and extra roles`, `src/lib/__tests__/roles.property.test.ts`, `supabase/tests/role-guide-audits.sql`
- Guide: [1. Roles at a glance](../user-guide.md#1-roles-at-a-glance)
- Manual: `roles`

### ACC-2 Which roles go together
The app and the database refuse the same combinations: a guest holds no other role; a temporary helper holds no other role; an admin can't be an athlete unless the club turns on "Admins can also be athletes" (off by default), and never an athlete under 18; an athlete can't also be a manager or a physio; an athlete under 18 may also coach and hold nothing else; a guardian can't be under 18. A committee member can hold another role (#340).
- Decided: Matt, 9 October 2026 (#74); committee with another role 29 November 2026 (#340); admin athletes 1 December 2026 (#345)
- Code: `db:role_combination_problem`, `src/lib/roles.ts::roleCombinationProblem`
- Tests: `src/lib/__tests__/roles.test.ts::stops guests having another role`, `src/lib/__tests__/roles.test.ts::stops temporary helpers having another role`, `src/lib/__tests__/roles.test.ts::stops admins being athletes unless the club allows it`, `src/lib/__tests__/roles.test.ts::lets an athlete under 18 also coach, and nothing else`, `src/lib/__tests__/roles.test.ts::stops athletes being managers`, `src/lib/__tests__/roles.test.ts::stops athletes being physios`, `supabase/tests/role-edge-cases.sql::an under-18 athlete with a committee role is still refused`, `supabase/tests/admin-own-record.sql::off by default`
- Guide: [Changing or removing members](../user-guide.md#changing-or-removing-members)
- Manual: `roles`

### ACC-3 Admins can't change their own roles or status
An admin can't add or take away their own roles, approve or unapprove themselves, verify themselves, or change their own check details. Another admin does it. This keeps one person from granting themselves access.
- Decided: Matt, 1 December 2026 (#345); verification and card details #101
- Code: `db:admin_save_member`, `db:admin_set_admins_can_be_athletes`
- Tests: `supabase/tests/admin-own-record.sql::nor unapprove themselves`, `supabase/tests/admin-own-record.sql::a former admin can`, `supabase/tests/security-follow-ups.sql::an admin cannot change their own card details`, `supabase/tests/security-follow-ups.sql::an admin cannot verify themselves`, `src/__tests__/admin-member-actions.test.tsx::shows an admin their own roles without letting them add or remove one`
- Guide: [Who can become an admin](../user-guide.md#who-can-become-an-admin)
- Manual: `changing-members`

### ACC-4 Admins run the club, not other people's private records
Admins sit above squads and teams and run the club's setup, members and safeguarding. They do not read: members' messages (blanket read removed, #268; a concern goes through SG-9), selection assessments (counts only, SEL-3), team goals (#318), or ballots. "Admin" in the database means the admin role only (`is_admin`); committee-level reads use `is_committee` (committee or admin).
- Decided: Matt, 21 November 2026 (#268 messages); 26 November 2026 (#318 team goals); 23 November 2026 (#281 assessments)
- Code: `db:is_admin`, `db:is_committee`
- Tests: `supabase/tests/message-archive-and-access.sql`, `supabase/tests/team-goals-stay-with-the-team.sql`, `supabase/tests/selection-assessments.sql`
- Guide: [11. Who can see what](../user-guide.md#11-who-can-see-what)
- Manual: `role-based-access`

### ACC-5 The database matches the app's roles everywhere
Every table and function a member reaches checks the same role rule as the screen that uses it. Reads were audited table by table on 21 November 2026 and the four gaps found (awards, training courses, two compliance checks) closed. Every SECURITY DEFINER function sets its search path; anon runs none outside a short allow-list (triggers, the AI assistant check, and since 29 December 2026 the one function a club tablet in selector mode asks with its token, SEL-37); no policy applies to anon. Nobody, signed in or not, can look up a member's name or email straight from their internal id; only the database's own functions can (since 1 January 2027).
- Decided: Matt, 21 November 2026, "Match database access to app roles" (#269); the name lookup closed, Matt, 1 January 2027
- Code: `supabase/migrations/20261121200000_match_database_access_to_roles.sql`, `supabase/migrations/20270101100000_close_name_lookup.sql`, `db:member_display_name`
- Tests: `supabase/tests/role-table-access.sql`, `supabase/tests/access-guards.sql::every SECURITY DEFINER function sets search_path`, `supabase/tests/access-guards.sql::anon runs no SECURITY DEFINER function outside the allow-list`, `supabase/tests/access-guards.sql::no policy in public or storage applies to anon or every role`, `supabase/tests/access-guards.sql::cannot look up a name by member id`, `supabase/tests/access-rule-speed.sql`
- Guide: [11. Who can see what](../user-guide.md#11-who-can-see-what)
- Manual: `role-based-access`

### ACC-6 Screens are guarded by role and by feature
Every member screen is in the route table with the roles that may open it, and a member who opens a screen they can't use (by link or by typing the address) is sent home. A screen belonging to a switched-off feature sends everyone home. A new screen can't be added without a place in the table.
- Decided: Matt, 18 October 2026 (#149, #150)
- Code: `src/lib/route-access.ts`
- Tests: `src/__tests__/route-guards-roles.test.tsx::covers every member screen on disk, so a new screen must be placed in it`, `src/lib/__tests__/route-access.test.tsx`, `src/__tests__/route-guards.test.tsx`, `src/__tests__/route-guards.test.tsx::every guard says where it sends people, except the signed-in one`, `src/__tests__/route-guards-roles.test.tsx`, `src/__tests__/route-guards-features.test.tsx`, `e2e/specs/route-guards.spec.ts`
- Manual: `role-based-access`

### ACC-7 Coaches see their own squads' and teams' athletes
A coach sees and acts for the athletes in the squads and teams they coach: roster, check-ins (with consent), injuries (with consent), attendance, goals, messages. A squad's coaches also see its teams. Coaches can be in any number of teams.
- Decided: Matt, October 2026 (#2, #11, #87); squad staff and team games #215; one team per athlete #253
- Code: `db:coaches_athlete`, `db:coaches_group`, `db:leads_group`
- Tests: `supabase/tests/coach-guide-audit.sql`, `supabase/tests/stand-downs.sql::current coach coaches the minor`, `supabase/tests/squad-staff-games.sql`
- Guide: [6. Coaches](../user-guide.md#6-coaches)
- Manual: `coaching`

### ACC-8 Managers run the team but don't see injuries
A manager takes attendance, messages and organises their squad or team, and needs a check, but never sees injuries or medical details and can't send back a clearance. They see only an Injured or Cleared marker beside an athlete's name in their squad or team (INJ-18).
- Decided: Matt, October 2026 (#28, #143 manager guide audit); the marker, 5 December 2026 ("Team staff only")
- Superseded: "never sees ... an injury status beside a name" (the Team tab showed managers names and positions only), until 5 December 2026
- Code: `db:can_view_athlete_injuries`
- Tests: `supabase/tests/messages-and-injuries.sql::manager reads no injuries`, `supabase/tests/messages-and-injuries.sql::manager cannot send back a clearance`, `supabase/tests/injury-documents.sql::manager cannot open injury documents`, `supabase/tests/manager-guide-audit.sql`
- Guide: [7. Managers](../user-guide.md#7-managers)
- Manual: `injury-access`

### ACC-9 Physios look after the athletes they're placed with
A physio sees injuries only for athletes they look after: the Head Physio looks after everyone; a squad's physio its squad and its teams; a team's physio that team. An unplaced physio sees nobody. Physios endorse or send back clearances, see check-in averages only (not individuals), get role messages, and get club messages only if the club turns that on.
- Decided: Matt, 8 to 12 October 2026 (#46, #48, #87); Head Physio only #101
- Code: `db:physio_looks_after`, `db:is_head_physio`, `db:physios_get_club_messages`
- Tests: `supabase/tests/security-follow-ups.sql::a placed physio looks after their squad athlete`, `supabase/tests/security-follow-ups.sql::an unplaced physio sees nobody`, `supabase/tests/security-follow-ups.sql::the Head Physio sees everyone`, `supabase/tests/admin-guide-audit.sql::and an athlete left in the squad only`
- Guide: [Physios](../user-guide.md#physios)
- Manual: `team-physios`

### ACC-10 Guests only look
A guest is an adult (18 or over when approved) who views squads and teams and the club calendars meant for them. A guest has no Messages, can't vote or answer for anyone, holds no other role, and is never asked for a check. A guest who chooses to send in a current check may hold a safeguarding post (SG-2) or sit on a selection panel as an independent selector (SEL-9).
- Decided: Matt, 8 October 2026 (#46); 19 October (#152 adult guests); 21 November 2026 (#271 optional check)
- Code: `db:is_view_only_member`, `db:is_view_only_role`
- Tests: `src/__tests__/home-by-role.test.tsx::a guest never has the Messages tab`, `src/__tests__/admin-member-actions.test.tsx::refuses a guest saved with another role`, `src/__tests__/join-request-screen.test.tsx::never offers Approve for a guest under 18`, `src/__tests__/home-states.test.tsx::never asks a guest for a check`, `e2e/specs/tabs.spec.ts::a guest has Today and Calendar, and no Messages or hub`, `supabase/tests/guests-in-safeguarding-posts.sql`
- Guide: [Guests](../user-guide.md#guests)
- Manual: `roles`

### ACC-11 The committee sees governance, and with a check, the reports
Committee members read club-wide messages and the registers. They need a check (unless exempt). With a current check they read the governance reports (`can_read_reports`). Which committee members see injuries is the club's choice: the whole committee or chosen members (INJ-8).
- Decided: Matt, October 2026 (#80, #113, #177 reports, #178 injuries)
- Code: `db:can_read_reports`, `db:can_read_registers`, `db:committee_member_sees_injuries`
- Tests: `supabase/tests/committee-reports.sql`, `supabase/tests/committee-guide-audit.sql`, `supabase/tests/injury-committee.sql`
- Guide: [8. Committee](../user-guide.md#8-committee)
- Manual: `committee-reports`

### ACC-12 A stand-down removes all coaching access at once
An admin can stand a member down from working with children, with a reason. A stood-down coach, manager, physio, statistician or Studio operator loses everything their role gave them, straight away: rosters, injuries, check-ins, attendance, goals, role messages and recording games. They keep what they have as an athlete or a parent. Admins can't stand themselves down, and an athlete-only member can't be stood down.
- Decided: Matt, 12 October 2026, child-safety audit (#92); close stood-down coach access (#149, #150); statisticians at once (#212)
- Code: `db:admin_stand_down`, `db:admin_lift_stand_down`, `db:is_stood_down`, `db:check_not_stood_down`, `db:can_work_with_children`
- Tests: `supabase/tests/stand-downs.sql::admin standing themselves down refused`, `supabase/tests/stand-downs.sql::standing down an athlete-only member refused`, `supabase/tests/stand-down-messages.sql::stood-down Morgan no longer reads the coaches message`, `supabase/tests/stand-down-messages.sql::stood-down Morgan still reads the parents message`, `supabase/tests/game-recording-stand-down.sql`, `e2e/specs/admin-stand-down.spec.ts`
- Guide: [12. Child safety and safeguarding](../user-guide.md#12-child-safety-and-safeguarding)
- Manual: `stand-downs`

### ACC-13 Remove access is a full lock-out, with a reason
"Remove access" takes every role and approval away from a member. Until access is given back they read no message, chat post or file, sent or received, see no answers or read receipts for their messages, and can't close a question; nothing is deleted, and given access back they read them again. Remove access and Don't approve both need a reason, which the member sees.
- Decided: Matt, 19 October 2026 (#154); messages shut too, security audit run 2 gaps closed, Matt 13 December 2026 (picked "High + chat/message mediums")
- Code: `db:admin_save_member`, `db:note_rejected_at`, `db:has_open_account`, `db:is_message_recipient`, `db:is_message_sender`
- Tests: `e2e/specs/admin-approve.spec.ts::an admin turns a request down from its summary, with a reason the member sees`, `src/__tests__/admin-member-actions.test.tsx`, `supabase/tests/chat-and-message-lockouts.sql::removed Emery reads no message`, `supabase/tests/chat-and-message-lockouts.sql::removed Emery sees no file`, `supabase/tests/chat-and-message-lockouts.sql::removed Casey sees no answers`, `supabase/tests/chat-and-message-lockouts.sql::removed Casey can''t close the question`, `supabase/tests/chat-and-message-lockouts.sql::Emery, back, reads the squad message again`
- Guide: [Changing or removing members](../user-guide.md#changing-or-removing-members)
- Manual: `changing-members`

### ACC-14 An admin is never locked out of running the club
An admin's role is never paused when their check lapses, so the club is never left without someone who can run it. But an admin with no current check stops seeing injuries and check-ins of members under 18, 30 days after it lapses (WWC-6).
- Decided: Matt, October 2026 ("Expired admin WWCC does not pause admin role"); 23 October 2026 (#170)
- Code: `db:admin_sees_children_injuries`, `db:my_admin_sees_children_injuries`
- Tests: `supabase/tests/admins-wwcc.sql`, `src/__tests__/admin-safeguarding-screens.test.tsx::tells admins when one without a check stops seeing under 18s’ injuries`
- Guide: [Who can become an admin](../user-guide.md#who-can-become-an-admin)
- Manual: `committee-admin-checks`

### ACC-15 A club needs a second admin
The app tells a club with one admin why it needs a second: an admin can't approve, verify or change themselves, and an empty safeguarding post falls to the admins.
- Decided: Matt, 24 November 2026 (#293)
- Code: `db:club_has_admin`
- Tests: `supabase/tests/acting-safeguarding-posts.sql`
- Guide: [Who can become an admin](../user-guide.md#who-can-become-an-admin)

### ACC-16 The Studio operator reads only its streamed games
The Studio role is read-only: it reads live and finished PlayHQ games it streams and their primary events, and nothing else (no injuries, rosters, scratch games or shadow streams). It needs no check on its own, goes with other roles, and is paused by a stand-down.
- Decided: Matt, 13 November 2026 (#209)
- Code: `db:can_studio_read_game`, `db:studio_games`, `db:studio_game_ids`
- Tests: `supabase/tests/studio-access.sql::Studio reads the live and the finished PlayHQ game, nothing else`, `supabase/tests/studio-access.sql::Studio never reads a shadow stream`, `supabase/tests/studio-access.sql::a stand-down pauses Studio`, `supabase/tests/studio-access.sql::Studio needs no Working With Children Check`
- Guide: [Studio](../user-guide.md#studio)
- Manual: `studio-streams`

### ACC-17 A member waiting for approval sees one screen
Until an admin approves them, a member sees one waiting screen and no tab bar, and reaches nothing else.
- Decided: Matt, 7 October 2026 (#2); one screen #302
- Code: `db:is_approved`, `src/lib/route-access.ts`
- Tests: `e2e/specs/tabs.spec.ts::a member waiting for approval keeps one screen, with no tab bar`, `src/__tests__/home-states.test.tsx`
- Guide: [Wait for approval](../user-guide.md#wait-for-approval)
- Manual: `wait-for-approval`

### ACC-18 Members in a large club and two saves at once
The access rules run once per query, not once per row, and stay correct for a 200-member club and for two saves at the same moment. These are run by hand (or the "Scale tests" workflow) before merging a change to the access rules or to a save function they cover.
- Decided: Matt, 19 to 20 October 2026 (#158, #162)
- Code: `.github/workflows/scale-tests.yml`
- Tests: `supabase/tests/large-club.sql`, `supabase/tests/concurrency.sql`, `supabase/tests/access-rule-speed.sql`

### ACC-19 Nobody changes their own athlete record with another role's powers
An admin who is also an athlete (or anyone else taking a register) doesn't act on their own record in a squad or team: they can't mark their own attendance, place themselves in a squad or team or change their selection there, make themselves a captain or club captain or take it away, bring themselves in for (or off) a tour or a game, record their own games played up, approve or add their own milestones or change their milestone details, or take themselves off an award shortlist. Another admin, or the team's coach, does it for them. Their own line on a register, team or captains screen shows where they stand with no buttons; a register still saves everyone else, leaving their own mark as it was. Reporting their own absence or injury, as any athlete does, is unchanged, and so is placing themselves as a coach, manager or physio. This joins the checks already in place: nobody clears their own injury, adjusts or approves their own community hours, assesses themselves, sets or reviews their own KPIs, or records their own fitness results.
- Decided: Matt, 19 December 2026 ("An admin shouldn't be able to update things for themselves within team they are an athlete in. For instance I'm in OpenA, so shouldn't be able to edit absences for myself")
- Code: `supabase/migrations/20261219200000_own_team_records.sql`, `db:own_team_record`, `db:save_attendance`, `db:admin_save_member`, `db:admin_set_team_members`, `db:admin_place_members`, `db:set_group_captains`, `db:admin_set_club_captains`, `db:bring_in_for_tour`, `db:take_off_tour`, `db:set_not_touring`, `db:set_tour_elevated`, `db:bring_in_for_game`, `db:admin_set_play_up_played`, `db:admin_save_milestone`, `db:admin_set_milestone_details`, `db:admin_set_award_nominee_removed`, `src/lib/attendance.ts::marksToSave`, `src/components/attendance-register.tsx`
- Tests: `supabase/tests/own-team-records.sql::Alex''s own mark is left out`, `supabase/tests/own-team-records.sql::Alex can''t pick themselves for the Sample Team`, `supabase/tests/own-team-records.sql::Alex saves the team with their own place unchanged (Kai moves up)`, `supabase/tests/own-team-records.sql::Alex can''t leave a squad from their own member page`, `supabase/tests/own-team-records.sql::Alex can''t make themselves captain`, `supabase/tests/own-team-records.sql::Alex can''t make themselves a club captain`, `supabase/tests/own-team-records.sql::Alex can''t bring themselves in for a game`, `supabase/tests/own-team-records.sql::Alex can''t add their own milestone`, `supabase/tests/own-team-records.sql::Blair records Alex''s game played up`, `src/lib/__tests__/attendance.test.ts::never sends the mark of the person taking it (ACC-19)`, `src/__tests__/attendance-new-screen.test.tsx::an admin who is also an athlete on the register is marked by someone else (ACC-19)`, `src/__tests__/attendance-screens.test.tsx::an admin changing a register they are on can’t change their own mark (ACC-19)`, `src/__tests__/admin-groups-screens.test.tsx::shows an admin their own place as an athlete without letting them change it (ACC-19)`, `src/__tests__/admin-groups-screens.test.tsx::leaves the admin out: another admin places them (ACC-19)`, `src/__tests__/team-screens.test.tsx::shows an admin who plays in the team their own pick without letting them change it (ACC-19)`, `src/__tests__/admin-club-setup-screens.test.tsx::leaves an admin’s own club captaincy as it is, for another admin to change (ACC-19)`
- Guide: [Who can become an admin](../user-guide.md#who-can-become-an-admin)
- Manual: `changing-members`
