# App design

**Rule prefix:** UI

## Intent

FirstPass HQ is used on the sideline, at training and late at night by volunteers, parents and teenagers, mostly on a phone. Every screen should answer what's next and what needs the member, in plain words, without long scrolling. The club's own look leads inside the app; FirstPass stays in the background. A redesign may change how something looks, never quietly take away something the app could do. These rules come from the HQ redesign Matt approved on 25 November 2026 ("proceed now") and the decisions around it.

## Rules

### UI-1 The tabs
A signed-in, approved member has a row of tabs (down the left side on a tablet): Today for everyone; Calendar when the club uses it; Messages for everyone who gets messages (not guests) when the club uses them; and a button for each hub they have: Team (athletes, coaches, managers, physios), Family (parents and guardians) and Club (committee and admins), in that order, so an admin who coaches has Team and Club side by side and nobody has a switch at the top of a hub. Me has no button in the bar: on Today, a round person icon before the member's name and a chevron after it make the name a button that opens Me, and Me leads back to Today. At most six buttons, which fit the narrowest phone (320pt): a label is 11pt, and shrinks in half points only where the longest (Messages) wouldn't show whole, such as six buttons on a 320pt phone (10pt); no label is ever cut short. Raise a concern is at the top right of every tab. People with one job to do have one screen and no tabs: someone waiting to join, an athlete under 18 waiting for a parent, a temporary helper, someone whose only role is Studio. The app calls these the tabs and Today, never "the home screen".
- Decided: Matt, 25 November 2026, HQ redesign items 1 and 2 (#302); a button for each hub and Me beside the name: Matt, 17 December 2026 ("Can we move ME to be next to my name at the top of home. It doesn't need to be easily accessed from the tabs at the bottom", then "Both together" on the mockup, and the icon before the name: "Do Me option A instead")
- Superseded: "Today and Me for everyone ... Team, Family or Club sharing the fourth place, with a switch at the top for a member who has more than one" (25 November 2026), because a member with two hubs couldn't see the other hub's count, such as requests to join, and needed a tap on the switch to reach it
- Code: `src/app/(tabs)/_layout.tsx`, `src/lib/home-layout.ts`, `src/lib/home.tsx`, `src/components/home/today.tsx`, `src/app/(tabs)/me.tsx`
- Tests: `src/__tests__/home-by-role.test.tsx::has the tabs`, `src/__tests__/home-by-role.test.tsx::more than one hub`, `src/__tests__/home-by-role.test.tsx::Me, beside the name`, `src/lib/__tests__/home-layout.test.ts::tabsFor`, `src/lib/__tests__/home-layout.test.ts::tabLabelSize`, `e2e/specs/tabs.spec.ts::an admin who coaches has Team and Club side by side, even on the narrowest phone`, `e2e/specs/tabs.spec.ts::someone with all three hubs has six buttons, every label whole on the narrowest phone`, `e2e/specs/tabs.spec.ts::a coach moves between Today and their Team hub from the tab bar, and opens Me from their name`, `src/__tests__/home-by-role.test.tsx::keeps one screen with no tab bar, and sees only`, `src/__tests__/home-by-role.test.tsx::a manager who also runs Studio keeps their own tabs`, `src/__tests__/home-by-role.test.tsx::counts on the tabs`
- Guide: [The tabs](../user-guide.md#the-tabs)
- Manual: `the-tabs`

### UI-2 Today answers what's next and what needs you
Today is where the app opens. From the top: the club's logo, the date and Raise a concern; then, for those who handle it, safeguarding work (SG-14); what's next on the calendar, with Take attendance under it on the day for whoever takes the register; and what needs the member. Can't make it is on the session's own page, one tap from Next up, and never on Today. A parent confirming who they are comes before everything.
- Decided: Matt, 25 November 2026 (#302, #306); no Can't make it on Today, Matt, 23 December 2026, UX review thread ("Remove the "can't go" from the Home Screen for athletes and parents")
- Superseded: Can't make it was a button under Next up and the game day card for athletes, and one for each child for parents (25 November 2026)
- Code: `src/app/(tabs)/index.tsx`, `src/lib/today.ts`
- Tests: `src/__tests__/home-by-role.test.tsx::Today: Raise a concern at the top, then what is next, then what needs you`, `src/__tests__/today-screen.test.tsx::a parent confirming who they are comes before everything`, `src/__tests__/today-screen.test.tsx::safeguarding work comes before the calendar`, `src/__tests__/today-screen.test.tsx::Take attendance opens the register for that team and session`, `src/__tests__/game-day-card.test.tsx::has no buttons under it for an athlete: Can’t make it is on the game’s own page`
- Guide: [Today](../user-guide.md#today)
- Manual: `today`

### UI-3 Short screens
Matt dislikes long scrolling screens. A screen leads with its summary, folds groups that aren't needed at once, and puts a long record in tabs. Before a pull request that changes a screen, check it at full height on the narrowest phone.
- Decided: Matt, 23 November 2026, during selection assessments (#284)
- Code: `src/components/list-detail.tsx`, `src/lib/club-areas.ts`, `src/lib/member-tabs.ts`
- Tests: `src/__tests__/club-hub.test.tsx::is five areas, each closed and saying what is inside`, `e2e/specs/member-tabs.spec.ts::on the narrowest phone a child’s five tabs all show at once`
- Guide: [The tabs](../user-guide.md#the-tabs)
- Manual: `the-tabs`

### UI-4 Status is never in the club's colour
A club's colour can be anything, including red or green, so it is used only for links, buttons and codes, never to say how something stands. Status uses `StatusLine`: a mark in the text colour with bold words when it needs the member, a green tick when done, and nothing when quiet. A test lists every place the club's colour may colour text.
- Decided: Matt, 25 November 2026, HQ redesign item 6 (#303) and the closing sweep (#308)
- Code: `src/components/status-line.tsx`
- Tests: `src/__tests__/club-colour-text.test.ts::is only the links, buttons and codes listed here, never a status`, `src/components/__tests__/status-line.test.tsx::is never the club’s colour when %s`, `src/components/__tests__/status-line.test.tsx::that is done has a green tick and green words`
- Guide: [The tabs](../user-guide.md#the-tabs)
- Manual: `the-tabs`

### UI-5 No FirstPass logo inside the app
The FirstPass HQ logo appears only as the app icon and on the opening screen. Inside the app, the club's logo leads; no screen has a FirstPass footer. The app's version and build show in small print at the foot of the opening screen, sign-in and Me, so a member can say which build they have.
- Decided: Matt, 26 November 2026 (#305); version and build 20 November 2026 (#266)
- Code: `src/components/app-version.tsx`, `src/lib/app-version.ts`, `docs/branding/1p-hq-mark/README.md`
- Tests: `src/__tests__/home-by-role.test.tsx::has no FirstPass logo on any tab, and the app’s version and build at the foot of Me only`, `src/__tests__/sign-in-screens.test.tsx::shows the app’s version and build at the foot, and no FirstPass logo`, `src/__tests__/join-request-screen.test.tsx::has no FirstPass logo at its foot`, `src/components/__tests__/app-version.test.tsx::shows each line in small print`
- Guide: [The tabs](../user-guide.md#the-tabs)
- Manual: `the-tabs`

### UI-6 A redesign never loses a feature
Everything the app could do before the redesign is still in it: every screen keeps its address, something still opens every place a link or button went, and every database function, table and edge function is still used. The list of what the app had is kept in the repository and checked on every push; removing something on it is a decision for Matt, recorded in the spec for its area.
- Decided: Matt, 26 November 2026 (#310 audit: "nothing lost in the redesign")
- Code: `src/__tests__/data/before-redesign.json`
- Tests: `src/__tests__/features-retained.test.ts::everything the app had before the redesign is still in it`, `src/__tests__/features-retained.test.ts::every screen still has its address`, `src/__tests__/features-retained.test.ts::every database function is still called`
- Guide: [The tabs](../user-guide.md#the-tabs)
- Manual: `the-tabs`

### UI-7 Phones and tablets
HQ runs on iPads and Android tablets as well as phones. iPhones stay upright; tablets turn. Wide screens use the room rather than stretch: two columns side by side on a tablet on its side, cards two or three a row, and lists with the chosen item open beside them. Everything works the same on every size.
- Decided: Matt, 23 November 2026 (#285); lists with the item beside them 26 November 2026, redesign item 13 (#308)
- Code: `src/components/columns.tsx`, `src/components/list-detail.tsx`, `src/hooks/use-layout.ts`, `app.json::supportsTablet`
- Tests: `src/components/__tests__/columns.test.tsx::sits side by side on an iPad on its side, first on the left`, `src/components/__tests__/columns.test.tsx::stays one column at phone width`, `src/components/__tests__/list-detail.test.tsx::opens the chosen item beside the list, without leaving the list`, `src/__tests__/tablet-layout.test.tsx::on an iPad on its side, puts what is next on the left and what needs you on the right`, `src/hooks/__tests__/use-layout.test.ts::keeps every phone below the tablet width and every iPad at or above it`
- Guide: [The tabs](../user-guide.md#the-tabs)
- Manual: `tablet`

### UI-8 The admin's Club tab
An admin's Club tab is five areas, each closed and saying what is inside: People, Safety and conduct, Season, Reports and registers, and Club setup. An area with work waiting counts it. A search finds a setting by what it does, a card, or a member by name or email. Everything, A to Z opens the whole Administration menu, sorted alphabetically. A committee member's Club tab has only what they are given. A club without squads says Teams.
- Decided: Matt, 25 November 2026, redesign item 7 (#304); A to Z 19 November 2026 (#239)
- Code: `src/lib/club-areas.ts`, `src/lib/admin-menu.ts`, `src/app/(tabs)/club.tsx`
- Tests: `e2e/specs/club.spec.ts::an admin opens an area, then finds a setting and a member from the search`, `src/__tests__/club-hub.test.tsx::finds a setting by what it does, in place of the areas`, `src/__tests__/club-hub.test.tsx::has areas for what they are given, and none of the admin’s`, `src/lib/__tests__/club-areas.test.ts::whatever the switches and cards, everything given is in one area, once, and nothing else is`, `src/__tests__/administration-by-feature.test.tsx::shows the tiles alphabetically with every feature on`, `src/__tests__/administration-by-feature.test.tsx::calls them Teams in a club without squads`
- Guide: [The tabs](../user-guide.md#the-tabs)
- Manual: `hubs`, `admin-home`

### UI-9 A member's page in tabs
An admin opens a member on one page with tabs, starting at Overview, which says what needs attention; each line opens the tab where it is sorted out. A tab shows only when it has something to hold. Changes on several tabs are saved together from Overview. On the narrowest phone a child's five tabs all fit.
- Decided: Matt, 26 November 2026, redesign item 12 (#308)
- Code: `src/lib/member-tabs.ts`, `src/app/admin/[id].tsx`
- Tests: `e2e/specs/member-tabs.spec.ts::an admin changes a role on one tab, looks at another, and saves both from Overview`, `e2e/specs/member-tabs.spec.ts::Overview says what needs attention, and a line opens the tab where it is sorted out`, `src/__tests__/member-tabs.test.tsx::an admin on their own page has no tab that would be empty`, `src/__tests__/member-tabs.test.tsx::a tab appears when a role chosen on Roles gives it something to hold`
- Guide: [Changing or removing members](../user-guide.md#changing-or-removing-members)
- Manual: `member-page`

### UI-10 A job with several parts is short steps
A form with several parts that people found unclear is a few short screens, each saying what it means, ending with one that reads everything back; nothing is saved until the last step. So far: checking a card and recording a Screening Unit notice (#346), choosing which check rule applies (#349), asking to join (#347) and setting up a new award (#353). A longer job that runs over days shows its steps, where it is up to and whose turn it is: a clearance to play (#352), a new club's setup list (#351) and the change-over to a new season (#354).
- Decided: Matt, 1 December 2026 (#346 to #354), from admins' feedback that validating a check wasn't clear
- Code: `src/lib/join-steps.ts`, `src/lib/award-steps.ts`, `src/lib/clearance-steps.ts`, `src/lib/season-steps.ts`, `src/lib/screening-choice.ts`
- Tests: `src/__tests__/wwcc-check-screen.test.tsx::the button opens the steps, and the page shows the check when they’re done`, `src/__tests__/admin-awards-screens.test.tsx::opens on the first of six steps, with nothing but the award itself`, `src/__tests__/injuries-screens.test.tsx::lists the four steps in order`, `src/__tests__/club-setup-screen.test.tsx::lists the eight steps in order, none done, with the first marked as next`, `src/lib/__tests__/join-steps.test.ts`
- Guide: [Checking a card](../user-guide.md#checking-a-card)
- Manual: `wwcc`

### UI-11 The admin's Members list filters, and opens work at the action
An admin's Members list has Filters folded away just above the Members list, so the screen stays short (UI-3); closed, the fold says which filters are on. The filters narrow only the Members list, never the work above it (Needs checking, Waiting for approval, Parents asking to be linked): by role (any role a member holds, offering only roles members hold), current squad or team or none, under 18 or 18 and over (no date of birth counts as an adult unless marked under 18, as everywhere else), and checks and app (Needs checking, check expires soon, check expired or missing for those who need one, won't use the app). Chips in one group widen the list; groups together narrow it. The list then says how many of how many show. Tapping someone under Needs checking opens their page at the most pressing to-do they're behind, as the to-do on Today would; a join request opens at its approval; anything else opens on Overview.
- Decided: Matt, 4 December 2026, project thread "Add filters to the admin members list" ("Add filters (hidden in an accordion) to the members list for admins", "And allow click through on the actions at the top")
- Code: `src/lib/member-filters.ts`, `src/lib/member-todos.ts::firstMemberTodo`, `src/app/admin/index.tsx`
- Tests: `src/lib/__tests__/member-filters.test.ts`, `src/lib/__tests__/member-todos.test.ts::opens a member under Needs checking at the most pressing to-do they are behind`, `src/__tests__/admin-members-list.test.tsx::start folded, saying none are on, so the list stays short`, `src/__tests__/admin-members-list.test.tsx::narrow the Members list by role, saying how many of how many show`, `src/__tests__/admin-members-list.test.tsx::opens someone under Needs checking at what needs doing, as the to-do on Today would`, `src/__tests__/admin-members-list.test.tsx::opens a join request at its approval`
- Guide: [Approving members](../user-guide.md#approving-members)
- Manual: `approving-members`

### UI-12 No snatching: the person stays in control
The app never moves where a screen is scrolled to, what is focused or which view shows unless the person has just done something that asks for it: tapping a day in the week strip, pressing **Today**, tapping a to-do that opens its page at the job, tapping a field (it rises above the keyboard), sending a chat post or tapping **Go to the newest post**. Loading, refreshing, a timer or content changing size never moves them. Content that gets shorter keeps its space instead (Month keeps a busier day's space when a quieter day is chosen, until **Today**), and a page that scrolls to a job while it loads stops the moment the person scrolls. The only exception is putting content back in view when a screen would otherwise show nothing but empty space past its end.
- Decided: Matt, 17 December 2026, thread "Fix calendar scroll snapping back" ("The calendar (month view) snaps back when you change days after scrolling down to vote am the events on a busy day. This is bad UX." then "Make this a rule. No snatching. Keep the user in control")
- Code: `src/components/keep-height.tsx`, `src/app/(tabs)/calendar.tsx`, `src/components/focus-anchor.tsx`, `src/components/screen.tsx::useLastDrag`
- Tests: `src/__tests__/no-snatching.test.ts`, `src/__tests__/calendar-screens.test.tsx::keeps a busier day’s space when a quieter day is chosen, so the screen stays where it was scrolled`, `src/components/__tests__/focus-anchor.test.tsx::stops following the moment the person scrolls themselves (UI-12, no snatching)`
- Guide: [Calendar](../user-guide.md#calendar)
- Manual: `calendar`

### UI-13 An emoji as your picture
A member with no picture has a round circle with their initials (first and last name) before their name on Today and Me, and beside their name in Messages and chat groups. A member picks one emoji from a set list of 104 (animals, sport, nature, transport and a few things; never a face, person, hand, flag or skin tone) as their picture, under **Your picture** in Me; a tap saves it, and **Take my picture away** goes back to the initials. The emoji shows in place of the initials circle, bigger and with no circle round it, filling the circle's space, to people who already get their messages, and nowhere else. No photos, uploads or text, and tapping someone's picture opens nothing. Members 18 and over always may pick one; members under 18 only while an admin has turned on **Emoji pictures for under 18s** in Club features, which starts off (parents and guardians are adults). Turning it off hides every child's picture at once and deletes none; anyone can take theirs away at any time. The database keeps the list and the rule, whatever the app sends.
- Decided: Matt, 19 December 2026, thread "Bigger emoji avatars, initials default" ("Allow the avatar to be bigger without the circle if it is an emoji. Default to a circle with the members initials (first and last name).", then "Can we add some more emojis?" and "Add some transport ones and more nature to get it over 100": 104 in all; the club's logo as a choice was asked for, then dropped: "Remove the club logo from the choices"), assessment section 2 "Emoji pictures" redone
- Decided: Matt, 17 December 2026, thread "Check Club and Team tabs for admins" ("Allow generic emojis for members to use as a profile pic", then "Everyone, admin switch for kids"), assessment section 2 "Emoji pictures"
- Superseded: the emoji drawn inside the round circle, the plain person icon when a member has none, and a list of 40 (17 December 2026), replaced 19 December 2026 by the emoji bigger with no circle, initials by default, and a list of 104
- Code: `db:set_my_picture_emoji`, `db:member_picture_emojis`, `db:picture_emoji_allowed`, `db:picture_emoji_choices`, `src/lib/picture-emoji.ts`, `src/components/picture-circle.tsx`, `src/components/picture-circle.tsx::BarePicture`, `src/app/my-picture.tsx`, `src/components/messages/parts.tsx::Monogram`
- Tests: `supabase/tests/picture-emoji.sql::Casey can''t pick one off the list`, `supabase/tests/picture-emoji.sql::with the switch never set, Jordan (14) can''t pick one`, `supabase/tests/picture-emoji.sql::switch on: Jordan picks the dolphin`, `supabase/tests/picture-emoji.sql::switch off: Jordan''s is hidden from Casey`, `supabase/tests/picture-emoji.sql::but nothing is deleted`, `supabase/tests/picture-emoji.sql::Jordan can take theirs away while the switch is off`, `supabase/tests/picture-emoji.sql::someone waiting to join can''t pick one`, `supabase/tests/picture-emoji.sql::members can''t write the column directly`, `src/lib/__tests__/picture-emoji.test.ts`, `src/__tests__/home-by-role.test.tsx::emoji pictures`, `src/__tests__/account-screens.test.tsx::your picture`, `src/__tests__/messages-screens.test.tsx::senders’ emoji pictures`, `supabase/tests/picture-emoji.sql::Alex the admin picks the unicorn, one of the newer 40`, `src/__tests__/home-by-role.test.tsx::an emoji shows bigger, with no circle round it`, `src/__tests__/home-by-role.test.tsx::an adult with none has a circle with their initials, and Your picture to pick one`
- Guide: [Your picture](../user-guide.md#your-picture)
- Manual: `your-picture`

### UI-14 A member's own team and season cards sit in Team
An athlete's **My attendance**, **Injuries** and **Community hours** cards are in the Team tab, with their squad or team, not in Me; so are a coach's or manager's own community hours where the club gives them hours (CH-22), and the member's own **Season KPIs** and **Awards** for anyone with a Team tab. **Awards** shows only while a vote or nomination is open to the member (the database lists none otherwise) and goes when it closes. Daily check-in, Surveys to answer, Integrity training and Selection stay in Me: the first three also come as to-dos, and Selection is for Matt to revisit. In Team an athlete's cards are ordinary cards, and the readiness tiles (check-ins, attendance and injuries leading with a number) are only for coaches, managers and physios. Someone who plays and coaches has each card once, in Team. Only a member with no Team tab keeps these in Me: an admin given hours with no squad or team keeps Community hours there, and a committee member who votes keeps Awards and their own Season KPIs there. A parent finds the same for a child on the child's own page under Family: **Attendance**, **Injuries** and, after Injuries, **Community hours** with where the child stands and how many logs were sent back, for a child the database lists as theirs and only while the club uses Community hours; the Family tab keeps its Community hours card too. Who may see each card, and what it opens, doesn't change.
- Decided: Matt, 18 December 2026, thread "Move Community hours to Team tab" ("Move Community hours for athletes, coaches and managers from ME to Team", "Same with attendance", "And injuries", "Move awards and season kpis", "Only show awards while voting is open", "The selections probably should be in team. But for now leave it inside ME"; and the child's page: "I assume this should also be reflected in the Guardians view under family -> child")
- Code: `src/lib/home-layout.ts::myAttendance`, `src/lib/home-layout.ts::injuries`, `src/lib/home-layout.ts::communityHours`, `src/lib/home-layout.ts::awards`, `src/lib/home-layout.ts::kpis`, `src/lib/home.tsx::awards`, `src/components/home/hub-screen.tsx`, `src/lib/children.ts::childLinks`, `src/app/child/[id].tsx`
- Tests: `src/lib/__tests__/home-layout.test.ts::placesFor`, `src/lib/__tests__/children.test.ts::community hours, as an athlete has theirs in Team`, `src/__tests__/home-by-role.test.tsx::community hours on a child’s page`, `src/__tests__/home-by-role.test.tsx::has no Awards card in Team or Me while no vote or nomination is open to them`, `src/__tests__/home-by-role.test.tsx::awards off hides the Awards card and vote even with a vote open`, `src/__tests__/home-by-role.test.tsx::Season KPIs stay hidden until an admin turns them on`, `src/__tests__/home-by-role.test.tsx::an athlete’s Team: their attendance and injuries as cards, no readiness tiles, then their squads`, `src/__tests__/home-by-role.test.tsx::an athlete’s Me: details, check-in, tasks, safety, then account`, `src/__tests__/home-by-role.test.tsx::community hours, with the squad or team`
- Guide: [Team, Family and Club](../user-guide.md#team-family-and-club), [Me](../user-guide.md#me)
- Manual: `the-tabs`

### UI-15 What can be typed in or tapped shows its edge
Every field, plain button and unselected chip has a thin line round it that stands out at least 3 to 1 from both the page and a card, in any club's colours, so a box can be told from what it sits on. The line is worked out from the club's background and text colours, never its hero colour. A contact already filled in folds to one line with **Change**; a blank or wrong one opens.
- Decided: Matt, 22 December 2026, UX review item 2 ("Build all 16")
- Code: `src/constants/theme.ts::makeColors`, `src/components/ui.tsx`, `src/app/medical/[id].tsx`
- Tests: `src/constants/__tests__/status-colours.test.ts::shows on the page and inside a card in any club’s colours`, `src/__tests__/medical-screens.test.tsx::folds a contact already filled in to one line, and Change shows its fields`, `src/__tests__/medical-screens.test.tsx::a contact saved without a phone number that works starts open, so it can be put right`
- Guide: [Team, Family and Club](../user-guide.md#team-family-and-club)
- Manual: `the-tabs`

### UI-16 A long form's main button stays in reach
Where a form is longer than the screen, its main button sits in a bar under what scrolls, with any error above it. While the keyboard is up the bar goes to the end of what scrolls, so it never covers the field being typed in. A question the button raises (which weeks of a repeating event to change) opens in the same bar. Parts of a form most people leave as they are fold, with what they're set to under their name: a survey's results and dates, a session plan's files and sharing. A form whose button needs a warning read first keeps the button after the warning (a chat group with under 18s). So far: taking and changing attendance, the full daily check-in, medical and emergency details, raising a concern, a new survey, a session plan, an observation, an event, a KPI or OKR, a tour, a volunteer opportunity, an award, a training course, a new message, a parent's consent and Record keeping.
- Decided: Matt, 22 December 2026, UX review items 3, 5, 7 and 10 ("Build all 16")
- Code: `src/components/screen.tsx::Screen`, `src/components/form-section.tsx::FormSection`
- Tests: `src/components/__tests__/screen-footer.test.tsx`, `src/__tests__/survey-new-screen.test.tsx::says what they’re set to without opening them`, `src/__tests__/session-plans-screens.test.tsx::says what a new plan is set to without opening them`
- Guide: [Taking attendance](../user-guide.md#taking-attendance)
- Manual: `taking-attendance`

### UI-17 One set of heading sizes, and one card for related rows
Words on a screen come in clear steps: 32 for the screen's or person's own name, 20 for each part of the screen (`section`), 16 for the name of a card or a row (`cardTitle`), and 14 for a field's label and everything under a name. Every section is a heading to a screen reader, so someone can jump between the parts of a screen. Things of one kind that each open something sit in one card with a thin line between them and a chevron on each, not a card each: so far Members, Reports, the registers, code of conduct, awards, award results, season KPIs, tests, surveys, medical details for a team, integrity training's links, and the check-in lists. A card that asks for something, or carries more than a name and a few lines (an injury, a flagged athlete), stays a card of its own.
- Decided: Matt, 22 December 2026, UX review item 4 ("Build all 16")
- Code: `src/components/themed-text.tsx::ThemedText`, `src/components/row-group.tsx::RowGroup`, `src/components/ui.tsx::PressableCard`
- Tests: `src/components/__tests__/row-group.test.tsx::a section is 20 and a heading for a screen reader`, `src/components/__tests__/row-group.test.tsx::draws a line between rows, never above the first`, `src/components/__tests__/row-group.test.tsx::each row still opens its own thing`
- Guide: [Team, Family and Club](../user-guide.md#team-family-and-club)
- Manual: `the-tabs`

### UI-18 A child's card in Family says how they're going
Each child's card leads with the child: what's next on the calendar for their own squads and teams or the whole club, their sessions in the last four weeks, how many of the last 7 days they checked in, and that they have no current injury. Under those come only the things that need the parent: a consent still to give, a current injury, medical details, changes since they last looked. Consent already chosen is on the child's page, not the card. The check-in line is a count of days and never says a day was low: parents read the answers on the child's page, and aren't sent wellbeing flags. A line is left out when it has nothing to say or couldn't be read, so the card never says "none" of something it doesn't know. With several children, or a parent who also coaches, each group's people say which child is in it, so one child's session never shows on another's card. A parent whose child is in no squad or team has no **My squads and teams**, rather than being told they are not in one.
- Decided: Matt, 22 December 2026, UX review item 6 ("Build all 16")
- Superseded: the card led with where consent stands ("Check-ins: yes · Injuries: yes")
- Code: `src/lib/children.ts::childWeekLines`, `src/lib/children.ts::childStatus`, `src/lib/use-children-week.ts`, `src/lib/today.ts::nextForAthlete`, `src/components/home/child-links.tsx::ChildCard`
- Tests: `src/__tests__/family-tab.test.tsx`, `src/lib/__tests__/children.test.ts::how a child is going, on their card`, `src/lib/__tests__/today.test.ts::what’s next for a parent’s child`
- Guide: [Your children in the Family tab](../user-guide.md#your-children-in-the-family-tab)
- Manual: `the-tabs`

### UI-19 One way to choose a date
Every form chooses a date with the same field. Closed, it says the day ("Today, Tue 22 Dec 2026"), or what it means to have none ("Not sure yet", "No due date"). A tap opens, under it, the quick choices that form has (Today, Yesterday, 2 weeks) and a month calendar; choosing either closes it. Days outside what the form allows are greyed out, so a date that can't be right (an injury after today, a last day before the first) can't be chosen, and a quick choice outside the limits isn't offered. Where the date can be left out, a link under the calendar does it. An event's calendar keeps its dots under days the squad or team already has something on. Only two kinds of date are typed (DD/MM/YYYY), because it is quicker: a date of birth and the expiry printed on a card.
- Decided: Matt, 22 December 2026, UX review item 8 ("Build all 16"), including raising a concern
- Superseded: four ways in different forms: arrows a day at a time, a week strip, a month calendar always open, and dates typed as DD/MM/YYYY (raising a concern, a temporary helper's days, a lodged check, Screening Unit notices, an exemption's first day)
- Code: `src/components/date-field.tsx::DateField`, `src/components/month-grid.tsx::MonthGrid`
- Tests: `src/__tests__/date-field.test.tsx`, `src/__tests__/date-field.test.tsx::is typed only for a date of birth or a card’s expiry`, `src/__tests__/concerns-screens.test.tsx::sends no day when they’re not sure, even after choosing one`, `src/__tests__/team-events-screens.test.tsx::picks the day from a month calendar, up to a year ahead`
- Guide: [Choosing a date](../user-guide.md#choosing-a-date)
- Manual: `the-tabs`

### UI-20 A page of settings is a list of rows, each with what it's set to
A page with many settings shows one row for each: its name and what it's set to now, with a line under the name when it needs a look (a keep period that isn't the recommended one, someone in a safeguarding post who can't act, injuries nobody on the committee sees). A tap opens the row in place, with what the setting does and its choices; a chevron pointing down says so, and one pointing right says the row opens a screen of its own. Rows open and close only when the person taps them, and a row never moves to another list while the page is open. A row says nothing for its value until the page has read what's set. What a setting does, and every warning and choice, is all still there one tap away. So far: Club features, Record keeping and Safeguarding. Renaming and removing a squad or team is on its own page, not beside every name in the list.
- Decided: Matt, 22 December 2026, UX review item 10 ("Build all 16")
- Superseded: every setting open at once with its explanation and choices, and **Rename** and **Remove** under every squad and team in the list
- Code: `src/components/setting-row.tsx::SettingRow`, `src/app/admin/club/features.tsx`, `src/components/record-retention.tsx::RecordRetention`, `src/app/admin/safeguarding.tsx`, `src/components/group-actions.tsx::GroupActions`
- Tests: `src/__tests__/setting-row.test.tsx`, `src/__tests__/admin-club-settings.test.tsx::shows each feature with who sees it, and its switch only once its row is opened`, `src/__tests__/admin-club-settings.test.tsx::keeps a feature where it is when it’s switched, so it stays under the admin’s finger`, `src/__tests__/admin-safeguarding-screens.test.tsx::Safeguarding as rows`, `src/__tests__/admin-groups-screens.test.tsx::renaming and removing a squad or team`
- Guide: [Club features](../user-guide.md#club-features)
- Manual: `club-features`

### UI-21 Celebration cards on Today, swiped through with the game day card
On Christmas Day, New Year's Eve, New Year's Day and birthdays, Today has a card above Next up, drawn like the game day card (GAME-9) with the day's own colours. It says Merry Christmas on the 25th only, counts down the hours to midnight on New Year's Eve, and says Happy New Year on 1 January. Nothing counts down in the days before. A birthday card shows on the day only, to the member whose birthday it is and, for a child under 18, to their own verified parents and guardians, by first name. Nobody else is told whose birthday it is, admins and coaches included; no card gives a date of birth or an age, and the database gives a parent's app the first name only. Someone born on 29 February has it on 1 March in other years. Every day is the club's day (CLUB-6). The cards can't be tapped, liked, answered or shared, and send no notifications.
With more than one card (the game day card included) they sit side by side to swipe: the game day card first, then birthdays, then Christmas or New Year, with the edge of the next one showing and a dot for each to tap. They move only when the person swipes or taps a dot (UI-12), never on a timer; the row is as tall as its tallest card, and it waits until it knows which cards there are, so nothing slides in before the one being read. The game day card still takes Next up's place; the others never do. **Celebration cards** is off until an admin turns it on in Club features, and can be on for pilot teams only.
- Decided: Matt, 23 December 2026, thread "Add Christmas, New Year, birthday tiles" ("Add Christmas, new year and birthday tiles. Like the pre game hype tiles. If there is more than one hype event have them in a carousel type swipe card layout."). Then on the first version: "Remove the Christmas countdown. Just Christmas Day. NYE and New Year Day is good. Love happy birthday." Starting off was chosen in the build and put to Matt in its pull request
- Code: `src/lib/celebrations.ts`, `src/components/home/celebration-card.tsx`, `src/components/swipe-cards.tsx`, `src/app/(tabs)/index.tsx::celebrationsOn`, `db:my_childrens_birthdays`
- Tests: `src/lib/__tests__/celebrations.test.ts`, `src/__tests__/celebration-cards.test.tsx::shows one card on its own on Christmas Day, with no dots, and Next up under it`, `src/__tests__/celebration-cards.test.tsx::is off until an admin turns it on, and then asks nothing`, `src/__tests__/celebration-cards.test.tsx::sees their own on the day, and asks about nobody else’s`, `src/__tests__/celebration-cards.test.tsx::swipes through the game day card, then the birthday, then Christmas, with a dot for each`, `src/__tests__/celebration-cards.test.tsx::never moves on its own (UI-12)`, `src/__tests__/celebration-cards.test.tsx::waits for the game day card, so no card slides in before the one being read`, `supabase/tests/celebration-birthdays.sql::off by default: Jordan''s parent is told nothing`, `supabase/tests/celebration-birthdays.sql::switch on: Jordan''s parent is told, by first name`, `supabase/tests/celebration-birthdays.sql::Jordan''s coach is told nothing`, `supabase/tests/celebration-birthdays.sql::nor an admin`, `supabase/tests/celebration-birthdays.sql::an unverified parent is told nothing`, `supabase/tests/celebration-birthdays.sql::it gives an id and a first name, never a date`
- Guide: [Celebration cards](../user-guide.md#celebration-cards)
- Manual: `celebration-cards`

### UI-24 Me is a short list of rows, with one row for Help
**Me** lists the member's own things as plain rows, each a name with a short status beside it when there is one (such as **Daily check-in**, "Not done yet"), then one card on who to call about a child's safety, then **Help**, **My account**, **Switch club** and **Sign out**. The safety card is always open: 000, the club's safeguarding contacts and the helplines, each number a tap to call, ending with **Raise a concern with the club**, and what to do when a child is in danger is said once. **Raise a concern** stays at the top of Me as on every tab (SG-4). **Help** opens a screen of its own with everything it had in Me: the video tutorials first (DOC-10), the guide for each role (DOC-6) and, for adults only, the AI-ready copies.
- Decided: Matt, 22 December 2026, UX review item 14 ("Build all 16")
- Superseded: until 22 December 2026, a card with a line of explanation for each thing in Me, under Safety, Help and Account headings, with every guide and the AI assistant tip in Me itself
- Code: `src/app/(tabs)/me.tsx`, `src/app/help.tsx`, `src/components/home/feature-card.tsx::FeatureCard`, `src/components/safeguarding.tsx::SafeguardingContactsCard`
- Tests: `src/__tests__/home-by-role.test.tsx::an athlete’s Me: details, check-in, tasks, safety, then account`, `src/__tests__/home-states.test.tsx::raises a concern from the safety card, under who to talk to`, `src/__tests__/home-states.test.tsx::opens Help from one row`, `src/components/__tests__/safeguarding-contacts-card.test.tsx::says what to do in danger once, and calls 000 from it`, `src/__tests__/guide-links.test.tsx::is not offered the AI assistant tip, being under 18`
- Guide: [Me](../user-guide.md#me), [The user guides](../user-guide.md#the-user-guides)
- Manual: `the-tabs`

### UI-22 The same arrow means the same thing, and marks come from one icon set
Every card or row that opens something has an arrow at its right: pointing right when it opens a screen, down when it opens more under it and up when that is open. One that does something else, such as Back or bringing an athlete in, has none. A report's number tile has none either: one line under the tiles says to tap them (REG-9). Arrows, files and folds use the app's own icons, never an emoji or a typed character, so they look the same on every phone. A button repeated down a list, such as **+** beside each athlete in a selection round, is outlined, so the names lead. Deleting something for good is red from its first button, sits last and apart, and still asks once more.
- Decided: Matt, 22 December 2026, UX review item 15 ("Build all 16")
- Superseded: until 22 December 2026, arrows only on cards grouped as rows, typed arrows on folds and date pickers, emoji beside files, a filled **+** in the club's colour and **Delete member** drawn like any other button
- Code: `src/components/ui.tsx::PressableCard`, `src/components/ui.tsx::ConfirmDelete`, `src/components/file-name.tsx::FileName`, `src/components/icon.tsx`, `src/app/assessments/round.tsx`
- Tests: `src/__tests__/icons-and-arrows.test.tsx::no screen types an arrow or uses an emoji for a file`, `src/__tests__/icons-and-arrows.test.tsx::a card that opens nothing has no arrow`, `src/__tests__/icons-and-arrows.test.tsx::a red delete still asks once more before doing anything`
- Guide: [A member's page](../user-guide.md#a-members-page)
- Manual: `member-page`
