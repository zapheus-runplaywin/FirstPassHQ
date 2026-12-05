# Injuries and medical details

**Rule prefix:** INJ

## Intent

When an athlete is hurt, the club needs a clear, private record of the injury and a safe way back to play: the athlete (or their parent) reports it, the physio records how it heals, and two people sign off the return. Injury records are health information, so few people see them, a child's are held to stricter rules, every look at a child's record is logged (CS-14), and the files go once they're no longer needed. Medical and emergency details are kept by the athlete or their parents and read only by the staff who look after them.

## Rules

### INJ-1 Who sees an injury
An injury is seen by the athlete, their verified parents, the coaches and physios who look after them (for an under 18, only with a parent's health consent, CS-11), the committee members who see injuries (INJ-8) and admins (INJ-9). Managers never see injuries, only an Injured or Cleared marker beside a name (ACC-8, INJ-18). Logging an injury gives nobody new access.
- Decided: Matt, 7 October 2026 (#28); consent #96; logging 22 October 2026 (#168, C3)
- Code: `db:can_view_athlete_injuries`, `db:can_view_injury_details`, `db:visible_injuries`
- Tests: `supabase/tests/consents.sql::coach cannot read the injury row directly`, `supabase/tests/consents.sql::coach now sees the injury`, `supabase/tests/messages-and-injuries.sql::manager reads no injuries`, `src/__tests__/injuries-screens.test.tsx`
- Guide: [Injuries and clearances](../user-guide.md#injuries-and-clearances)
- Manual: `injuries`, `injury-access`

### INJ-2 Reporting and logging an injury
An athlete (or their parent) reports their own injury with a body area. A coach, manager or physio of one of the athlete's current squads or teams can log an injury when it happens, as a suspected concussion if need be; the athlete and their parents get a to-do to look at it, and the parents' What's changed list says who logged it. Physios and admins don't report for an athlete; an athlete can't report for another.
- Decided: Matt, 7 October 2026 (#28); logging 22 October 2026 (#168, C3)
- Code: `db:report_injury`, `db:log_injury`, `db:injury_loggable_athletes`, `db:my_logged_injuries`, `src/lib/injuries.ts`
- Tests: `supabase/tests/messages-and-injuries.sql::athlete cannot report for another athlete`, `supabase/tests/messages-and-injuries.sql::admin cannot report for an athlete`, `supabase/tests/injury-records.sql::logged as the manager, a suspected concussion`, `e2e/specs/injury.spec.ts::a coach logs an injury at training for one of their athletes`, `e2e/specs/injury.spec.ts::a coach has Log an injury but no Report an injury`, `src/lib/__tests__/injuries.test.ts`
- Guide: [Reporting an injury](../user-guide.md#reporting-an-injury)
- Manual: `injuries`, `logging-injuries`

### INJ-3 Physios write the record
A physio who looks after the athlete (and may see their injuries) adds updates and documents directly, marked as the physio's in the history. The physio's form speaks to them as the physio: "Your update" and "My report", not the family's "What did the physio say?" and "Physio report".
- Decided: Matt, 22 October 2026 (#168, C3); physio's own wording 5 December 2026 ("When the physio adds an update they shouldn’t see ‘what did the physio say’ as they are the physio … Physio report should just say ‘my report’ for the physio")
- Code: `db:add_injury_update`, `db:can_add_injury_update`, `db:physio_writes_for`
- Tests: `supabase/tests/injury-records.sql::helpers are closed: physio_writes_for`, `supabase/tests/injury-records.sql::physio updates Jordan`, `src/__tests__/injury-records-screens.test.tsx`
- Guide: [Updating an injury](../user-guide.md#updating-an-injury)
- Manual: `injuries`

### INJ-4 Clearance takes two sign-offs, and admins never endorse
The athlete asks for clearance with proof. One of their coaches or a physio endorses it, then a committee member or admin accepts it and the injury is cleared (a physio's endorsement clears the athlete at once and the committee accepts it for the record, INJ-17); either can send it back with a note before then. An admin never endorses a clearance as an admin (they may as the athlete's coach), and never both endorses and accepts the same one. A club can turn on "Only physios endorse clearances", off to start. A clearance nobody can endorse (no coach or physio looks after the athlete any more) goes on every admin's to-do list.
- Decided: Matt, 7 to 8 October 2026 (#28, #52: "the admin should not be able to endorse a clearance"); physio-only switch 22 October 2026 (#168, C5); stuck clearances 20 October 2026 (#164, I4); where it's up to #352; a physio's endorsement clears at once, 5 December 2026 (INJ-17)
- Superseded: "then a committee member or admin accepts it and the injury is cleared" for a physio's endorsement (Matt, 5 December 2026: the committee's acceptance is about governance)
- Code: `db:request_clearance`, `db:endorse_clearance`, `db:accept_clearance`, `db:send_back_clearance`, `db:could_endorse_clearance`, `db:admin_unendorsable_clearances`, `db:admin_set_injury_rules`, `src/lib/clearance-steps.ts`
- Tests: `supabase/tests/messages-and-injuries.sql::coach endorses it`, `supabase/tests/messages-and-injuries.sql::committee sends back an endorsed clearance`, `supabase/tests/messages-and-injuries.sql::an admin who does not coach the athlete cannot endorse`, `supabase/tests/injury-records.sql::an admin turns on physio-only endorsement`, `supabase/tests/customer-review-fixes.sql::no physio, no coach: Kai listed`, `src/lib/__tests__/clearance-steps.test.ts::is a committee member’s, and not whoever endorsed it`
- Guide: [Getting cleared to play](../user-guide.md#getting-cleared-to-play)
- Manual: `asking-for-clearance`, `clearances`

### INJ-5 The concussion pathway
An injury can be marked as a suspected concussion by anyone who can add to the record; only a physio can say it isn't one. A concussion's clearance can't be asked for until the club's minimum days after the injury (21, or 12 for a club with an elite program), needs a doctor's clearance, and only a physio can endorse it.
- Decided: Matt, 22 October 2026 (#168, C4)
- Code: `db:earliest_concussion_clearance`, `db:endorsement_needs_physio`, `db:injury_rules`
- Tests: `supabase/tests/injury-records.sql::earliest clearance is day 21`, `supabase/tests/injury-records.sql::with a doctor`, `supabase/tests/injury-records.sql::the physio endorses it`, `supabase/tests/injury-records.sql::everyone reads the rules: 21 days, coaches endorse`
- Guide: [Concussion](../user-guide.md#concussion)
- Manual: `concussion`

### INJ-6 Proof documents stay as uploaded and are shared only to accept
Proof documents are kept in a private bucket and can't be changed or removed by members once uploaded. They are opened in the app, never downloaded. Share is only for the committee member or admin who can accept that clearance, while it waits for them. Every open and share is recorded (who, role, when, which document) before the file opens, and shown to the athlete, their parents and admins.
- Decided: Matt, 7 October 2026 (#28); in-app proof #52; child-safety finding 4, 12 October 2026 (#95)
- Code: `db:open_injury_document`, `db:can_share_injury`, `db:log_injury_document_access`, `db:injury_document_log`, `src/components/document-viewer.tsx`
- Tests: `supabase/tests/injury-documents.sql::coach cannot share`, `supabase/tests/injury-documents.sql::admin cannot share before endorsement`, `supabase/tests/injury-documents.sql::accepting admin shares`, `supabase/tests/injury-documents.sql::a member cannot remove or replace a proof file`, `supabase/tests/record-access.sql::document share logged`, `src/lib/__tests__/injury-documents.test.ts`
- Guide: [Viewing proof documents](../user-guide.md#viewing-proof-documents)
- Manual: `viewing-proof`, `injury-documents`

### INJ-7 A child's proof is the letter, not the injury
For an athlete under 18, proof is the physio's or doctor's letter: a PDF, or a photo of the letter once whoever adds it ticks that it shows the letter and not the injury (the tick is kept). A photo of the injury itself needs an admin to allow it under Safeguarding, and then only a verified parent can add one after confirming consent, kept with the photo. A photo renamed as a PDF can't be attached.
- Decided: Matt, 12 October 2026, child-safety finding 4 (#95: families photograph the paper letter)
- Code: `db:injury_document_rule`, `db:minor_injury_photos_allowed`, `db:admin_set_minor_injury_photos`, `db:confirm_injury_photo`
- Tests: `supabase/tests/injury-documents.sql::under 18: PDF or a photo of the letter`, `supabase/tests/injury-documents.sql::under 18 cannot declare a photo of the injury`, `supabase/tests/injury-documents.sql::guardian cannot upload a photo while off`, `supabase/tests/injury-documents.sql::renamed photo cannot be attached`, `supabase/tests/injury-documents.sql::only admins change the photo setting`
- Guide: [Injury documents and photos](../user-guide.md#injury-documents-and-photos)
- Manual: `injury-documents`

### INJ-8 Which committee members see injuries
Under Safeguarding, "Injuries are seen by" is the whole committee (the default) or chosen committee members. For an under 18, a committee member sees injuries and accepts or sends back clearances only while screened (a current check or a parent volunteer exemption); a member exempted because they don't work with children doesn't.
- Decided: Matt, 22 to 23 October 2026 (#168, C6; #178, R7 "Whole committee or chosen")
- Code: `db:admin_set_injury_committee`, `db:committee_member_sees_injuries`, `db:committee_sees_injuries_of`
- Tests: `supabase/tests/injury-committee.sql::starts as the whole committee`, `supabase/tests/injury-committee.sql::Rowan has no Injuries screen as committee`, `supabase/tests/departed-child-injuries.sql::unscreened committee member reads none of the child`, `supabase/tests/departed-child-injuries.sql::unscreened committee member reads the adult`
- Guide: [Injury report](../user-guide.md#injury-report)
- Manual: `injury-access`

### INJ-9 Admins without a check lose children's injuries after 30 days
An admin keeps seeing injuries, but not those of members under 18 once their check has been lapsed or missing for 30 days. They are told when that will happen.
- Decided: Matt, 23 October 2026 (#170, C8)
- Code: `db:admin_sees_children_injuries`, `db:my_admin_sees_children_injuries`
- Tests: `supabase/tests/departed-child-injuries.sql::admin past the grace period reads none of the child`, `supabase/tests/departed-child-injuries.sql::screened admin reads the child`, `supabase/tests/statistician-checks.sql::helper is closed: admin_sees_children_injuries`, `src/__tests__/home-states.test.tsx::is told they can’t see under 18s’ injuries, and keeps the admin home`
- Guide: [Injury report](../user-guide.md#injury-report)
- Manual: `injury-access`

### INJ-10 Injury records outlive the account, under the child's rules
When an athlete's account is deleted, their injuries, history and documents are kept with their name, email and date of birth, seen only by the committee and admins, and a child's records keep their under-18 rules until the child would turn 18. When the age can't be told, the stricter rules apply.
- Decided: Matt, 7 October 2026 (#32); security audit run 1, 6 November 2026 (#202)
- Code: `db:athlete_is_minor`, `db:keep_injuries_of_leaving_athlete`
- Tests: `supabase/tests/departed-child-injuries.sql::departed child still counts as under 18`, `supabase/tests/departed-child-injuries.sql::unscreened committee member cannot read the document file`, `supabase/tests/departed-child-injuries.sql::member without the committee role reads none of them`
- Guide: [Record keeping](../user-guide.md#record-keeping)
- Manual: `keeping-records`

### INJ-11 Injury files and records go on the club's keep periods
Nothing is removed while "Remove old records" is off (REC-2). Once on, an injury's files go 90 days, 1 year (the default) or 3 years after it was cleared, as the club chooses; archiving the season no longer removes them sooner. The record of each document (name, who added it, the confirmations, who viewed it) stays. A cleared injury goes after the Cleared injuries period, counted from clearing or leaving, whichever is later; one never cleared goes after the same period from when the athlete left. Uncleared injuries keep their files. The nightly `purge-expired-injuries` edge function removes them through the storage API.
- Decided: Matt, 13 October 2026, child-safety finding 4 (#115); keep period choices 16 October 2026 (#135); 20 October 2026 (#164, I5 and I6: "deletes less than before, never more")
- Superseded: files removed 30 to 180 days after clearance (default 90) or at season archive (13 October 2026, #115), replaced by 90 days, 1 year or 3 years with no season rule (16 October 2026, #135)
- Code: `supabase/functions/purge-expired-injuries/index.ts`, `db:purge_expired_injuries`, `db:cleared_injury_documents`, `db:injury_documents_keep_days`, `.github/workflows/purge-expired-injuries.yml`
- Tests: `supabase/tests/injury-document-removal.sql::nothing listed while removal is off`, `supabase/tests/injury-document-removal.sql::admin reads the default of 1 year`, `supabase/tests/injury-document-removal.sql::admin cannot choose 60 days`, `supabase/tests/injury-document-removal.sql::keeps the files of an injury not yet cleared`, `supabase/tests/injury-document-removal.sql::marked documents keep their name and path`, `supabase/tests/injury-document-removal.sql::no injuries or history removed`, `supabase/tests/customer-review-fixes.sql::the purge can remove injuries`, `supabase/functions/purge-expired-injuries/__tests__/purge.test.ts`
- Guide: [Injury documents and photos](../user-guide.md#injury-documents-and-photos)
- Manual: `keeping-records`

### INJ-12 Medical and emergency details
Each athlete has one medical and emergency profile (up to three emergency contacts, conditions, allergies, medications, an action plan). An adult keeps their own; a child's verified parents keep it and the child reads it. The coaches, managers and physios of the athlete's current squads and teams, and the Head Physio, read it on the same terms as their other access (for an under 18, with health consent). Admins and the committee don't. Every read by anyone else is logged, for adults too, and the athlete or their parents see who looked.
- Decided: Matt, 23 October 2026 (#173, C10 and R4)
- Code: `db:medical_profile`, `db:save_medical_profile`, `db:can_edit_medical_profile`, `db:medical_profile_views`, `db:team_medical_profiles`, `src/lib/medical.ts`
- Tests: `supabase/tests/medical-profiles.sql::with health consent, Casey opens Jordan`, `supabase/tests/medical-profiles.sql::withdrawn health consent closes it again, even with data consent`, `supabase/tests/medical-profiles.sql::a committee member can`, `supabase/tests/medical-profiles.sql::Logan sees who has looked at Jordan`, `src/lib/__tests__/medical.test.ts`, `src/__tests__/medical-screens.test.tsx`
- Guide: [Medical and emergency details](../user-guide.md#medical-and-emergency-details)
- Manual: `medical-details`, `medical-for-staff`

### INJ-13 Medical details are checked yearly, and removed if nobody checks
Whoever keeps the profile checks it once a year (saving counts, as does "Still correct"); a to-do appears 30 days before it's due. Admins get a compliance report of who is current, due, overdue or has nothing, without the details. Details nobody checks for the club's chosen number of years are removed (configurable like other medical records).
- Decided: Matt, 23 October 2026 (#173; #175: "Medical files require an annual review, if the review is not complete for X years then the data is removed")
- Code: `db:medical_review_status`, `db:confirm_medical_profile`, `db:medical_review_compliance`, `db:medical_keep_months`, `db:admin_set_medical_keep_months`
- Tests: `supabase/tests/medical-profiles.sql::checked a year and a day ago is overdue`, `supabase/tests/medical-profiles.sql::nor an admin`, `supabase/tests/retention-gaps.sql`
- Guide: [Medical and emergency details](../user-guide.md#medical-and-emergency-details)
- Manual: `medical-check`

### INJ-14 The injury report
Admins get the club's injury report (every injury, athlete and history count) as a PDF; committee, coaches and parents don't.
- Decided: Matt, 7 October 2026 (#28); PDF #123
- Code: `db:injury_report`, `src/app/admin/injuries.tsx`
- Tests: `supabase/tests/messages-and-injuries.sql::admin report lists all three injuries`, `supabase/tests/messages-and-injuries.sql::committee gets no admin report`
- Guide: [Injury report](../user-guide.md#injury-report)
- Manual: `reports`

### INJ-15 Reporting says whether the athlete has seen a physio
Reporting an injury says whether the athlete has seen a physio about it and, if so, whether it was the club's or team's physio; when it was someone else, their name and practice are both needed. The athlete or their parents can change it later, at any time while the athlete is at the club, and each change goes in the history. Reports from before this, or from an older app, say nothing (not said). It's kept on the injury, seen by whoever sees the injury (INJ-1) and removed with it (INJ-11).
- Decided: Matt, 5 December 2026 ("When the injury is first reported the report should include a checkbox to say if the athlete has seen a physio. If they have and it isn't the club or team physio then they should add details (name and practice) of the medical professional. The report should be able to be updated with these details later.")
- Code: `db:report_injury`, `db:update_injury_physio_seen`, `db:injury_physio_seen_problem`, `db:injury_physio_seen_text`, `src/lib/injuries.ts`, `src/components/injury-fields.tsx`
- Tests: `supabase/tests/physio-acknowledgement.sql::seen someone else, with no name, is refused`, `supabase/tests/physio-acknowledgement.sql::the injury keeps who they saw, trimmed`, `supabase/tests/physio-acknowledgement.sql::an older build leaves it unsaid`, `supabase/tests/physio-acknowledgement.sql::the history names them`, `supabase/tests/physio-acknowledgement.sql::a physio cannot change who the athlete saw`, `supabase/tests/physio-acknowledgement.sql::Logan adds Jordan''s outside physio later`, `src/__tests__/injury-new-screen.test.tsx::someone else needs their name and practice`, `src/__tests__/physio-acknowledgement-screens.test.tsx::the athlete changes it later, starting from what the report says`
- Guide: [Reporting an injury](../user-guide.md#reporting-an-injury)
- Manual: `injuries`

### INJ-16 A physio confirms each new injury
A physio who looks after the athlete and can see their injuries (the physio of their squad or team, or the Head Physio; for an under 18 only with a parent's health consent, INJ-1) confirms a new injury from their own assessment, such as a first look at training; they needn't have seen a report, and review reports later in updates (INJ-3) and at clearance (INJ-4). They can add their assessment and a prognosis, when the athlete is expected back, which becomes the injury's expected return. It's recorded once, with who and when, shown on the injury; the assessment and prognosis go in the history as the physio's, read by everyone who sees the injury, coaches included. Nobody else confirms: not coaches, managers, the committee, admins, or a physio as the athlete or their parent. While nobody has and the athlete is injured, each of those physios has a to-do and its push, which never names the injury; once one confirms, it goes for all of them. An injury a physio logs is confirmed by them as they log it. A cleared injury, or one of an athlete who has left, can't be confirmed, and a prognosis can't be before the injury. The injury says it's waiting for a physio only when one looks after the athlete. Confirming gives nobody new access and changes nothing about clearance (INJ-4).
- Decided: Matt, 5 December 2026 ("Add a step in the injury reporting process to allow the physio to acknowledge the injury report and optionally add notes."); the notes are read by everyone who sees the injury, coaches included (Matt, 5 December 2026, "Yes" to "should coaches read the physio's notes?"); the physio confirms the injury with a prognosis rather than acknowledging the report (Matt, 5 December 2026: "they may not have seen the report but the history says acknowledge the report which isn't true. The main use would be the physio acknowledging that they were at training and did a preliminary assessment and can confirm the injury, and prognosis (weeks out). Later they might review a report if it is uploaded.")
- Superseded: the physio acknowledges the injury report, with optional notes and no prognosis (Matt, 5 December 2026, #386), replaced the same day by confirming the injury with a prognosis
- Code: `db:acknowledge_injury`, `db:can_acknowledge_injury`, `db:athlete_has_physio`, `db:acknowledge_injury_logged_by_physio`, `db:visible_injuries`, `db:member_todos`, `src/app/injuries/[id].tsx`, `src/lib/todos.ts`
- Tests: `supabase/tests/physio-acknowledgement.sql::Finley acknowledges Kai''s calf with notes`, `supabase/tests/physio-acknowledgement.sql::the prognosis sets the expected return`, `supabase/tests/physio-acknowledgement.sql::a prognosis before the injury is refused`, `supabase/tests/physio-acknowledgement.sql::a physio of another squad cannot acknowledge`, `supabase/tests/physio-acknowledgement.sql::without health consent, the physio cannot acknowledge Jordan''s knee`, `supabase/tests/physio-acknowledgement.sql::an admin cannot acknowledge`, `supabase/tests/physio-acknowledgement.sql::the Head Physio''s to-do has gone too`, `supabase/tests/physio-acknowledgement.sql::the to-do never names the body area`, `supabase/tests/physio-acknowledgement.sql::the physio who logged it has acknowledged it`, `supabase/tests/physio-acknowledgement.sql::acknowledging a cleared injury is refused`, `src/__tests__/physio-acknowledgement-screens.test.tsx::shows who acknowledged it and when`, `src/__tests__/physio-acknowledgement-screens.test.tsx::sets the prognosis with weeks out, and shows it in the history`, `src/lib/__tests__/todos.test.ts::asks a physio to confirm a new injury, opening it`
- Guide: [Physios](../user-guide.md#physios), [Reporting an injury](../user-guide.md#reporting-an-injury), [Injuries, concussion and return to play](../user-guide.md#injuries-concussion-and-return-to-play)
- Manual: `injuries`

### INJ-17 A physio clears an athlete to play; the committee accepts it for the record
While an injury is open, one of the athlete's physios (one who writes their record, so for an under 18 only once a parent has given consent for injuries, and never the athlete or their parent) can clear them to play without the athlete asking: they write their assessment and may attach their report. When one of the athlete's physios clears them this way, or endorses a clearance the athlete asked for, the athlete is cleared to play at once: the injury's status is Cleared, so registers, team lists and coaches see them as cleared from that moment. A committee member who isn't that physio (cleared to work with children, for an under 18) then accepts it for the record; until then it is on their to-do list and they can send it back, which makes the athlete injured again. A coach's endorsement still waits for the committee before the athlete is cleared (INJ-4). After a suspected concussion it waits for the club's minimum days and needs a doctor's clearance attached and confirmed (INJ-5).
- Decided: Matt, 5 December 2026 ("Physio should be able to clear an athlete"; chose "Physio clears, committee confirms" over a physio clearing alone; then "Have the status of the athlete show as cleared once physio approves. The committee and admin accepting is about governance. It needs to be clear to the coach and team, especially when taking attendance.")
- Code: `db:physio_sign_off_clearance`, `db:endorse_clearance`, `db:accept_clearance`, `db:send_back_clearance`, `db:injury_awaits_acceptance`, `db:can_acknowledge_injury`, `src/lib/clearance-steps.ts`
- Tests: `supabase/tests/physio-clearance.sql::Finley signs off the calf with his assessment`, `supabase/tests/physio-clearance.sql::Kai is cleared to play at once, by Finley`, `supabase/tests/physio-clearance.sql::the committee member still has it to accept`, `supabase/tests/physio-clearance.sql::it is accepted for the record, still cleared by Finley`, `supabase/tests/physio-clearance.sql::Kai is injured again, with nothing cleared`, `supabase/tests/physio-clearance.sql::the wrist is cleared by the physio, waiting for the committee`, `supabase/tests/physio-clearance.sql::it waits for the committee, not cleared`, `supabase/tests/physio-clearance.sql::the coach''s register no longer marks Jordan injured`, `supabase/tests/physio-clearance.sql::no doctor''s clearance, refused`, `supabase/tests/physio-clearance.sql::without consent, not Jordan''s ankle`, `supabase/tests/physio-clearance.sql::a coach cannot`, `src/__tests__/injury-records-screens.test.tsx::lets a physio clear an athlete to play without it being asked for`, `src/lib/__tests__/clearance-steps.test.ts::is cleared, with the committee accepting it for the record next`
- Guide: [Getting cleared to play](../user-guide.md#getting-cleared-to-play), [Physios](../user-guide.md#physios)
- Manual: `clearances`

### INJ-18 Team staff see who is injured, and nothing more
Beside an athlete's name in a squad or team, its coaches, managers and physios (and the committee members and admins who see that athlete's injuries, where they choose who is in a team) see **Injured** while the athlete has an open injury, and **Cleared** for 14 days after their last one is cleared. The marker carries no body area, description or anything else from the record. Teammates, athletes and parents never see it. For an under 18 it waits for a parent's consent for injuries, except for admins. Coaches and physios who read the injury still see its clearance status and open it.
- Decided: Matt, 5 December 2026 ("it would be good to show injured athletes elsewhere if it makes sense ... Just not shown outside the team, committee, admin, physios and child safety officer for under 18"; chose "Team staff only" over teammates too)
- Code: `db:team_injury_markers`, `src/lib/team-hub.ts`, `src/components/home/team-hub.tsx`
- Tests: `supabase/tests/team-injury-markers.sql::the manager sees Jordan injured`, `supabase/tests/team-injury-markers.sql::a teammate sees no markers`, `supabase/tests/team-injury-markers.sql::a parent sees no markers`, `supabase/tests/team-injury-markers.sql::before a parent consents, the coach gets no marker for Jordan, who is under 18`, `supabase/tests/team-injury-markers.sql::after 14 days, nothing`, `supabase/tests/team-injury-markers.sql::only a marker: athlete, marker and day, nothing from the record`, `src/__tests__/team-hub.test.tsx::a manager sees an Injured marker, with nothing to open (Matt, 5 December 2026)`, `src/lib/__tests__/team-hub.test.ts::keeps what the member reads, and adds markers for the rest`
- Guide: [Squads and teams](../user-guide.md#squads-and-teams), [7. Managers](../user-guide.md#7-managers)
- Manual: `injury-access`
