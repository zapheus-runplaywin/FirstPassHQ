# Screening checks

**Rule prefix:** WWC

## Intent

In Western Australia, people who work with children need a Working With Children Check, issued by the Screening Unit. The app makes sure nobody gets a role that puts them near children without one, that admins can see who still needs one, and that a lapsed check pauses the role at once. It follows WA law exactly, including its exemptions (the legal research is `docs/security/child-safety-legal-research-2026-10-12.md`).

The wording matters: a check is "registered with the Screening Unit" by the club, and the app says "Registered card with" the club, never "Linked with the Screening Unit" (#116).

## Rules

### WWC-1 Who needs a check
Coaches, managers, physios and temporary helpers always need a check. Committee members, admins and statisticians need one unless an admin exempts them with a reason (a blank reason is no exemption). Athletes, parents and guardians, guests and the Studio operator don't need one for those roles. A member who holds a role that needs one and another that doesn't still needs one.
- Decided: Matt, 7 to 12 October 2026 (#38, #80, #99); statisticians 23 October 2026 (#170); Studio #209
- Code: `db:needs_wwcc`, `src/lib/safety.ts`
- Tests: `supabase/tests/statistician-checks.sql::a statistician needs a check`, `supabase/tests/statistician-checks.sql::a blank reason is no exemption`, `supabase/tests/statistician-checks.sql::a coach who is also a statistician always does`, `supabase/tests/admins-wwcc.sql::an admin needs a check`, `supabase/tests/admins-wwcc.sql::an admin who coaches needs one whatever the reason`, `supabase/tests/volunteers.sql::a volunteer needs a check`, `src/lib/__tests__/safety.test.ts`, `src/lib/__tests__/safety.property.test.ts`
- Guide: [Which rule applies](../user-guide.md#which-rule-applies)
- Manual: `wwcc`

### WWC-2 A role that needs a check is paused without one
Without a current check, a valid lodged application or an exemption, a role that needs a check is paused: the member keeps their approval and their athlete or parent rights, but the paused role gives them nothing, messages sent to them in that role included (MSG-13). It comes back the moment a check is recorded. Admins are the exception (ACC-14).
- Decided: Matt, 12 October 2026, child-safety audit (#92); messages included, Matt, 13 December 2026 (security audit run 2, item 10: "10 change to no messages")
- Code: `db:is_cleared`, `db:has_current_wwcc`, `db:can_work_with_children`
- Tests: `supabase/tests/approve-without-wwcc.sql::the coach role is paused`, `supabase/tests/approve-without-wwcc.sql::the new coach is not cleared to work with children`, `supabase/tests/stand-downs.sql::lapsed coach still approved`, `supabase/tests/wwcc-self-submit.sql::the lapsed coach starts paused`, `supabase/tests/chat-and-message-lockouts.sql::Drew, lapsed, doesn''t read the coaches message`
- Guide: [For coaches, managers, physios and volunteers](../user-guide.md#for-coaches-managers-physios-and-volunteers)
- Manual: `wwcc`

### WWC-3 Admins can approve someone without a check
An admin can approve a coach, manager or physio who has no check yet. They are approved with the role paused and appear as missing a check, and no check is made up for them. A new admin, and a temporary helper, still can't be approved without one.
- Decided: Matt, 29 November 2026 (#339)
- Code: `db:admin_save_member`
- Tests: `supabase/tests/approve-without-wwcc.sql::a coach with no check is approved`, `supabase/tests/approve-without-wwcc.sql::no check was made up for them`, `supabase/tests/admins-wwcc.sql::making someone a new admin without a check is refused`, `supabase/tests/volunteers.sql::approve when the card ends before their last day`
- Guide: [Approving members](../user-guide.md#approving-members)
- Manual: `approving-members`

### WWC-4 Committee checks start from a date
A club's committee members need a check from a "Committee checks required from" date, which starts 90 days after the club goes live. Before it, a committee member with no check keeps the role; an expired check still pauses it. An admin can bring the date forward but never push it back or clear it, and who changed it is kept. Statisticians have the same kind of date.
- Decided: Matt, 13 October 2026, child-safety finding 16 (#113); statisticians #170
- Code: `db:committee_checks_from`, `db:admin_set_committee_checks_from`, `db:statistician_checks_from`, `db:admin_set_statistician_checks_from`
- Tests: `supabase/tests/committee-checks-from.sql::date defaults to 90 days ahead`, `supabase/tests/committee-checks-from.sql::committee with no check keeps the role before the date`, `supabase/tests/committee-checks-from.sql::admin cannot push the date back`, `supabase/tests/committee-checks-from.sql::who changed it is kept`, `supabase/tests/statistician-checks.sql::members can read the statistician date`
- Guide: [Which rule applies](../user-guide.md#which-rule-applies)
- Manual: `committee-admin-checks`

### WWC-5 Admins validate cards
An admin, or the WWC Registration Officer (WWC-12), validates a member's card, online or by sighting it, with the name on the card and how it was checked, and records whether it is registered with the club. Nobody validates their own card. Expired cards, and expiry dates more than three years away, are refused. A validation over a year old needs doing again.
- Decided: Matt, 12 October 2026 (#98); in steps 1 December 2026 (#346); the WWC Registration Officer too, 7 December 2026 ("Report plus card work")
- Superseded: only an admin validated cards (before 7 December 2026)
- Code: `db:admin_validate_wwcc`, `src/lib/wwcc-check.ts`
- Tests: `supabase/tests/wwcc-records.sql::an admin cannot validate their own card`, `supabase/tests/wwcc-records.sql::an expired card cannot be validated`, `supabase/tests/wwcc-records.sql::an expiry more than three years away is refused`, `supabase/tests/wwcc-records.sql::a validation over a year old needs doing again`, `src/lib/__tests__/wwcc-check.test.ts`, `src/__tests__/wwcc-check-screen.test.tsx::records a registered card as done`
- Guide: [Checking a card](../user-guide.md#checking-a-card)
- Manual: `wwcc`

### WWC-6 A lodged application counts for a while
A member who has applied for a check counts as cleared while the application is valid: an admin records it with the receipt, confirms it every 30 days, and it lapses after 90 days. The member accepts a declaration that names the number, the day and every condition from the Screening Unit.
- Decided: Matt, 23 October 2026 (#169)
- Code: `db:admin_record_wwcc_application`, `db:wwcc_application_valid`, `db:wwcc_application_check_days`, `db:wwcc_application_lapse_days`, `src/lib/wwcc-applications.ts`
- Tests: `supabase/tests/wwcc-applications.sql::an application lapses after 90 days`, `supabase/tests/wwcc-applications.sql::admins confirm it every 30 days`, `supabase/tests/wwcc-applications.sql::and every condition from the Screening Unit`, `supabase/tests/wwcc-applications.sql::the receipt is needed`, `src/lib/__tests__/wwcc-applications.test.ts`
- Guide: [Checks applied for](../user-guide.md#checks-applied-for)
- Manual: `check-applications`

### WWC-7 Members send in their own check
A member whose role needs a check sends in their own card; an admin or the WWC Registration Officer (WWC-12) accepts it or sends it back with a reason. Children, and parents with no club role, can't send one in; a guest may, and is told it's optional. An admin sends in their own card and another admin checks it.
- Decided: Matt, 19 November 2026 (#247); guests 21 November (#271); admins' own card 1 December (#345); the WWC Registration Officer too, 7 December 2026 ("Report plus card work")
- Superseded: only an admin accepted or sent back a card (before 7 December 2026)
- Code: `db:submit_my_wwcc`, `db:admin_accept_wwcc_submission`, `db:admin_return_wwcc_submission`, `src/lib/wwcc-submissions.ts`
- Tests: `supabase/tests/wwcc-self-submit.sql::a child athlete cannot send a card in`, `supabase/tests/wwcc-self-submit.sql::a parent without a club role cannot send a card in`, `supabase/tests/admin-own-record.sql::Blair (admin only) sends in their own card`, `src/__tests__/wwcc-send-screen.test.tsx`, `src/lib/__tests__/wwcc-submissions.test.ts`
- Guide: [Sending in your own check](../user-guide.md#sending-in-your-own-check)
- Manual: `sending-own-check`

### WWC-8 The exemptions WA law allows
A parent volunteering in their own child's activity, and a volunteer under 18, can work without a check, as WA law allows, once an admin records the exemption with the child and the member accepts its declaration. Until they accept, the role stays paused. An admin can't exempt themselves.
- Decided: Matt, 12 October 2026 (#93); in steps #349
- Code: `db:admin_set_volunteer_exemption`, `db:volunteer_exemption_state`, `db:exemption_declaration`, `src/lib/screening-choice.ts`
- Tests: `supabase/tests/volunteer-exemptions.sql::admin cannot exempt themselves`, `supabase/tests/volunteer-exemptions.sql::volunteer must be a guardian of the child`, `supabase/tests/volunteer-exemptions.sql::exemption waiting for the declaration: role still paused`, `supabase/tests/volunteer-exemptions.sql::accepted exemption gives the manager role`, `src/lib/__tests__/screening-choice.test.ts`, `src/__tests__/screening-screen.test.tsx`
- Guide: [Volunteer exemptions](../user-guide.md#volunteer-exemptions)
- Manual: `exemptions`

### WWC-9 Temporary helpers
A temporary helper is not a member: they help for a set time and their access ends on their last day. They need a card that lasts past their last day, or an exemption: a visitor exemption for up to two weeks, or a national event exemption for up to 30 days, and a second visitor exemption within 12 months is refused. They accept the club's policies, word for word. Temporary help lasts at most 12 months.
- Decided: Matt, 12 October 2026 (#102); named Temporary helper (#104)
- Code: `db:volunteer_covered`, `db:exemption_last_day`, `db:volunteer_details_problem`, `db:accept_volunteer_declaration`
- Tests: `supabase/tests/volunteers.sql::a visitor exemption lasts two weeks`, `supabase/tests/volunteers.sql::a national event exemption lasts 30 days`, `supabase/tests/volunteers.sql::a second visitor exemption within 12 months is refused`, `supabase/tests/volunteers.sql::one acknowledgement is kept, word for word`, `supabase/tests/volunteers.sql::more than 12 months isn`
- Guide: [Temporary helpers](../user-guide.md#temporary-helpers)
- Manual: `temporary-helpers`

### WWC-10 Screening Unit notices stand people down
Only an admin records a notice from the Screening Unit, never about themselves. A negative (or interim negative) notice stands the member down from every role that works with children at once (ACC-12); it doesn't touch a guardian's or a child athlete's rights.
- Decided: Matt, 12 October 2026 (#98); in steps 1 December 2026 (#346)
- Code: `db:admin_record_screening_notice`, `src/components/screening-notices.tsx`
- Tests: `supabase/tests/screening-notice-roles.sql::a coach cannot record a notice`, `supabase/tests/screening-notice-roles.sql::an admin cannot record a notice about themselves`, `supabase/tests/screening-notice-roles.sql::a coach is stood down`, `supabase/tests/screening-notice-roles.sql::a guardian is not stood down`, `src/__tests__/screening-notice-screen.test.tsx`
- Guide: [Checking a card](../user-guide.md#checking-a-card)
- Manual: `stand-downs`

### WWC-11 One to-do for checks, counting each person once
Admins have one combined to-do for checks: people missing one, cards to validate, cards to register with the club, and a WWC officer to choose. Safeguarding post holders are counted whatever their role (SG-1). Each person is counted once. Admins also see their own card on it (#345); coaches see no counts.
- Decided: Matt, 16 October 2026 (#132); own card 1 December 2026 (#345); post holders, Matt, 22 December 2026 (admin reports review, "Go on all")
- Code: `db:admin_safety_todos`, `db:member_todos`
- Tests: `supabase/tests/wwcc-todo-people.sql::expiring and unvalidated counts the person once`, `supabase/tests/wwcc-todo-people.sql::a coach sees no counts`, `supabase/tests/admin-own-record.sql::Alex counts Blair`, `supabase/tests/wwcc-records.sql::to-dos: four cards to validate, four to link, an officer to choose`, `supabase/tests/report-gaps.sql::their card running out in 60 days is counted`
- Guide: [Checking a card](../user-guide.md#checking-a-card)
- Manual: `safeguarding-reports`

### WWC-12 The WWC Registration Officer keeps the check records
Any adult member with a current check can be the WWC Registration Officer (SG-1). While they can act in the post they read the Working With Children Checks report and keep cards up to date from it: they record a card's number and expiry, validate it, register it with the club, and accept or send back a card a member sent in. They never touch their own card. They see only the members whose roles, or safeguarding posts (SG-1), need a check (no contact details) and the coaches', managers' and physios' places in squads and teams; they read exemptions, applications (never the receipts), notices, stand-downs and policy acknowledgements without changing them. Recording a Screening Unit notice, a stand-down, an exemption or an application stays with admins (WWC-10). They don't open member pages, change any other detail or read any other report. A non-admin officer opens the report from a card on Today, and a person's row opens their card steps. If their check lapses they keep no records, and admins act in the post.
- Decided: Matt, 7 December 2026 (decision card "Report plus card work"); post holders, Matt, 22 December 2026 (admin reports review, "Go on all")
- Code: `db:can_keep_wwcc_records`, `db:can_read_checks_report`, `db:checks_report_members`, `db:set_wwcc_card`, `db:admin_validate_wwcc`, `db:admin_accept_wwcc_submission`, `src/lib/report-access.ts`, `src/lib/route-access.ts`, `src/app/admin/reports/wwcc.tsx`, `src/app/admin/wwcc-check.tsx`
- Tests: `supabase/tests/wwc-officer-records.sql::an admin names a coach the WWC Registration Officer`, `supabase/tests/wwc-officer-records.sql::the officer reads the checks report`, `supabase/tests/wwc-officer-records.sql::nor the other reports`, `supabase/tests/wwc-officer-records.sql::the officer records a renewed card`, `supabase/tests/wwc-officer-records.sql::the officer checks it and registers them`, `supabase/tests/wwc-officer-records.sql::record their own card`, `supabase/tests/wwc-officer-records.sql::record a Screening Unit notice`, `supabase/tests/wwc-officer-records.sql::the officer can''t record a card`, `supabase/tests/wwc-officer-records.sql::a lapsed officer keeps no records`, `src/__tests__/route-guards.test.tsx::a WWC Registration Officer who isn’t an admin`, `src/__tests__/report-screens.test.tsx::opens a person’s card steps, not their member page, for a WWC Registration Officer who isn’t an admin`, `src/__tests__/home-by-role.test.tsx::the WWC Registration Officer`, `src/lib/__tests__/route-access.test.tsx`, `supabase/tests/report-gaps.sql::and still nobody who needs no check`
- Guide: [Safeguarding contacts](../user-guide.md#safeguarding-contacts)
- Manual: `wwcc`
