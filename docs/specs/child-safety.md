# Child safety

**Rule prefix:** CS

## Intent

Child safety matters more than anything else in FirstPass HQ. It is what club admins, boards, committees, parents and the sport's governing body care about most, and it is the first thing they will check. The app is a club administration tool, not social media, and it must never become one for members under 18.

The principles:

- **A child is anyone under 18 by their date of birth.** Everyone gives a date of birth when they ask to join, and an admin records the checked one.
- **A parent or guardian stands behind every child.** A child can't use the app until a verified parent or guardian is linked to them, and that parent sees what the club does with their child: messages, records opened, changes around them.
- **Nobody under 13 signs in themselves.** A younger child is added by the club and run by their parent.
- **Consent belongs to verified parents and guardians.** A child can't consent for themselves, and an unverified parent can't consent for them. A consent once given is never quietly cancelled.
- **No social media features for children:** no replies, direct messages, feeds, profile pictures (an emoji from a set list only, where an admin allows it), browsable profiles, following, likes or sharing, and nothing visible outside their own squads and teams. Chat groups (whole squad and team groups included), blocking, reactions and files and photos exist only inside the tight limits below.
- **The database enforces these rules, not just the screens.** A rule that only the app checks is not a rule.

The legal background (Western Australian Working With Children law, the National Principles for Child Safe Organisations, privacy law) is in `docs/security/child-safety-legal-research-2026-10-12.md`. The audit the rules came from is `docs/security/child-safety-audit-2026-10-12.md`, and the social media assessment is `docs/security/privacy-and-social-media-assessment-2026-10-13.md`. Screening checks are in [screening-checks.md](screening-checks.md) and concerns in [safeguarding.md](safeguarding.md).

## Rules

