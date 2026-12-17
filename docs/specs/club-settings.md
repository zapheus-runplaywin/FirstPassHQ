# Club settings

**Rule prefix:** CLUB

## Intent

Every club runs differently, so an admin decides which parts of FirstPass HQ the club uses, how it looks, and how its day is counted. Switches are plain and safe: a feature that is off is off for everyone, turning one off pauses it without losing anything, and settings save the moment they change unless saving could lose records for good. Newer features that change how a club works start off, so nothing new appears in a club until an admin chooses it.

## Rules

### CLUB-1 Features an admin turns on and off
An admin turns each feature on or off under Club features: Messages, Chat groups, Calendar, Squad and team events, Daily check-ins, Training load flags, Injuries, Attendance, Session plans, Surveys, Captains' polls, Awards, Live streams, Game goals, Game day card, Integrity training, Season KPIs, Community hours, Tours, Playing up, Policy and conflict registers, Selection assessments, Milestones, Tests and records, Club records and Emoji pictures for under 18s. Features that change how the club works start off until an admin turns them on (Chat groups, Emoji pictures for under 18s, Squad and team events, Training load flags, Milestones, Tests and records, Club records, Game day card, Season KPIs, Community hours, Tours, Playing up, the registers, Selection assessments); the rest start on. Only switches moved away from their default are stored. A feature that is off is gone for everyone, admins included: its screens, menu items, links and to-dos, and the database refuses it wherever the feature has its own check. The one exception is Video tutorials, which admins always see (DOC-10). A feature that's on can be for everyone or for pilot teams only (TEAM-9). The page lists the switches A to Z by the name the admin sees.
- Decided: Matt, 8 October 2026 (#47); A to Z order (Matt, 12 December 2026); off until turned on: Season KPIs (#131), training load flags (#194), registers (#181), selection assessments (#281), chat groups (#294), squad and team events (#328), milestones (11 December 2026, MILE-1), community hours (11 December 2026, CH-1), tests and records (11 December 2026, FIT-1), club records (12 December 2026, FIT-10), the game day card (11 December 2026, GAME-9), tours (12 December 2026, TOUR-1), playing up (12 December 2026, PLAY-2), video tutorials, which admins keep while it's off (6 December 2026, DOC-10; switch removed 7 December 2026, Matt: "We should always show the appropriate video guides", DOC-10)
- Code: `src/lib/club.tsx::offByDefault`, `src/lib/feature-switches.ts::listedFeatures`, `src/lib/club-settings.ts`, `db:club_profile`, `db:member_features`, `src/app/admin/club`
- Tests: `src/lib/__tests__/club.test.tsx::starts every feature on except chat groups, squad and team events, training load flags, milestones, tests and records, club records, the game day card, Season KPIs, community hours, tours, playing up, the registers, selection assessments and emoji pictures for under 18s`, `src/lib/__tests__/club-settings.test.ts::stores only switches away from their defaults, and squads only when off`, `src/__tests__/route-guards-features.test.tsx::features that are off never open for anyone`, `src/__tests__/administration-by-feature.test.tsx::shows only the tiles no switch controls with every feature off`, `src/__tests__/club-hub.test.tsx::never offers a link the club has switched off`, `src/__tests__/admin-club-settings.test.tsx::lists the feature switches A to Z by name, with Chat groups on its own page`, `src/lib/__tests__/feature-switches.test.ts::sorts by the name the admin sees, ignoring case, and leaves out Chat groups`
- Guide: [Club features](../user-guide.md#club-features)
- Manual: `club-features`

### CLUB-2 Turning a feature off pauses it and loses nothing
Turning a feature off hides it and pauses its work; it never deletes what the club holds. Before Injuries is turned off with injuries open, the admin is told how many are open and waiting for clearance, that they pause, and that the registers keep a note. Turning off Daily check-ins or Live streams tells the admin what happens to parents' consent: given consents are kept (CS-12). Turning a feature back on picks up where it stopped.
- Decided: Matt, 19 November 2026 (#243)
- Code: `src/lib/feature-switches.ts`, `db:feature_on_for`
- Tests: `src/__tests__/admin-club-settings.test.tsx::warns before Injuries is turned off with injuries open, saying they pause and registers keep the note`, `src/__tests__/admin-club-settings.test.tsx::says what turning Daily check-ins or Live streams off does to parents’ consent`, `src/lib/__tests__/feature-switches.test.ts::names open injuries and clearances waiting, and that they pause`, `src/lib/__tests__/feature-switches.test.ts::tells the admin given consents are kept`, `src/__tests__/admin-club-settings.test.tsx::turning a switched-off feature back on stores nothing for it`
- Guide: [Club features](../user-guide.md#club-features)
- Manual: `club-features`

### CLUB-3 Settings save the moment they change, unless saving could lose something
Switches and single choices save as soon as they change, with no Save button: Club features, Club options, training load flags, the safeguarding switches, Chat groups and reactions, absence reasons and a member's notification switches. Changes save one after another in the order they were made, so a switch flipped twice quickly ends as it was left. A refused change is put back and the page says why. Nothing can be changed until the club's latest settings have loaded. A deliberate Save stays where one press should be a considered act: Record keeping (a shorter keep period removes records for good that night), parents' consent (each change is a kept record tied to a policy version), club captains (choosing a set of people) and forms with several fields (brand, calendars, events, a member's page, awards, injuries).
- Decided: Matt, 1 December 2026 (#356: "Can we just have it save on change?"; #357: "look for other areas where the user would expect to be able to do an action and not have to go an extra step to save")
- Code: `src/lib/save-on-change.ts`, `src/lib/feature-settings.ts`
- Tests: `src/__tests__/admin-club-settings.test.tsx::saves quick changes one after another, ending as the admin left them`, `src/__tests__/admin-club-settings.test.tsx::saves two quick changes one after the other, the second with the first`, `src/__tests__/admin-club-settings.test.tsx::can’t change squads while the club’s settings are still loading`, `src/__tests__/admin-club-settings.test.tsx::a failed save puts the choice back and doesn’t say it saved`, `src/__tests__/admin-club-settings.test.tsx::saves the removal switch and every period across the three settings, in order`
- Guide: [Club settings](../user-guide.md#club-settings)
- Manual: `club-features`, `club-options`

### CLUB-4 Four settings pages, each saving only its own part
Club settings are four pages in Administration: Club brand, Club features, Club options and Record keeping, with Chat groups and reactions under Club setup › Chat groups. The database saves the name, colours, logo, feature switches and squads switch together, so each page reloads the latest settings first and sends back everything it doesn't show exactly as saved: a save on one page never undoes another, and never wipes the club's look. Only Club features saves the pilot; only Club options saves the physio switch.
- Decided: Matt, 20 November 2026 (#255, split into four pages); wiped-look fix 26 November 2026 (#319); chat groups moved 1 December 2026 (#356)
- Code: `src/lib/club-settings.ts`, `db:admin_update_club_profile`, `src/app/admin/club`
- Tests: `src/__tests__/admin-club-settings.test.tsx::sends back everything it doesn’t change exactly as saved`, `src/__tests__/admin-club-settings.test.tsx::only Club features saves the pilot and only Club options saves the physio switch`, `src/__tests__/admin-club-settings.test.tsx::saves a new look while keeping the club’s saved switches`, `src/__tests__/admin-club-settings.test.tsx::keeps every other feature as saved when Chat groups changes`, `src/__tests__/admin-club-settings.test.tsx::saving Club brand keeps both reaction switches as saved`, `src/lib/__tests__/club-settings.test.ts::sends the saved look back exactly as saved`
- Guide: [Club settings](../user-guide.md#club-settings)
- Manual: `club-features`, `club-options`

### CLUB-5 The club's look
An admin sets the club's name, short name, colours, text colour and logo under Club brand; the app takes them on once the club is picked (SIGN-1). The logo is a PNG or JPEG of up to 2 MB, kept in the club's own branding files. The page warns when text would be hard to read on the background or the hero colour is close to it. The built-in look, with the FirstPass mark standing in for a logo, can be put back. A club's logo shows beside it under Your clubs, and one club's look or logo is never shown for another. Status is never shown in the club's colour (UI-4).
- Decided: Matt, 8 October 2026 (#47); logo on opening #76; logos under Your clubs #241; status colours 25 November 2026 (#303)
- Code: `src/lib/club.tsx`, `src/lib/club-settings.ts`, `src/lib/club-logos.ts`
- Tests: `src/__tests__/admin-club-settings.test.tsx::offers only PNG and JPEG images`, `src/__tests__/admin-club-settings.test.tsx::refuses an image over 2 MB without uploading it`, `src/__tests__/admin-club-settings.test.tsx::warns when the text would be hard to read on the background`, `src/__tests__/admin-club-settings.test.tsx::goes back to the FirstPass mark, saving no logo`, `src/lib/__tests__/club.test.tsx::never shows another club’s saved look`, `src/lib/__tests__/club-logos.test.tsx::never shows one club’s logo for another`
- Guide: [Club brand](../user-guide.md#club-brand)
- Manual: `club-brand`

### CLUB-6 The club's day is the club's own
Moments are stored in UTC; "today" is the club's calendar day, in the time zone an admin picks under Club options (Perth unless changed). Every check that depends on the day uses it: check-in days, card expiry, ages and birthdays, a member turning 18, the quiet hours for notifications, "can't be in the future" checks. In the database that is `club_today()` and `club_day(moment)`, never `current_date`, a moment cast to a date, or Perth written in; in the app it is `clubToday()`. Only a real named zone can be saved, and only admins can change it.
- Decided: Matt, 22 November 2026 (#278)
- Code: `db:club_timezone`, `db:club_day`, `db:club_today`, `db:admin_set_club_timezone`, `db:is_time_zone`, `src/lib/club-time.ts`
- Tests: `supabase/tests/club-time-zone.sql::no function uses the UTC day or names Perth`, `supabase/tests/club-time-zone.sql::a new club starts in Perth`, `supabase/tests/club-time-zone.sql::a member turning 18 today is an adult`, `supabase/tests/club-time-zone.sql::committee cannot change the time zone`, `supabase/tests/club-time-zone.sql::a short name such as AWST is refused`, `src/lib/__tests__/club-time.test.ts::turns 18 at the club’s midnight, not UTC’s`, `src/lib/__tests__/club-time.test.ts::follows daylight saving in Sydney`, `src/__tests__/admin-club-settings.test.tsx::saves a new time zone the moment it’s picked, on its own`
- Guide: [Club options](../user-guide.md#club-options)
- Manual: `club-options`

### CLUB-7 Club options and their defaults
Club options holds the settings that shape how the club works rather than adding a feature: members join a squad first (on; TEAM-1), physios get club messages (off; #48), admins can also be athletes (off; ACC-2) and the time zone (Perth; CLUB-6). Each saves on its own as it changes.
- Decided: Matt, 8 October 2026 (#48 physios); squads optional 9 October 2026 (#67); admins as athletes 1 December 2026 (#345); page 20 November 2026 (#255)
- Code: `db:admin_set_physios_get_club_messages`, `db:admin_set_admins_can_be_athletes`, `src/app/admin/club`
- Tests: `src/__tests__/admin-club-settings.test.tsx::starts with squads on and physios off`, `src/__tests__/admin-club-settings.test.tsx::is off unless the club turned it on`, `src/__tests__/admin-club-settings.test.tsx::saves the physio switch on its own, the moment it changes`, `src/__tests__/admin-club-settings.test.tsx::shows the club’s time zone, Perth unless changed`
- Guide: [Club options](../user-guide.md#club-options)
- Manual: `club-options`
