# Safeguarding

**Rule prefix:** SG

## Intent

Safeguarding is how a club hears about and handles a worry about a child or anyone else: the people who hold safeguarding posts, the concerns register, the clocks that stop a concern going quiet, and the tightly limited ways those people may look further (a member's messages, a child's parents). It follows the National Principles for Child Safe Organisations. The people involved in a concern never handle it; parents never see concerns, not even ones their child raised (Matt, 20 November 2026); a parent never handles their own child's concern (#367).

## Rules

### SG-1 Safeguarding posts
A club has three safeguarding posts: Child Safety Officer, Complaints Manager and WWC officer, each with up to five people. Nobody holds both the Child Safety Officer and Complaints Manager posts. Every holder needs a current check and must be an adult; any member who meets that can hold any post, the WWC officer included (not only an admin or committee member). A post holder whose check lapses, whatever their role (a parent included) and even if they were excused from a check for another role, is on the admins' to-do and Needs checking list and in the Working With Children Checks report, with the posts they hold. Everyone, including members waiting for approval, can see who holds the posts; signed-out visitors can't.
- Decided: Matt, 12 October 2026 (#94); several holders 21 November 2026 (#270); the WWC officer any member, 7 December 2026 ("it should be able to be appointed to any member"); post holders in the to-do and report, Matt, 22 December 2026 (admin reports review, "Go on all")
- Superseded: the WWC officer had to be an admin or committee member (`db:replace_safeguarding_post` before 7 December 2026)
- Code: `db:admin_set_safeguarding_contacts`, `db:can_be_safeguarding_contact`, `db:safeguarding_contacts`, `src/lib/safeguarding-posts.ts`, `db:safeguarding_post_members`, `src/lib/safety.ts`
- Tests: `supabase/tests/several-safeguarding-contacts.sql::nobody can be in both posts`, `supabase/tests/several-safeguarding-contacts.sql::any member with a current check, not only an admin or committee member (Matt, 7 December 2026)`, `src/__tests__/admin-safeguarding-screens.test.tsx::offers as WWC Registration Officer any eligible member, not only admins and committee (Matt, 7 December 2026)`, `supabase/tests/several-safeguarding-contacts.sql::a newly named contact needs a current check`, `supabase/tests/several-safeguarding-contacts.sql::a newly named contact must be an adult`, `supabase/tests/concerns.sql::pending member sees the contacts`, `supabase/tests/concerns.sql::signed-out sees no contacts`, `src/lib/__tests__/safeguarding-posts.test.ts`, `supabase/tests/report-gaps.sql::a parent in a post with no card is counted as missing, once for two posts`, `supabase/tests/report-gaps.sql::an excused committee member in a post is counted`, `supabase/tests/report-gaps.sql::a coach reads no post holders`, `src/lib/__tests__/report-gaps.test.ts::need a check whatever their role, even when excused from one`, `src/__tests__/admin-members-list.test.tsx::lists a parent in a safeguarding post with no card under Needs checking (SG-1)`, `src/__tests__/admin-member-screen.test.tsx::has the check for a parent only while they hold a safeguarding post (SG-1)`
- Guide: [Safeguarding contacts](../user-guide.md#safeguarding-contacts)
- Manual: `safeguarding-contacts`

### SG-2 A guest with a check can hold a post
A guest who has sent in a current check may hold a safeguarding post (an independent person outside the club's roles). A lapsed check stops them acting until it's renewed. A temporary helper can't hold a post.
- Decided: Matt, 21 November 2026 (#271)
- Code: `db:can_be_safeguarding_contact`
- Tests: `supabase/tests/guests-in-safeguarding-posts.sql::a guest with a current check is named Child Safety Officer`, `supabase/tests/guests-in-safeguarding-posts.sql::a lapsed check stops them acting`, `supabase/tests/guests-in-safeguarding-posts.sql::a temporary helper with a check still can`, `src/__tests__/admin-safeguarding-screens.test.tsx::offers a guest with a current check, but not one without, nor a temporary helper`
- Guide: [Safeguarding contacts](../user-guide.md#safeguarding-contacts)
- Manual: `safeguarding-contacts`

### SG-3 Admins act in an empty post
While a post is empty, every admin with a current check acts in it, shown as "(acting)", and does what the post does. Naming someone to the post ends the acting. There is no out-of-office: a post is filled or it's empty.
- Decided: Matt, 24 November 2026 (#293: no out-of-office)
- Code: `db:acting_in_safeguarding_post`, `db:acts_in_safeguarding_post`, `db:my_acting_safeguarding_posts`
- Tests: `supabase/tests/acting-safeguarding-posts.sql::an admin with a check acts in every empty post`, `supabase/tests/acting-safeguarding-posts.sql::a committee member doesn`, `supabase/tests/acting-safeguarding-posts.sql::members see the admin as acting Child Safety Officer`, `supabase/tests/acting-safeguarding-posts.sql::named Child Safety Officer: the admin stops acting in it, still acts as Complaints Manager`
- Guide: [Acting in an empty post](../user-guide.md#acting-in-an-empty-post)
- Manual: `acting-posts`

### SG-4 Anyone can raise a concern
Any member can raise a concern, named or anonymously, about up to ten people, or a message they received. An anonymous concern hides the raiser and their contact details from everyone. The raiser sees their own concerns and their status. A reported message is copied into the concern and kept even if the message changes or is removed; you can only report a message you got.

The form is three short steps, and only what happened has to be filled in: what happened and whether a child's safety is involved; who it's about and when; whether to show your name, and how to be reached. A **Call 000** button is at the top of every step and stays after sending. The helplines, the club's safeguarding contacts and the governing body are folded one tap under it, and once opened stay open from step to step. Going back, with the button or the phone's own back, goes to the step before and keeps everything written. Me and the screens before approval still show the contacts open.
- Decided: Matt, 12 October 2026 (#94); reported message #244, #246; ten people #270; three steps with 000 first and the other contacts one tap away, Matt, 22 December 2026, UX review item 5 ("Build all 16", "This includes the child-safety screens in items 5 and 7")
- Superseded: every helpline and club contact open at the top of the form, above one long form (12 October 2026 to 22 December 2026)
- Code: `db:raise_concern`, `db:my_concerns`, `src/lib/concerns.ts`, `src/app/concern/new.tsx::RaiseConcernScreen`, `src/components/safeguarding.tsx::DangerNow`
- Tests: `supabase/tests/concerns.sql::anonymous concern hides the raiser and contact details`, `supabase/tests/concerns.sql::raiser sees their own concern and status`, `supabase/tests/concern-reported-message.sql::cannot report a message they never got`, `supabase/tests/concern-reported-message.sql::removing the message keeps the copy`, `src/lib/__tests__/concerns.test.ts`, `src/__tests__/concerns-screens.test.tsx::calls 000 from the button, on every step and after it’s sent`, `src/__tests__/concerns-screens.test.tsx::keeps everything entered when going back a step, with the button or the phone’s own back`
- Guide: [Raising a concern](../user-guide.md#raising-a-concern)
- Manual: `raise-a-concern`

### SG-5 Who handles a concern
The Child Safety Officer leads a concern that involves a child, the Complaints Manager one that doesn't, and admins see the register. Nobody sees or handles a concern about themselves. A parent never handles a concern about their own child, even one their child raised anonymously: it goes to the other post holders and admins. Concerns can't be read directly from the tables; parents and ordinary members see none.
- Decided: Matt, 12 October 2026 (#94); parents never see concerns 20 November 2026; a parent never handles their own child 2 December 2026 (#367)
- Code: `db:can_handle_concern`, `db:has_concern_conflict`, `db:concern_register`, `db:concern_lead_post`
- Tests: `supabase/tests/concerns.sql::officer does not see the concern about them`, `supabase/tests/concerns.sql::no direct reading of concerns`, `supabase/tests/concerns.sql::ordinary member sees none`, `supabase/tests/parents-own-child.sql::nor one the child raised anonymously`, `supabase/tests/parents-own-child.sql::a step naming the parent reaches nobody`, `supabase/tests/concern-clocks-and-escalation.sql::the lead post follows whether a child is involved`
- Guide: [The concerns register](../user-guide.md#the-concerns-register)
- Manual: `concerns-register`

### SG-6 Concerns have references and counts
Each concern has a reference like C-0012, which leads its row in the register's PDF. The register shows counts (new, in progress, closed in the last four weeks) with traffic lights that match the new-concern to-do, which is Urgent. A note keeps a concern Received; a referral moves it on. Every handler sees the same counts, less any concern about themselves.
- Decided: Matt, 19 November 2026 (#244); the reference in the PDF, Matt, 22 December 2026 (admin reports review, "Go on all")
- Code: `db:concern_reference`, `db:concern_counts`, `src/components/concern-lights.tsx`
- Tests: `supabase/tests/message-archive-and-access.sql::a reference looks like C-0001`, `supabase/tests/concern-counts.sql::admin: red matches the new-concern to-do`, `supabase/tests/concern-counts.sql::officer does not count the concern about them`, `supabase/tests/concern-counts.sql::lapsed officer sees zeros`, `src/lib/__tests__/concerns.test.ts::leads with the reference, so a printed concern can be matched to the app`
- Guide: [The concerns register](../user-guide.md#the-concerns-register)
- Manual: `concerns-register`

### SG-7 Concern clocks and escalation
Each concern runs to clocks the club sets (defaults: 24 hours to act on a new one, 48 hours, then 7 and 14 days, and 7 days per escalation step); Urgent always comes after Important. When a clock runs out the lead post is chased, then each step of the post's escalation chain. A chain never comes back to its own post, never names a post or person twice, never names the other post when that post already backs this one up (no mutual backup), and never reaches anyone named in the concern. Admins are always the last stop. Running the escalation again records nothing twice.
- Decided: Matt, 24 November 2026 (#296, plan https://claude.ai/artifact/LjyN58dwBgNJKiVFNfaBR5); backup one way #297
- Code: `db:concern_clock`, `db:escalate_concerns`, `db:admin_set_escalation_chain`, `db:admin_set_concern_times`, `src/lib/concern-times.ts`
- Tests: `supabase/tests/concern-clocks-and-escalation.sql::defaults: 24 h, 48 h, 7 and 14 days, 7 days per step`, `supabase/tests/concern-clocks-and-escalation.sql::Urgent must come after Important`, `supabase/tests/concern-clocks-and-escalation.sql::a chain can`, `supabase/tests/concern-clocks-and-escalation.sql::nor name a post twice (A to B to C to B)`, `supabase/tests/concern-clocks-and-escalation.sql::running again records nothing twice`, `supabase/tests/concern-clocks-and-escalation.sql::day 28: Admins reached`, `src/lib/__tests__/concern-times.test.ts`, `src/__tests__/concern-times-screens.test.tsx`
- Guide: [Concern clocks and escalation](../user-guide.md#concern-clocks-and-escalation)
- Manual: `concern-clocks`

### SG-8 Handlers see a child's verified parents on a concern
On a concern about a child, the Child Safety Officer, the Complaints Manager and admins see the child's verified, approved parents and their emails, to contact them. Each look is kept by name (once per 30 minutes) on the concern, not in the child's record views, and looking doesn't change the concern's status. The parents, the child, the raiser, coaches and the committee don't see this.
- Decided: Matt, 20 November 2026 (#265)
- Code: `db:concern_guardians`, `db:concern_guardian_views`
- Tests: `supabase/tests/concern-guardians.sql::the Child Safety Officer sees both verified guardians with their email`, `supabase/tests/concern-guardians.sql::a parent of the child does not (they don`, `supabase/tests/concern-guardians.sql::a parent not verified yet is left off`, `supabase/tests/concern-guardians.sql::looking is not an action: the concern stays New`, `supabase/tests/concern-guardians.sql::a second look within 30 minutes is kept once`
- Guide: [The concerns register](../user-guide.md#the-concerns-register)
- Manual: `concerns-register`

### SG-9 Reading a member's messages for a concern
Nobody reads another member's messages, admins included (ACC-4). For a concern, a Child Safety Officer or Complaints Manager (or an acting admin) asks to read one member's messages, saying how that person is involved and why. An admin who isn't involved approves or refuses it with a justification; the requester, the person it's about, the committee and parents can't. Access lasts 24 hours. Every request, decision and read is kept for good, and the tables can't be read directly.
- Decided: Matt, 21 November 2026 (#268, option A)
- Code: `db:request_message_access`, `db:decide_message_access`, `db:accessed_messages`, `db:message_access_log`, `src/lib/message-access.ts`
- Tests: `supabase/tests/message-archive-and-access.sql::the requester can`, `supabase/tests/message-archive-and-access.sql::an admin can answer it`, `supabase/tests/message-archive-and-access.sql::the committee can`, `supabase/tests/message-archive-and-access.sql::approving needs a justification`, `supabase/tests/message-archive-and-access.sql::access lasts 24 hours`, `supabase/tests/message-archive-and-access.sql::after 24 hours nothing can be read`, `supabase/tests/message-archive-and-access.sql::access log closed to signed-in members`, `src/lib/__tests__/message-access.test.ts`, `src/__tests__/message-access-screens.test.tsx`
- Guide: [Reading a member's messages for a concern](../user-guide.md#reading-a-members-messages-for-a-concern)
- Manual: `message-access`

### SG-10 Members named in a concern are on legal hold
A member named in a concern is on legal hold: nothing about them is removed by keep periods while the concern stands. Whoever raised it isn't on hold. Members can't ask who is on hold.
- Decided: Matt, 23 October 2026, customer review C7 (#172)
- Code: `db:on_legal_hold`
- Tests: `supabase/tests/legal-hold.sql::a member named in a concern is on hold`, `supabase/tests/legal-hold.sql::whoever raised it is not on hold`, `supabase/tests/legal-hold.sql::members cannot ask who is on hold`
- Guide: [Record keeping](../user-guide.md#record-keeping)
- Manual: `keeping-records`

### SG-11 Wellbeing flags go to the right person
A worrying daily check-in raises a wellbeing flag. Flags never carry the answers or notes. A child's flags always go to the Child Safety Officer. Admins pick who gets an adult's flags, any number of: their physios (the starting choice), the Child Safety Officer, their team's head coach, their team's manager, the Complaints Manager, one committee member they name, and admins. Each must be able to act (approved, 18 or over, not stood down, with a check); when nobody chosen can act for an athlete, the Child Safety Officer gets their flags. With "Under 18s: also include physios" on, a child's flags also go to their physios, whatever is chosen for adults, and never to any other role. A parent never receives their own child's flags (#367), and nobody receives their own.
- Decided: Matt, 23 October 2026 (#171); routes 1 December 2026 (#365); parents 2 December 2026 (#367); any of seven roles for adults, 8 December 2026 ("make it a drop-down of roles": team head coach, team manager, Complaints Manager, a named committee member, admins); the under 18s switch adds only physios (Matt's decision card, 8 December 2026: "Physios only, as now"), and is named "Under 18s: also include physios" and works whatever is chosen for adults (Matt, 8 December 2026: "it should just say also include physio")
- Superseded: adults' flags went to their physios, the Child Safety Officer, or both, and "Include under 18s" added physios only while adults' flags went to physios (1 December 2026, #365), replaced by a pick of seven roles and "Under 18s: also include physios" (8 December 2026)
- Code: `db:wellbeing_flags`, `db:wellbeing_flag_routes`, `db:wellbeing_flag_people`, `db:gets_wellbeing_flags_of`, `db:admin_set_wellbeing_flags`, `db:admin_set_wellbeing_flag_routes`, `db:wellbeing_flag_committee_choices`, `db:athlete_team_staff_ids`, `src/lib/wellbeing-flags.ts`, `src/app/admin/club/options.tsx`
- Tests: `supabase/tests/wellbeing-flags.sql::the flags never return answers or notes`, `supabase/tests/wellbeing-flag-routes.sql::by default under 18s go to the Child Safety Officer and adults to their physios`, `supabase/tests/wellbeing-flag-routes.sql::an adult no physio looks after goes to the officer`, `supabase/tests/wellbeing-flag-roles.sql::the head coach of the athlete`, `supabase/tests/wellbeing-flag-roles.sql::with Include under 18s, the manager still never gets a child`, `supabase/tests/wellbeing-flag-roles.sql::with Include under 18s, the committee member still never gets a child`, `supabase/tests/wellbeing-flag-roles.sql::every new role and the tick: the head coach does not get a child`, `supabase/tests/wellbeing-flag-roles.sql::every new role and the tick: an admin does not`, `supabase/tests/wellbeing-flag-roles.sql::a named committee member with no check gets nothing`, `supabase/tests/wellbeing-flag-roles.sql::a head coach who is the child`, `supabase/tests/wellbeing-flag-roles.sql::an admin who plays does not get their own flags`, `supabase/tests/parents-own-child.sql::helper is closed: wellbeing_flag_people`, `src/lib/__tests__/wellbeing-flags.test.ts`, `src/__tests__/admin-club-settings.test.tsx::starts with adults to their physios and under 18s not included`, `src/__tests__/admin-club-settings.test.tsx::a committee member is saved once the admin names one`
- Guide: [Wellbeing flags](../user-guide.md#wellbeing-flags)
- Manual: `wellbeing-flags`

### SG-12 Training load patterns go to the Child Safety Officer
Patterns across a squad's training load (a child over their hours-for-age for two weeks running, flags alongside low check-ins, flags not followed up) go to the Child Safety Officer, not to coaches or parents.
- Decided: Matt, 29 October 2026 (#194)
- Code: `db:load_patterns`, `db:load_pattern_alerts`
- Tests: `supabase/tests/load-monitoring.sql::hours over age 2 weeks running`, `supabase/tests/load-monitoring.sql::members can call the patterns`
- Guide: [Training load patterns](../user-guide.md#training-load-patterns)
- Manual: `training-load-patterns`

### SG-13 Every block in a chat group is followed up
Every block in a chat group (MSG-11) goes to a block register for admins and the Child Safety Officer to follow up. Admins see every block; an officer sees the blocks they aren't part of. The register never carries a post.
- Decided: Matt, 25 November 2026 (#301)
- Code: `db:chat_block_register`, `db:follow_up_chat_block`, `db:chat_blocks_waiting`
- Tests: `supabase/tests/chat-blocks.sql::Alex the admin sees every block`, `supabase/tests/chat-blocks.sql::the register never carries a post`, `supabase/tests/chat-blocks.sql::with every block followed up, nothing waits`, `src/__tests__/chat-blocks-screens.test.tsx`
- Guide: [Blocks in chat groups](../user-guide.md#blocks-in-chat-groups)
- Manual: `chat-blocks-register`

### SG-14 Safeguarding leads Today for those who handle it
An admin's or post holder's Today leads with Safeguarding: the counts, any new concern, then the register. Members who handle no concerns have no Safeguarding panel. Post holders' titles show on their home.
- Decided: Matt, 25 November 2026, HQ redesign item 10 (#306); titles #265
- Code: `src/components/safeguarding.tsx`
- Tests: `e2e/specs/safeguarding-panel.spec.ts`, `src/__tests__/safeguarding-panel.test.tsx`
- Guide: [Today](../user-guide.md#today)
- Manual: `child-safety`

### SG-15 The governing body's phone number is checked
The safeguarding phone numbers a club saves (such as the governing body's) are checked as Australian mobiles, landlines with area codes, 1800, 1300 and 13 numbers, or overseas numbers with +, and spaced consistently. Old bad values are flagged, not changed.
- Decided: Matt, 24 November 2026 (#300)
- Code: `db:is_phone_number`, `src/lib/phone.ts`
- Tests: `supabase/tests/safeguarding-phone.sql::1800, 1300 and 13 numbers`, `supabase/tests/safeguarding-phone.sql::an email address is refused`, `src/lib/__tests__/phone.test.ts`
- Guide: [Safeguarding contacts](../user-guide.md#safeguarding-contacts)