### CS-1 A child is anyone under 18 by date of birth
Whether someone is a child is worked out from their date of birth, never from a tick box. Everyone gives a date of birth when they ask to join. A child must also give a parent or guardian's email. Dates outside 1900 to 2100, and dates in the future, are refused. A member can't change their declared date of birth themselves.
- Decided: Matt, 12 October 2026, child-safety audit (#97); date limits #160
- Code: `db:is_minor`, `db:athlete_is_minor`, `src/lib/age.ts`, `db:submit_join_request`
- Tests: `supabase/tests/date-of-birth.sql::a child must give a guardian email`, `supabase/tests/date-of-birth.sql::a date of birth in the future is refused`, `supabase/tests/date-of-birth.sql::a member cannot change their declared date of birth directly`, `src/lib/__tests__/age.test.ts`, `src/lib/__tests__/age.property.test.ts`
- Guide: [Who counts as a child](../user-guide.md#who-counts-as-a-child)
- Manual: `dates-of-birth`

### CS-2 Only admins record a checked date of birth
An admin records the checked date of birth before approving an athlete, and who recorded it and when is kept. An athlete is not approved, as a child or an adult, without one. The date starts from the one the member gave at Join (#272). A date that would break the roles an approved member holds now (a parent, guest or manager under 18, or someone under 13 with a role other than athlete) is refused before anything is saved, so a refused save never leaves the new date behind.
- Decided: Matt, 12 October 2026 (#97); starting value #272; refused before saving, Matt, 14 December 2026 ("Fix it", gap 5 of the date of birth correction review)
- Code: `db:admin_save_member`, `db:admin_date_of_birth_record`, `db:admin_set_member_details`
- Tests: `supabase/tests/date-of-birth-corrections.sql::a parent can''t be corrected to 16`, `supabase/tests/date-of-birth-corrections.sql::Val''s date is unchanged`, `supabase/tests/date-of-birth-corrections.sql::an athlete who coaches can''t be corrected to 12`, `src/__tests__/admin-member-actions.test.tsx::shows the database’s refusal of a date their roles can’t have, and stays`, `supabase/tests/date-of-birth.sql::only admins record a date of birth`, `supabase/tests/date-of-birth.sql::who recorded it and when is kept`, `supabase/tests/date-of-birth.sql::an athlete is not approved as an adult without a date of birth`, `supabase/tests/date-of-birth.sql::nor as a child without a date of birth`
- Guide: [Approving members](../user-guide.md#approving-members)
- Manual: `dates-of-birth`

### CS-3 Nobody under 13 signs in
Anyone under 13 is turned away when they ask to join and when an admin approves, whatever role they ask for, and nothing about them is kept. The club password is checked first, so a wrong password says so rather than revealing the age rule. A child under 13 joins the club as a child who won't use the app (CS-10). An approved athlete who signs in and whose checked date of birth makes them under 13 is locked (CS-4) until their 13th birthday, whoever is linked to them, and their screen says why; a child who never signs in is not.
- Decided: Matt, 18 November 2026: nobody under 13 signs in to HQ themselves in 2026, because Sign in with Apple is closed to under 13s and the stores are told 13 and over (#225, design tab D7 of the year-end work plan); approved members found to be under 13 locked until 13, Matt, 14 December 2026 ("Fix it", gap 1 of the date of birth correction review; "A child pretending to be older than 13 is a big red flag and must be acted upon with caution")
- Superseded: "no existing member is changed": an approved member whose date of birth was corrected to under 13 kept using the app once a parent was linked (18 November 2026, #225), replaced 14 December 2026
- Code: `db:is_under_13`, `db:submit_join_request`, `src/lib/join-steps.ts`, `db:is_locked_under_13`, `db:my_lock_reason`
- Tests: `supabase/tests/date-of-birth-corrections.sql::Uma is locked though Logan is linked`, `supabase/tests/date-of-birth-corrections.sql::Uma isn''t approved to the database`, `supabase/tests/date-of-birth-corrections.sql::on her 13th birthday Uma is unlocked`, `supabase/tests/date-of-birth-corrections.sql::a child of 9 who never signs in isn''t locked`, `src/__tests__/home-states.test.tsx::under 13, waits for their 13th birthday, still with a code for a parent not yet linked`, `supabase/tests/join-age.sql::is_under_13: the day before the 13th birthday`, `supabase/tests/join-age.sql::turned away: nothing saved (no name, PlayHQ email, role, date of birth or guardian email)`, `supabase/tests/join-age.sql::under 13 with a wrong club password: told about the password, not the age`, `supabase/tests/join-age.sql::an approved under-18 athlete sends a date under 13: turned away`, `src/__tests__/join-screen.test.tsx`
- Guide: [Nobody under 13 signs in](../user-guide.md#nobody-under-13-signs-in)
- Manual: `under-13`

### CS-4 A child is locked until a verified parent or guardian is linked
An approved athlete under 18 with no approved, verified parent or guardian is locked (and one under 13 who signs in, CS-3): they see a waiting screen with their link code, why they're locked, hold no role, read no notices, and can't use the app. Coaches still see them on the roster and the register, so they are still looked after at training. When the last verified parent or guardian is unlinked or leaves, the child is locked again, and every admin is told what happened and what to do.
- Decided: Matt, 1 November 2026 (#201)
- Code: `db:is_locked_child`, `db:lacks_verified_guardian`, `db:waits_for_guardian`, `src/lib/children.ts`, `src/components/guardian-link.tsx`
- Tests: `supabase/tests/parent-link-codes.sql::Sam is locked`, `supabase/tests/parent-link-codes.sql::locked Sam holds no role`, `supabase/tests/parent-link-codes.sql::the coach sees locked Sam on the squad roster`, `supabase/tests/parent-link-codes.sql::every admin is told Jordan is locked`, `supabase/tests/parent-link-codes.sql::members cannot check who is locked`, `supabase/tests/date-of-birth.sql::and is under 18 and locked`, `src/__tests__/home-states.test.tsx`
- Guide: [Locked until a parent or guardian is linked](../user-guide.md#locked-until-a-parent-or-guardian-is-linked)
- Manual: `locked-until-linked`

### CS-5 Parents link to their child with a code
A child waiting for a parent has a link code: 6 characters with no look-alike letters, lasting 7 days, used once. A parent asking to join enters it. Five wrong codes stop the right one working for an hour. Nobody can read a code, admins included. The parent's request still needs an admin to verify the parent (CS-6) and accept the link. Admins can still link a parent by hand.
- Decided: Matt, 1 November 2026 (#201)
- Code: `db:issue_link_code`, `db:new_link_code`, `db:enter_child_code`, `db:admin_accept_guardian_link`, `db:admin_decline_guardian_link`, `src/lib/guardian-links.ts`
- Tests: `supabase/tests/parent-link-codes.sql::the code is 6 characters with no look-alikes (0, O, 1, I, L)`, `supabase/tests/parent-link-codes.sql::it lasts 7 days`, `supabase/tests/parent-link-codes.sql::after five wrong codes the right one is refused for the hour`, `supabase/tests/parent-link-codes.sql::nobody reads a code, admins included`, `supabase/tests/parent-link-codes.sql::Robin is linked to Sam`, `src/lib/__tests__/guardian-links.test.ts`
- Guide: [Ask to join the club](../user-guide.md#ask-to-join-the-club)
- Manual: `verified-guardians`

### CS-6 A parent or guardian is verified before they count
A parent or guardian counts for consent, unlocking and copies only once an admin has verified them, against PlayHQ, by sighting ID, or by a code checked in person, with what was checked, who checked and when. An admin can't verify themselves, and an existing verification is never overwritten, except on an account whose date of birth was corrected to a child's (CS-19): it is checked again and the earlier check is kept in the note. Only adults can be guardians.
- Decided: Matt, 7 October 2026 (#19, #38); method and note #100; adults only #160; checked again after a correction, Matt, 14 December 2026 ("ensure there is a warning to make sure Admin verifies the account if it gets changed to being the parent account")
- Superseded: an existing verification is never overwritten, whatever happened since (12 October 2026, #100), replaced 14 December 2026 for accounts corrected to a child's date of birth
- Code: `db:admin_record_verification`, `db:admin_mark_verified`, `db:is_verified_guardian_of`, `src/lib/roles.ts::roleCombinationProblem`
- Tests: `supabase/tests/date-of-birth-corrections.sql::the earlier check is kept in the note`, `supabase/tests/date-of-birth-corrections.sql::a verified member with no correction still isn''t verified twice`, `supabase/tests/guardian-history.sql::the method must be PlayHQ or ID`, `supabase/tests/guardian-history.sql::an admin cannot verify themselves`, `supabase/tests/guardian-history.sql::an existing verification is not overwritten`, `src/lib/__tests__/roles.test.ts::stops guardians under 18`
- Guide: [Approving members](../user-guide.md#approving-members)
- Manual: `verified-guardians`

### CS-7 Guardian links are kept as history and families are told
Every link and unlink is kept with who made it, when and why. The child and their other guardians are told, in a notice from the club that names the admin but never the reason; a child under 13 is not sent it. Guardians and children can't read the history; admins can. An admin who is also a guardian can't add or remove another guardian of their own child.
- Decided: Matt, 12 October 2026, child-safety audit (#100)
- Code: `db:guardianship_changed`, `src/components/guardian-history.tsx`
- Tests: `supabase/tests/guardian-history.sql::the unlink is kept with who, when and why`, `supabase/tests/guardian-history.sql::Logan and Jordan are told, not Morgan`, `supabase/tests/guardian-history.sql::the reason stays out of the notice`, `supabase/tests/guardian-history.sql::a child under 13 is not sent it, the guardians are`, `supabase/tests/guardian-history.sql::Blair cannot unlink the other guardian`
- Guide: [Your children in the Family tab](../user-guide.md#your-children-in-the-family-tab)
- Manual: `verified-guardians`

### CS-8 Guardians follow their child into squads and teams
A parent or guardian is placed in each squad and team their child is in, as a guardian, and leaves when the child leaves. This is what gives them the squad's messages and calendar. A guardian who also coaches keeps their coaching place separately.
- Decided: Matt, 19 October 2026, parent and guardian guide audit (#157); kept through one team per athlete (#253)
- Code: `db:place_guardians_with_athlete`, `db:sync_guardian_team_placements`, `db:remove_guardians_left_behind`
- Tests: `supabase/tests/guardian-views.sql::to start, Logan follows Jordan: placed in Sample Squad and Sample Team as a guardian`, `supabase/tests/guardian-views.sql::the squad Logan follows Jordan into stays when the admin leaves it out`, `supabase/tests/admin-guide-audit.sql::an unlinked guardian leaves the team`, `supabase/tests/guardian-guide-audit.sql::the guardian is a member of the team their child is in`, `supabase/checks/guardian-views.sql`
- Guide: [Squads and teams](../user-guide.md#squads-and-teams)

### CS-9 A parent's rights end when the child turns 18
At 18 the child is an adult: their parents stop seeing their records, activity, survey answers and consents, and stop answering for them.
- Decided: Matt, 12 October 2026 (#90); survey answers #157
- Code: `db:is_guardian_of`, `db:child_activity`
- Tests: `supabase/tests/guardian-activity.sql::guardian reads nothing once the child is 18`, `supabase/tests/guardian-activity.sql::guardian of no adult athlete reads nothing for an adult`
- Guide: [For parents and guardians](../user-guide.md#for-parents-and-guardians)

### CS-10 A child who won't use the app is run by their parent
A club can hold an athlete with no sign-in of their own, such as a child under 13: a verified parent asks for them, or an admin adds them, with a name, date of birth and team. Only children are added this way, never adults, and an admin can't add their own child. The parent does everything for them in the Family tab. When the child later joins with an account of their own, a verified parent enters the new account's link code and says it is that child: if the new account's date of birth matches, its sign-in moves onto the child's record (squads, teams, records and parents unchanged), the new empty record is removed, the child signs in again, and admins, the parents and the child are told. From then the parent no longer acts for the child (MSG-14).
- Decided: Matt, 19 November 2026 ("Go", design https://claude.ai/artifact/RrFAtzJjWUZZvM9sSRTofL, #248); last parent leaving #251; moving onto the child's own account, 5 December 2026 ("Also a parent stops acting if the child creates an account"; "Parent links it on approval")
- Code: `db:request_no_app_child`, `db:admin_add_no_app_child`, `db:can_ask_for_child`, `db:my_no_app_children`, `db:move_child_onto_new_account`, `src/lib/no-app-child.ts`, `src/components/guardian-link.tsx`
- Tests: `supabase/tests/no-app-child-gets-account.sql::Kai, not Sam''s parent, is refused`, `supabase/tests/no-app-child-gets-account.sql::a different date of birth is refused`, `supabase/tests/no-app-child-gets-account.sql::the new, empty record is gone`, `supabase/tests/no-app-child-gets-account.sql::Sam is still approved, in Sample Team, and Logan''s child`, `supabase/tests/no-app-child-gets-account.sql::after: Logan reads only in the team group`, `src/__tests__/guardian-record-screens.test.tsx::moves a no-account child onto their new account when the parent says the code is theirs`, `supabase/tests/no-sign-in-athletes.sql::an adult is refused`, `supabase/tests/no-sign-in-athletes.sql::an admin cannot add their own child`, `supabase/tests/no-sign-in-athletes.sql::not before the parent is verified`, `supabase/tests/no-sign-in-athletes.sql::another parent cannot withdraw it`, `src/lib/__tests__/no-app-child.test.ts`
- Guide: [Children who don't use the app](../user-guide.md#children-who-dont-use-the-app)
- Manual: `children-without-app`, `no-app-child`, `adding-no-app-child`

### CS-11 Only verified parents and guardians consent
Health, data, publish and milestones (celebrate) consents for a child are given by a verified parent or guardian, never by the child, a coach or an unverified parent, and are recorded with the policy version. Without health consent a coach can't see the child's injury or endorse its clearance; without data consent the child is left out of check-in boards. Admins see the details whatever the consent. The parent reads a sentence or two for each consent on who sees what, beside its switch, with the full wording (exactly what is shared, and what happens without it) one tap under it. The short words name everyone the consent lets see the information, and never promise more privacy; a change to one is checked against the other. Nothing is recorded until the parent taps **Save**.
- Decided: Matt, 12 October 2026, child-safety audit (#96); what consent changes #138; the short sentence with the full wording under it, Matt, 22 December 2026, UX review item 7 ("Build all 16"); the health consent's full wording says who sees rehab exercises, 2 January 2027 (INJ-21)
- Code: `db:set_child_consent`, `db:has_child_consent`, `src/lib/consents.ts`, `src/app/consent/[id].tsx`
- Tests: `src/__tests__/guardian-record-screens.test.tsx::in a sentence, with the full wording one tap under it, unchanged`, `src/lib/__tests__/consents.test.ts::names everyone the full wording says will see it`, `supabase/tests/consents.sql::the child cannot consent for themselves`, `supabase/tests/consents.sql::a coach cannot consent`, `supabase/tests/consents.sql::an unverified guardian cannot consent`, `supabase/tests/consents.sql::coach cannot endorse without consent`, `supabase/tests/consents.sql::coach now sees the injury`, `src/lib/__tests__/consents.test.ts`
- Guide: [Giving consent](../user-guide.md#giving-consent)
- Manual: `consent`

### CS-12 Consents follow the club's feature switches and are never cancelled by the app
A parent is asked only for the consents the club's switched-on features need (no check-in consent while check-ins are off, no milestones question while Milestones is off). Turning a feature off never removes or withdraws a consent already given; only the parent withdraws it.
- Decided: Matt, 19 November 2026 (#243)
- Code: `db:my_child_consents`, `db:consent_todo_detail`, `db:member_todos`
- Tests: `supabase/tests/consent-feature-switches.sql::check-ins off for Jordan`, `supabase/tests/consent-feature-switches.sql::Logan has nothing left to give for Jordan`, `supabase/tests/consent-feature-switches.sql::no consent rows added or removed`, `supabase/tests/consent-feature-switches.sql::the unverified parent has no consent to give`
- Guide: [Giving consent](../user-guide.md#giving-consent)
- Manual: `consent`

### CS-13 Publish consent counts only while a verified guardian stands behind it
Studio and the live stream name a child only with publish consent from a parent or guardian who is still verified and approved. If the child loses their last verified guardian, they stop being named, but the consent row is kept, in force, not withdrawn. Adults are named without consent.
- Decided: Matt, 15 November 2026, cross-product review (#216: publish kind only)
- Code: `db:has_publish_consent`, `db:set_child_publish_consent`, `db:studio_lineup`
- Tests: `supabase/tests/publish-consent-guardian.sql::no verified guardian: Studio may not name Jordan`, `supabase/tests/publish-consent-guardian.sql::the publish consent row is still stored and in force`, `supabase/tests/publish-consent-guardian.sql::an adult is shown without consent`, `supabase/tests/publish-consent-guardian.sql::Logan verified again: Jordan shown again`
- Guide: [Giving consent](../user-guide.md#giving-consent)
- Manual: `consent`

### CS-14 Every look at a child's records is logged for their parents
When a coach, manager, physio or admin opens a child's injury, check-ins, goals, documents or member record, the view is logged with who and in what role (repeat opens within 30 minutes count once). The child's verified parents and admins read the log; the log can't be written or read directly. Adults' records, and the child's or their parents' own opens, aren't logged. An admin reading the injury report (INJ-14) is logged once for each under 18 in it, and the log says it was the report, not one injury.
- Decided: Matt, 13 October 2026, child-safety finding 10 (#105); the injury report, Matt, 22 December 2026 (admin reports review, "Go on all")
- Code: `db:write_record_access`, `db:log_record_view`, `db:record_access_history`, `db:injury_report`, `src/lib/record-access.ts`
- Tests: `supabase/tests/record-access.sql::coach logs the injury`, `supabase/tests/record-access.sql::repeat open within 30 minutes counts once`, `supabase/tests/record-access.sql::adult not logged`, `supabase/tests/record-access.sql::verified guardian sees the log`, `supabase/tests/record-access.sql::authenticated cannot select the log`, `supabase/tests/injury-report-access.sql::logged for the child once for each of the two admins`, `supabase/tests/injury-report-access.sql::nothing is logged for a child left out`, `src/lib/__tests__/record-access.test.ts`
- Guide: [Who has viewed your child's records](../user-guide.md#who-has-viewed-your-childs-records)
- Manual: `record-views`

### CS-15 Parents see what has changed around their child
A parent's What's changed list shows people added to or removed from their child's squads and teams, physios and coaches changing, guardian links, consents and shared documents, newest first, with what's new since they last looked picked out. Coaches and the child can't read it.
- Decided: Matt, 13 October 2026 (#110); new marker 26 November 2026 (#314)
- Code: `db:child_activity`, `db:child_activity_new`, `src/lib/child-activity.ts`
- Tests: `supabase/tests/guardian-activity.sql::child added to a team is listed`, `supabase/tests/guardian-activity.sql::coach cannot read a child activity`, `supabase/tests/guardian-activity.sql::nothing new after looking`, `src/lib/__tests__/child-activity.test.ts`
- Guide: [What's changed for your child](../user-guide.md#whats-changed-for-your-child)
- Manual: `whats-changed`

### CS-16 Parents get a copy of every message to their child
Every message to a child reaches their parents and guardians as a copy that names the child. A parent or guardian linked later gets a copy of every squad, team, role, club and chat group message the child already has, naming the child (never the child's own safeguarding notices); one who already has a message in their own right keeps that copy. Neither the child nor the parent can reply to it or message the coach from it.
- Decided: Matt, 12 October 2026, child-safety audit (#94 to #96); copies naming the child #141; a parent linked later gets the earlier messages, security audit run 2 gaps closed, Matt 13 December 2026 (picked "High + chat/message mediums")
- Code: `db:send_group_message`, `src/lib/messages.ts`, `db:chat_copies_for_new_guardian`
- Tests: `supabase/tests/guardian-guide-audit.sql::the guardian in the squad gets a copy naming the child`, `supabase/tests/guardian-guide-audit.sql::the guardian in the squad gets a squad message once, naming their child`, `e2e/specs/minor-message.spec.ts`, `e2e/specs/parent.spec.ts`, `supabase/tests/chat-and-message-lockouts.sql::Logan gets the team message, naming Jordan`, `supabase/tests/chat-and-message-lockouts.sql::Logan doesn''t get Jordan''s own safeguarding notice`, `supabase/tests/chat-and-message-lockouts.sql::Morgan, not linked yet, has no copy of the team message`, `supabase/tests/chat-and-message-lockouts.sql::a guardian linked to adult Kai gets no copy naming Kai`
- Guide: [Messages](../user-guide.md#messages)
- Manual: `safe-messaging`

### CS-17 No social media features for children
For members under 18 the app never has replies to messages (written answers of any kind), direct messages, feeds, profile pictures or browsable profiles, following or friends, likes or sharing, or posts visible outside their own squads and teams. The only exceptions are the ones below, each assessed and agreed by Matt: questions with set answers (MSG-4), chat groups (MSG-8 to MSG-10), blocking (MSG-11), reactions (MSG-12), whole squad and team groups (MSG-14), files and photos in chat groups (MSG-17, left out of groups with under 18s unless an admin chooses otherwise), a club captain under 18 messaging the whole club, parents copied (MSG-1), the milestones wall, where a child's milestones show on the whole club wall only with a parent's yes, by first name and last initial, with nothing to like, share or reply to, no photos and no notifications (MILE-3, MILE-4, MILE-7), and an emoji from a set list in place of their initials, never a photo, only while an admin has turned on Emoji pictures for under 18s (UI-13). Any other change that would break this needs Matt's explicit yes and the assessment redone first.
- Decided: Matt, 13 October 2026, child-safety finding 17 (#114, `docs/security/privacy-and-social-media-assessment-2026-10-13.md`); whole squad and team groups 5 December 2026 (assessment section 2, "Whole squad and team groups"); under-18 club captains messaging the whole club kept as an exception, 5 December 2026 (rules review, mismatch 2); files and photos in chat groups, 9 December 2026 (assessment section 2, "Files and photos in chat groups"; MSG-17); the milestones wall, 11 December 2026 (milestones design, MILE-3); a child's milestones on the whole wall with a parent's yes, 11 December 2026 ("Whole club, parent's yes kept", assessment section 2, "The milestones wall", redone); an emoji picture from a set list, under 18s only with an admin's switch, 17 December 2026 ("Everyone, admin switch for kids", assessment section 2, "Emoji pictures"; UI-13)
- Superseded: "the milestones wall, where a child's milestones show only with a parent's yes, by first name, to their own squads and teams" (11 December 2026, milestones design), replaced the same day by the whole wall
- Superseded: "no ... profile pictures" for under 18s with no exception (13 October 2026), replaced 17 December 2026 by the emoji picture exception (UI-13): a set emoji only, never a photo, off for under 18s until an admin turns it on
- Code: `AGENTS.md::No social media features for children`
- Tests: `e2e/specs/minor-message.spec.ts::an athlete under 18 reads a message, with no way to reply`, `e2e/specs/tablet-list-detail.spec.ts::on a tablet, an athlete under 18 reads a message beside the inbox, with no way to reply`, `src/__tests__/features-retained.test.ts`
- Guide: [For children and young people](../user-guide.md#for-children-and-young-people)
- Manual: `safe-messaging`

### CS-18 Section 12 of the user guide covers every protection
Any change to how the app protects children also updates section 12 of the user guide, "Child safety and safeguarding", which summarises every protection for admins, boards, committees, parents and the governing body.
- Decided: Matt, standing rule (`AGENTS.md`, "User guide")
- Code: `AGENTS.md::Child safety is critically important`
- Tests: `tools/guides/build-role-guide.py::12. Child safety and safeguarding`
- Guide: [12. Child safety and safeguarding](../user-guide.md#12-child-safety-and-safeguarding)
- Manual: `child-safety`

### CS-19 A child who gave an older age is a red flag
When an admin records a checked date of birth that makes a member under 18, or under 13, though the date they gave or had said they weren't, the club treats it as a safeguarding red flag. The member is locked at once (CS-4, CS-3) and their screen says their club checked their date of birth. The correction is kept with the date they had given, who corrected it and when, and every admin and Child Safety Officer is sent a Club safeguarding message saying so, with what to do: contact their parent or guardian, check who has been in touch with them through the club, and raise a concern if anything worries them; a request to join from someone under 13 is to be declined. Parents already linked are told when it locks their child until 13. The admin is warned before saving and asked for a parent's email for a child with no parent linked. Such an account becomes a parent or guardian account only once an admin has verified who uses it after the correction. An adult's block on them stops counting (MSG-11). A child who never signs in, added with the date their parent gave, isn't flagged.
- Decided: Matt, 14 December 2026, thread "Explain under-18 date of birth correction": "Fix it" (gaps 2 to 6 of the review); "A child pretending to be older than 13 is a big red flag and must be acted upon with caution"; "If the child's DOB is corrected and they are under 18, ensure there is a warning to make sure Admin verifies the account if it gets changed to being the parent account"
- Code: `db:admin_set_member_details`, `db:admin_date_of_birth_corrections`, `db:needs_verifying_since_correction`, `db:admin_set_guardian_email`, `db:my_lock_reason`, `src/lib/date-of-birth-corrections.ts`
- Tests: `supabase/tests/date-of-birth-corrections.sql::Taylor is locked at once`, `supabase/tests/date-of-birth-corrections.sql::the correction is kept: said 25, under 18 now, approved, by Alex`, `supabase/tests/date-of-birth-corrections.sql::every admin and the Child Safety Officer get the red flag`, `supabase/tests/date-of-birth-corrections.sql::Logan is told Uma is locked until 13`, `supabase/tests/date-of-birth-corrections.sql::the red flag says to decline them`, `supabase/tests/date-of-birth-corrections.sql::neither is kept as a correction`, `supabase/tests/date-of-birth-corrections.sql::the admin records Taylor''s parent''s email`, `supabase/tests/date-of-birth-corrections.sql::it can''t become a parent account on last week''s verification`, `supabase/tests/date-of-birth-corrections.sql::Taylor''s waiting screen says their date was corrected`, `src/lib/__tests__/date-of-birth-corrections.test.ts`, `src/__tests__/admin-member-actions.test.tsx::warns that an adult corrected to under 18 is locked and flagged, and asks for a parent’s email`, `src/__tests__/admin-member-actions.test.tsx::won’t make a corrected account a parent’s until it is verified again`, `src/__tests__/home-states.test.tsx::is told when the club corrected their date of birth to under 18`
- Guide: [A child who gave an older age](../user-guide.md#a-child-who-gave-an-older-age), [Correcting a date of birth](../user-guide.md#correcting-a-date-of-birth)
- Manual: `dates-of-birth`
