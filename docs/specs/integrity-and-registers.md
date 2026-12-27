# Integrity, conduct, registers and reports

**Rule prefix:** REG

## Intent

A club has to show its governing body, Sports Integrity Australia and its own board that its people are trained, have agreed to the code of conduct, own their policies and declare their conflicts. The app keeps these records for the club and turns them into reports. Reports name children, so only admins and committee members with a current check read them.

## Rules

### REG-1 Integrity training
Each club year an admin lists the training members must complete (such as Sports Integrity Australia's safeguarding or anti-doping courses), with a due date and who must do it: roles, across all squads and teams or chosen ones. Guests can't be asked. A member (or a parent for a child under 18) uploads a certificate into their own folder and ticks what it covers; a committee member or admin approves it or sends it back. Nobody approves their own certificate or their own child's. Certificates are seen by the member, their parents, the committee and admins; uploaded files can't be changed or removed.
- Decided: Matt, 9 October 2026 (#77)
- Code: `db:submit_training_certificate`, `db:review_training_certificate`, `db:admin_save_training_requirement`, `db:training_applies`, `src/lib/training.ts`
- Tests: `supabase/tests/integrity-training.sql::committee cannot set training`, `supabase/tests/integrity-training.sql::guests cannot be asked`, `supabase/tests/integrity-training.sql::committee member cannot approve their own`, `supabase/tests/integrity-training.sql::coach sees no certificate files`, `supabase/tests/integrity-training.sql::a file outside a member folder refused`, `src/lib/__tests__/training.test.ts`, `src/__tests__/training-screens.test.tsx`
- Guide: [Integrity training](../user-guide.md#integrity-training)
- Manual: `completing-training`, `managing-training`

### REG-2 The code of conduct, each season
Off by default. Once an admin turns on "Accept the code of conduct each season" and links the code, every approved member accepts it once a season, with the words, link, version and season kept. A verified parent accepts for a child under 18; the child can't accept for themselves, and a child whose parents aren't verified yet is shown as waiting, to them and to admins. Guests and temporary helpers aren't asked. Admins, and nobody else, get a **Code of conduct** report: this season's members, adults included, with who has accepted, when, which version and who still has to, and each earlier season's acceptances (who hadn't accepted then isn't kept, and the report says so). Admins can add Sport Integrity Australia's Child Safeguarding in Sport Induction to a season's training in one tap.
- Decided: Matt, 13 October 2026, child-safety finding 15 (#112); waiting for verification #140; the report, Matt, 22 December 2026 (admin reports review, "Go on all")
- Code: `db:accept_code_of_conduct`, `db:conduct_required`, `db:conduct_waiting_for_guardian`, `db:admin_add_safeguarding_induction`, `src/lib/conduct.ts`, `db:admin_conduct_report`, `db:admin_conduct_seasons`, `src/app/admin/reports/conduct.tsx`, `src/lib/reports.ts::conductReport`
- Tests: `supabase/tests/code-of-conduct.sql::switch off, nothing to do`, `supabase/tests/code-of-conduct.sql::kept with words, version, season and link`, `supabase/tests/code-of-conduct.sql::child cannot accept for themselves`, `supabase/tests/code-of-conduct.sql::guest is not asked`, `supabase/tests/conduct-waiting-for-verification.sql::admin list: child flagged`, `supabase/tests/conduct-waiting-for-verification.sql::one verified guardian ends the wait`, `src/lib/__tests__/conduct.test.ts`, `supabase/tests/report-gaps.sql::adults still to accept are there`, `supabase/tests/report-gaps.sql::last season has only who accepted`, `supabase/tests/report-gaps.sql::the committee reads no code of conduct report`, `src/lib/__tests__/report-gaps.test.ts::has adults and under 18s, with who accepted, when and which version`, `src/lib/__tests__/report-gaps.test.ts::an earlier season has who accepted, and says who didn’t isn’t kept`, `src/__tests__/report-screens.test.tsx::shows this season, narrows to a team, and shows an earlier season`
- Guide: [The code of conduct](../user-guide.md#the-code-of-conduct)
- Manual: `code-of-conduct`

### REG-3 Club policies and acknowledgement
Admins link the club's policies (https links, with a version). Every signed-in member can read the links; members acknowledge them.
- Decided: Matt, 12 October 2026, child-safety audit (#96)
- Code: `db:admin_set_policies`, `db:club_policies`, `db:acknowledge_club_policies`, `src/components/policy-links.tsx`
- Tests: `supabase/tests/consents.sql::only admins set policies`, `supabase/tests/consents.sql::policy links must be https`, `supabase/tests/consents.sql::a version is needed`
- Guide: [Giving consent](../user-guide.md#giving-consent)
- Manual: `privacy`

### REG-4 The policy register
Each club policy has an owner, version, link and next review date. Admins add and change policies; the owner (or an admin) records a review with the new version, link and date, and gets a to-do 30 days before it's due. The committee and admins read the register (admins whatever their check); an owner reads the policies they own. Those who read the register can save it as a PDF, soonest review first, with overdue policies and policies with no owner in red; an owner who sees only their own gets no PDF.
- Decided: Matt, 23 October 2026 (#181, R9: "Policies and conflicts"); the PDF, Matt, 22 December 2026 (admin reports review, "Go on all")
- Code: `db:admin_save_policy`, `db:review_policy`, `db:policy_register_list`, `db:can_read_registers`, `db:can_own_policy`, `src/lib/registers.ts`, `src/lib/reports.ts::policyRegisterReport`
- Tests: `supabase/tests/registers.sql::an admin with no check reads them (the admin role never pauses)`, `supabase/tests/registers.sql::a committee member with a check reads them`, `supabase/tests/registers.sql::a coach (even an owner) can`, `src/lib/__tests__/registers.test.ts`, `src/__tests__/registers-screens.test.tsx`, `src/lib/__tests__/report-gaps.test.ts::policies: soonest review first, with overdue and ownerless ones in red`, `src/__tests__/registers-screens.test.tsx::saves as a PDF for those who read the register, not an owner who sees only their own`
- Guide: [Policy and conflict registers](../user-guide.md#policy-and-conflict-registers)
- Manual: `policy-register`, `policy-reviews`

### REG-5 The conflict-of-interest register
Committee members and coaches declare each season whether they have a conflict of interest (such as a child trialling for a team they select) and what it is. The committee and admins read the register, including who still has to declare; admins can change a declaration; each member reads their own. The register saves as a PDF for each season, with who still has to declare in the current one. The declarations can't be read or written directly.
- Decided: Matt, 23 October 2026 (#181); the PDF, Matt, 22 December 2026 (admin reports review, "Go on all")
- Code: `db:declare_conflicts`, `db:conflict_register`, `db:declares_conflicts`, `src/components/conflict-form.tsx`, `src/lib/reports.ts::conflictRegisterReport`
- Tests: `supabase/tests/registers.sql::signed-in members cannot read declarations directly`, `supabase/tests/registers.sql::signed-in members cannot write declarations directly`, `src/__tests__/registers-screens.test.tsx`, `src/lib/__tests__/report-gaps.test.ts::conflicts: what was declared, and this season who still has to`
- Guide: [Declaring conflicts of interest](../user-guide.md#declaring-conflicts-of-interest)
- Manual: `conflicts-register`

### REG-6 Reports, and who reads them
Admins get the club's reports as PDFs: Working With Children Checks, under 18s and their guardians, integrity training, attendance, award results, medical details checks, injuries, session plans, season KPIs, playing up and the code of conduct (REG-2). Committee members with a current check (not exempt, not in the grace period, not stood down) read the Working With Children Checks, Medical details checks, Integrity training, Attendance and Award results reports, read only, and the Playing up report while Playing up is on (PLAY-7, Matt, 12 December 2026). Reports the committee can read leave out emails, guardian emails, verification notes and rejection reasons. The Under 18s report, which only admins read, gives each parent's or guardian's email, so an admin can reach them; the Injury report's CSV, also for admins only, gives each athlete's.

The Under 18s report counts a child as looked after only when an approved, verified parent or guardian is linked, the rule that unlocks them (CS-4); anyone linked but not approved or verified is named and marked, and the child is in red. Check-in consent isn't counted as missing while Daily check-ins is off for the child (CS-12). Members under 18 in other roles, such as a coach of 16, have a list of their own.

The Working With Children Checks, Under 18s, Integrity training, Injuries, Attendance, Medical details checks, Session plans and Code of conduct reports can be narrowed to any squads and teams (a squad includes its teams), and the PDF names the ones chosen. The Working With Children Checks, Under 18s, Integrity training, Injuries, Attendance and Code of conduct reports also sum up each squad and team under **By squad or team**, with a last line for whoever is in none, so the lines leave nobody out. Squads and teams are as they are now, except on an injury, which keeps its own. A WWC Registration Officer who reads only the checks report (WWC-12) has it for the whole club.

A report or register that doesn't load, or only partly loads, says so and shows no totals: a failed load never reads as nobody missing anything.
- Decided: Matt, 9 October 2026 (#78); committee 23 October 2026 (#177, C14: "Read-only for checked committee"); verified guardians, consents asked for, members under 18 in other roles and failed loads, Matt, 22 December 2026 (admin reports review, "Go on all"); squad and team picker, summary and which reports give emails, Matt, 22 December 2026 (admin reports review, "Go on all")
- Superseded: the Under 18s report counted any linked parent or guardian, verified or not (9 October 2026, #78), replaced 22 December 2026; "Reports leave out emails, guardian emails" for every report, though the Under 18s report has given admins guardians' emails since 9 October 2026 (#78), corrected 22 December 2026
- Code: `db:can_read_reports`, `db:admin_child_consents`, `db:report_members`, `src/lib/reports.ts`, `src/lib/report-access.ts`, `src/lib/report-data.ts`, `src/lib/pdf.ts`, `src/lib/report-groups.ts`, `src/hooks/use-group-picker.ts`
- Tests: `supabase/tests/committee-reports.sql::a committee member whose check lapsed reads no reports`, `supabase/tests/committee-reports.sql::report members leave out what was declared at joining`, `src/lib/__tests__/report-access.test.tsx`, `src/lib/__tests__/reports.test.ts`, `src/lib/__tests__/reports-under-18s.test.ts`, `src/lib/__tests__/reports-wwcc.test.ts`, `src/lib/__tests__/report-folded.test.ts`, `src/lib/__tests__/report-data.test.ts`, `src/lib/__tests__/pdf.test.ts`, `src/__tests__/report-screens.test.tsx`, `src/__tests__/report-screens.test.tsx::shows no report when %s doesn’t load`, `src/__tests__/report-screens.test.tsx::shows no totals when who must do a course doesn’t load, not the season before’s`, `src/__tests__/report-screens.test.tsx::shows no totals when the joining days don’t load`, `src/__tests__/registers-screens.test.tsx::never says everything is in order when %s doesn’t load`, `supabase/tests/consent-feature-switches.sql::admin report: check-ins off for Jordan`, `src/lib/__tests__/report-gaps.test.ts::covers everyone for the whole club, and a squad’s teams with the squad`, `src/lib/__tests__/report-gaps.test.ts::counts a member once in each group they’re in, and a last line has whoever is in none`, `src/lib/__tests__/report-gaps.test.ts::Working With Children Checks: narrows every list to the chosen groups`, `src/lib/__tests__/report-gaps.test.ts::Under 18s: puts a group with an unprotected child in red`, `src/lib/__tests__/report-gaps.test.ts::Integrity training: counts the chosen groups’ members in every course`, `src/lib/__tests__/report-gaps.test.ts::Injuries: goes by the groups on each injury`, `src/__tests__/report-screens.test.tsx::narrows to a squad or team, and sums each one up`, `src/__tests__/report-screens.test.tsx::shows no report when the squads and teams don’t load`
- Guide: [Reports for the committee](../user-guide.md#reports-for-the-committee)
- Manual: `reports`, `committee-reports`, `safeguarding-reports`

### REG-7 The registers in one place
Admins and checked committee members find the registers (policies, conflicts, concerns for those who handle them, blocks, selection) under Registers.
- Decided: Matt, 23 October 2026 (#181); Club tab areas 25 November (#304)
- Code: `src/app/registers`
- Tests: `src/__tests__/registers-screens.test.tsx`
- Guide: [The registers](../user-guide.md#the-registers)
- Manual: `policy-register`

### REG-8 A report's totals open the people behind them
On screen, each report leads with its totals and lists nothing below them. Tapping a total opens the people or records it counts, as many as it counts (Expired opens the people whose check has expired); a total that isn't a count of people or records (an attendance rate, days with a plan, courses) opens nothing. Lists no total covers (such as Needs attention, Screening Unit notices and stand-downs, or each course, squad or team) are one line each, with how many they hold and how many need a look, and open the same way. From a list an admin opens each person's member page, or the injury, attendance session, session plan or coach's KPIs it names; a member who has left has nothing to open. Committee members who read a report (REG-6) see the same lists, read only, and open no member pages, which are for admins. Award results keep their standings on screen: ballots are secret, so no total names voters. The PDF is unchanged and still prints every table. Going back on the phone (the header's back arrow, Android's back button or a swipe) closes an opened list or section first, the same as Back to the report, and only then leaves the report.
- Decided: Matt, 4 December 2026, thread "Click through report tiles to filtered lists" ("Allow admin to click through on the reporting screen tiles to see the filtered data", "Remove the list below and have the click through instead", "click on the member and see the details further also. Address this for all reports in the admin reporting screens"); back closes the list first, Matt, 19 December 2026, thread "Improve attendance absence report" ("clicking the tile inside the absence reporting screen, then back takes you back two steps not one. Check all tile drip downs for this issue")
- Code: `src/components/report-view.tsx`, `src/hooks/use-back-closes.ts`, `src/lib/pdf.ts::opensFromTiles`, `src/lib/reports.ts::memberLink`, `src/app/admin/injuries.tsx`, `src/app/admin/reports/session-plans.tsx`
- Tests: `src/lib/__tests__/report-tiles.test.ts`, `src/lib/__tests__/reports-wwcc.test.ts::lists exactly as many people as each figure counts`, `src/__tests__/report-screens.test.tsx::opens the people behind a figure, problems first, and goes back`, `src/__tests__/report-screens.test.tsx::opens a member’s page from a list, for an admin`, `src/__tests__/report-screens.test.tsx::gives a committee member the lists but no member pages, which are for admins`, `src/__tests__/admin-programme-screens.test.tsx::opens an injury`, `src/__tests__/report-screens.test.tsx::goes back one step from a list a figure opened, then leaves the report`, `src/__tests__/report-screens.test.tsx::closes a section a tap opened before it leaves the report`, `src/__tests__/admin-programme-screens.test.tsx::goes back one step from a list a figure opened, then leaves the report`
- Guide: [Reports](../user-guide.md#reports), [Injury report](../user-guide.md#injury-report), [Reports for the committee](../user-guide.md#reports-for-the-committee)
- Manual: `reports`, `committee-reports`

### REG-9 A report opens with what needs action
On screen, every report leads with its totals as tiles, the number large. The ones that need action come first, under Needs action, then Everything else in the report's own order, zeros included, because a zero is an answer too. When nothing needs action one sentence above the tiles says so ("Every check is current"). It never says all is well while a list under it has a row to look at, and says nothing when nobody was counted; an admin who can't see under 18s' injuries (INJ-9) is told "Every injury you can see is cleared". Lists no total covers come next under Lists, then Export PDF. What the report covers (period, season, squads and teams) is one line at the top, with a filter mark, that says what's chosen and opens the choices. Every total, list and filter from before is still there, each total still opens its people (REG-8), nobody is named until a total is opened, and the PDF is unchanged.
- Decided: Matt, 22 December 2026, UX review item 12 ("Build all 16"); the totals stay tiles, Matt, 23 December 2026, same thread ("The old tiles had nice a clear numbers/metrics")
- Superseded: every total in one block of tiles in the report's own order, under all the filter choices and above the PDF button
- Code: `src/lib/pdf.ts::reportClear`, `src/lib/reports.ts::injuriesClear`, `src/components/report-figures.tsx::ReportFigures`, `src/components/report-filters.tsx::ReportFilters`, `src/components/report-view.tsx`, `src/app/admin/injuries.tsx`
- Tests: `src/lib/__tests__/report-headline.test.ts::says all is well only when no figure needs action and no list has a row to look at`, `src/lib/__tests__/report-headline.test.ts::never tells an admin who can’t see under 18s that every injury is cleared`, `src/__tests__/report-screens.test.tsx::leads with the totals and the officer, and lists nobody until a figure is tapped`, `src/__tests__/report-screens.test.tsx::folds what it covers under one line that says what’s chosen, and stays open while several are picked`
- Guide: [Reports](../user-guide.md#reports), [Injury report](../user-guide.md#injury-report)
- Manual: `reports`, `committee-reports`

### REG-10 A report's PDF is easy to read on paper
A figure's label is printed in full, over two lines if it needs them. A column's heading never breaks inside a word: a narrow column takes the room from the others. The note that closes a report stays on the page with the last row it follows, never alone on a page.
- Decided: found and fixed while making the sample reports Matt asked for on 27 December 2026 (DOC-13)
- Code: `src/lib/pdf.ts::columnWidths`, `src/lib/pdf.ts::drawStats`, `src/lib/pdf.ts::noteBottom`
- Tests: `src/lib/__tests__/pdf.test.ts::writes a long label in full under its figure, over more lines, with the next row of figures below it`, `src/lib/__tests__/pdf.test.ts::never breaks a heading inside a word: a narrow column takes the room it needs from the others`, `src/lib/__tests__/pdf.test.ts::never leaves the footnote alone on the last page, however many rows come before it`
- Guide: [Reports](../user-guide.md#reports)
- Manual: `reports`
- Why: these pages are handed to committees and governing bodies, and "Temporary helpers helping" or "Observation s" reads as a mistake.
