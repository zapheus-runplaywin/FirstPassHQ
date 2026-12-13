# Data inventory

The single source for every store answer and the public privacy policy. Each row says what the
data is, where it lives in the code, why the app keeps it, who can see it, how long it's kept and
whether it leaves the club's own Supabase project. The other files in `docs/store/` quote from
this one. If they disagree, this file wins, and this file must match the code.

Checked against `main` at commit `7ceb1aa` (17 Nov 2026, after #217), and row 1 again at
`ba4c638` (18 Nov, after Sign in with Apple #219 and its revoke on delete #221), and row 12
again at `6473cca` (25 Nov, after questions on messages #258 and chat groups #294 to #299), and rows
24 and 25, the calendar notes and "Deleting an account" at `1e218e8` (28 Nov, build 910, after
selection assessments #281 to #327, squad and team events #328, calendars kept in the app #329,
the phone link #331 and My account #315), and rows 26 and 27 on 11 Dec (community hours and opportunities), and rows 12 and 28 to 34 and the
permissions on 13 Dec at `dec458e` (reactions, pins and mutes, files and photos in chat groups, tests
and club records, milestones, tours, playing up, the game day card and the AI connector). A row for crash
reports (W2) is added only after it merges, because the pack describes what is merged.

## Where the data is

- **Each club has its own Supabase project** (database, file storage and sign-in), picked by the
  club code (`src/constants/clubs.ts`). No other club's data is in it.
- **Region:** Amazon Web Services, Sydney (`ap-southeast-2`) for live clubs
  ([data-handling.md](../data-handling.md), section 13 of the user guide). **To confirm:** the
  region of the test project, which the demo club (W7) uses. It holds sample people only.
- **Encrypted** in transit (HTTPS/TLS to Supabase) and at rest (Supabase encrypts disk and
  storage).
- **Who runs it:** FirstPass owns each club's project and can read everything in it; it opens a
  club's data only to fix a fault, make a copy the club asked for, or when the law requires it
  ([data-handling.md](../data-handling.md), "Who can read it").
- **No advertising, analytics or tracking library** is in `package.json`, and the app does not
  read the advertising ID. **To confirm in W8:** the merged Android manifest of the first store
  build has no `com.google.android.gms.permission.AD_ID` permission.

## Keep periods

Nothing is removed until an admin switches on **Remove old records** in Club settings (off by
default, `20261013100000_record_retention.sql`, `20261016030000_retention_choices.sql`,
`20261017120000_retention_gaps.sql`). The periods below are the recommended defaults the app
starts on; each club can choose others from the lists in the user guide,
[Keeping records](../user-guide.md#keeping-records). Concerns are never removed, and nothing
about a member named in a concern is removed while it names them (legal hold,
`20261023130000_legal_hold.sql`).

## What the app holds

| # | Data | Where in the code | Why | Who can see it | Kept for (default) | Leaves the club's project? |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Sign-in account: the Google or Apple account's email (with Apple's Hide My Email, a private relay address); the Google account's name and a link to its profile picture, which Supabase Auth copies into the sign-in record with Google's default scopes (nothing in `src/` reads the picture; the name pre-fills Join through `nameFromSignIn`); the name Apple gives on the first sign-in; and the Supabase user id | Supabase Auth, `profiles.email` (`20261007000000_init.sql`), `src/lib/sign-in.ts` (#219) | Sign in | The member; admins | Until the account is deleted | Google or Apple handles the sign-in itself. When a member who used Apple deletes their account, the `revoke-apple` edge function sends Apple a one-time code to revoke the app's access, and stores nothing (#221) |
| 2 | Name, preferred name, role, title, squads and teams | `profiles` (`init`, `20261009100000_preferred_name_and_title.sql`, `20261009110000_multiple_roles.sql`), `team_members` | Run the club, address messages | Club members, by role (user guide section 11) | Until the account is deleted | Names can appear in push notification text (row 19) |
| 3 | Date of birth | `profiles.date_of_birth` (`20261013020000_date_of_birth_at_join.sql`) | Decide whether the under-18 rules apply | The member, their guardians, admins | Until the account is deleted | No |
| 4 | PlayHQ email (when it differs from the sign-in email; optional after Hide My Email, except for parents and guardians) | `profiles.playhq_email` (`init`) | Match the member to the club's PlayHQ registrations | The member, admins | Until the account is deleted | No |
| 5 | Guardian links, link codes and their history | `guardianships`, `guardian_link_codes`, `guardianship_history` (`20261007060000_guardians.sql`, `20261101000000_parent_link_codes.sql`, `20261013050000_guardian_history.sql`) | Let a verified parent see and approve their child's use | The child, their guardians, admins | Links: until deleted. History: safeguarding period, 30 years | No |
| 6 | Working With Children Check number, card name, expiry, application receipts, exemptions | `profiles.wwcc_*` (`20261013030000_wwcc_records.sql`), `wwcc_applications` and the `wwcc-receipts` bucket (`20261023100000_wwcc_applications.sql`), `volunteer_exemptions` | WA law requires screening of people working with children | The member, admins, the club's WWC officer | Until the account is deleted; exemptions and notices for the safeguarding period, 30 years | No (admins check cards on the Screening Unit's own site) |
| 7 | Injury records, physio updates, clearances, and injury documents (letters, reports, photos of letters) | `injuries`, `injury_updates`, `injury_document_events` (`20261007120000_injuries.sql`, `20261013000000_injury_documents.sql`, `20261022100000_injury_records.sql`) | Keep injured athletes safe and clear them to play | The athlete, their guardians, their coaches and physios (for under 18s only with a verified parent's consent), admins | Documents: 1 year after clearance. Injuries: 7 years after clearance, or after the athlete leaves | No |
| 8 | Medical and emergency details: emergency contacts (name, relationship, phone), conditions, allergies, medications, action plan | `medical_profiles` (`20261023140000_medical_profiles.sql`) | Emergencies at training and games | The athlete (or their guardians), their coaches and physios, admins | 2 years without the yearly check | No |
| 9 | Daily check-ins: sleep, soreness, stress and mood (1 to 5) and a note | `check_ins` (`20261007150000_check_ins.sql`) | Athlete wellbeing | The athlete, their guardians, coaches and physios (for under 18s only with consent) | 1 year | No |
| 10 | Training sessions logged by athletes (kind, minutes, effort 1 to 10) and training load reviews | `session_logs` (`20261023210000_session_logs.sql`), `load_flag_reviews` (`20261028000000_load_monitoring.sql`) | Training load monitoring | The athlete, their guardians, their coaches | 1 year, with check-ins | No |
| 11 | Attendance and absences (with reasons) | `attendance_sessions`, `attendance_marks`, `attendance_absences`, `absence_reviews` (`20261007130000_attendance.sql`, `20261015235000_absence_reviews.sql`) | Run training and selections; a record of who was with which children | The athlete, their guardians, coaches and managers, admins | 1 year | No |
| 12 | Group messages, the answer a member picks to a message's question, chat group posts, and read receipts. Chat groups' set-up (name, roles, squads, teams and people chosen by an admin), which groups a member hid, pinned or muted, and which posts a coach hid and who hid them. Reactions, only when an admin turns them on: one of a set list of emoji per member per post, no text. Files and photos, only when an admin turns them on (row 28) | `messages`, `message_recipients` (`20261007100000_group_messages.sql`; answers `20261120300000_message_questions.sql`), `chat_groups`, `chat_group_hidden` (`20261124600000_chat_groups.sql`, `20261124700000_chat_post_hiding.sql`, `20261125200000_chat_groups_club_roles_and_posts.sql`), `chat_reactions` (`20261201200000_chat_reactions.sql`), `chat_group_pinned`, `chat_group_muted` (`20261201300000_chat_group_mute_and_inbox.sql`) | Club communication. Chat groups only when an admin turns them on (off by default). No direct messages; a message's question takes one of the answers the sender set, never free text | Messages: sender and recipients. Answers: the sender, the squad's or team's coaches and managers, admins, and the member's parents. Chat posts: the people in the group when it was posted; a post a coach hid only its author, the group's coaches and the author's parents. Guardians get a copy of every message and post to or from their child. Reactions: counts to the group; who reacted is never shown to a member under 18, and a child's parents see the child's own on their copy. The Child Safety Officer and Complaints Manager read a member's messages only under an approved, logged request | Text: 3 years (7 years when a child sent or received it). Who sent it, to whom and who read it stay. Group set-up: until an admin deletes the group or its squad or team goes | Push notifications say a message arrived (row 19); chat posts send no notification |
| 13 | Surveys and polls, and answers | `surveys`, `survey_questions`, `survey_answers`, `survey_responses` (`20261017100000_surveys.sql`) | Club and team feedback | By survey: anonymous surveys never show who answered | 3 years (committee), 2 years (shared team surveys), 6 months (team polls) | No |
| 14 | Game goals, reflections, comments, season KPIs | `game_goals`, `game_goal_comments`, `team_game_goals`, `season_kpis` (`20261008200000_game_goals.sql`, `20261016000000_season_kpis.sql`) | Coaching | The athlete, their guardians, their coaches | 1 year | No |
| 15 | Session plans and their photos and files | `session_plans`, `session_plan_files` (`20261016010000_session_plans.sql`), `src/app/session-plans/edit.tsx` | A record of what was coached | The team's coaches and athletes, admins | 1 year, with attendance | No |
| 16 | Integrity training certificates (PDF or photo) | `training_certificates` (`20261009120000_integrity_training.sql`), `src/app/training/submit.tsx` | The sport requires the training | The member, admins | 1 year | No |
| 17 | Safeguarding records: concerns, stand-downs, Screening Unit notices, consents, code of conduct acceptances, policy acknowledgements, conflict declarations | `concerns`, `concern_events` (`20261012235000_concerns.sql`), `stand_downs`, `screening_notices`, `child_consents` (`20261013010000_consents.sql`), `conduct_acceptances`, `policy_acknowledgements`, `conflict_declarations` | Keep children safe; governance | Concerns: the Child Safety Officer, Complaints Manager and admins, never the person named. Others: the member and admins | Concerns: never removed. Others: 30 years after each ended | No |
| 18 | Who opened a child's records, and when | `record_access_log` (`20261013090000_record_access_log.sql`) | Parents see who looked at their child's information | The child, their guardians, admins | 7 years. Deleted with the child's account (`on delete cascade`) | No |
| 19 | Push notification token and notification settings | `push_tokens`, `push_settings` (`20261007090000_push_notifications.sql`, `20261112050000_todo_push_notifications.sql`), `src/lib/push.ts` | Send to-do and join-request notifications | Nobody in the app | Until the account is deleted or the phone stops using it | **Yes.** The token and the notification's title and text go to Expo's push service, then Apple or Google, to reach the phone. Titles can name a person (for example a join request shows the new member's name, or their email if they gave no name). They never include injury details |
| 20 | Awards votes | `award_votes` (`20261008010000_fixtures_and_awards.sql`) | Club awards | Results: members. Who voted for whom: admins | Who voted: 1 year after the award closes. Awards: 10 years | No |
| 21 | Game stats recorded in FirstPass Vantage (not this app) | `games`, `game_events` (`20261015000100_game_stats.sql`) | Coaching; live stream graphics | Coaches and statisticians; Studio operators for live or final games | Not in the keep periods today | **Yes, if the club streams games:** FirstPass Studio shows an athlete by name with their stats only with a publish consent, given by a verified parent for an under 18 (`20261113010100_studio_access.sql`, `20261115000600_publish_consent_needs_guardian.sql`) |
| 22 | On the phone only: the sign-in session, the club codes used, the cached club look, and the app's own log | `src/lib/secure-session-store.ts` (encrypted), AsyncStorage, `src/lib/log.ts` (at most 200 MB, names, emails, health and tokens redacted) | Stay signed in; switch clubs; find faults | Nobody else. The log never leaves the phone | Until the app is removed. `android.allowBackup` is `false` in `app.json`, so none of it goes into Android backups | No |
| 23 | Blocks in chat groups: who blocked whom, their names and whether each was under 18 then, the group, when, any unblocking, and the follow-up (who, when, an optional note) | `chat_blocks` (`20261125400000_chat_blocks.sql`) | Let a member stop seeing someone's posts, and let the club check in with them | The member who blocked (their own, in Blocked people). Admins, the Child Safety Officer and the Complaints Manager, never a block they're part of. The member blocked isn't told. Never the posts | Until either member's account is deleted | The to-do push says only that a block needs following up, naming nobody (row 19) |
| 24 | Selection assessments, only when an admin turns them on (off by default): what a round's selectors write about each athlete (observations with where, when, the evidence and a step against each of the criteria), each selector's signed summary (steps, a recommendation, strengths, development priorities, comments and internal notes), the feedback and the parts of their own summary the head coach shares with the athlete and when each was first read, and each round's panel, auditors, dates and history of changes | `selection_rounds`, `selection_round_panel`, `assessment_observations`, `assessment_observation_ratings` (`20261123100000_selection_assessments.sql`), `selection_round_milestones` (`20261123200000_selection_dates.sql`), `assessment_summaries`, `assessment_summary_events` (`20261123300000_selection_summaries.sql`), `assessment_feedback`, `assessment_feedback_events` (`20261123400000_selection_feedback.sql`), `assessment_criteria_sets`, `selection_round_events` (`20261127100000_criteria_sets.sql`), `selection_round_auditors` (`20261127300000_selection_auditors.sql`), `assessment_releases`, `assessment_release_events` (`20261127500000_assessment_release.sql`), internal notes (`20261127600000_assessment_internal_notes.sql`) | Choose squads and teams fairly, with a record of how the work was done | The round's panel and its auditors (committee members with a current check an admin chooses, who change nothing), never an athlete's own parent or guardian. The athlete, and the verified guardians of one under 18, see the criteria, the dates the club shares, shared feedback and the parts of the head coach's signed summary they release, never an observation or internal note. Admins see counts and dates. Each opening of an under 18's assessment is in row 18 | 1 year after the round ends, with the round (`20261123210000_assessment_retention.sql`). An athlete's assessments are deleted with their account | No |
| 25 | Events added in the app: events a squad's or team's coaches and managers add (off by default), events admins add to a club calendar kept in the app, and events coaches, managers and committee members suggest for one. Each holds its name, time, place, an optional note, and the names of who added, changed, cancelled, suggested or answered it, with an admin's reason for declining a suggestion | `calendar_events` (`20261127800000_team_events.sql`), `hq_calendar_events` (`20261128000000_hq_calendars.sql`), `calendar_phone_links` (`20261128100000_calendar_phone_links.sql`) | The club's calendar | Squad and team events: that squad's or team's members, their guardians and admins. A calendar kept in the app: whoever the calendar is shown to. A suggestion and a decline reason: the person who suggested it and admins | Not in the keep periods today: until removed, or until their squad, team or calendar is deleted | **Only through a phone link an admin turns on** for a calendar kept in the app and shown to everyone in the club: whoever holds the link reads each event's name, time, place and whether it's cancelled, without signing in (`supabase/functions/calendar-feed/`). Never a note, a person's name or a suggestion. Off by default; an admin can reset it or turn it off |
| 26 | Community hours, only when an admin turns them on (off by default): each season's target and the club's name for extra hours, an athlete's extra hours, each log (the day, the hours, what the athlete did and where in up to 300 characters, who logged it, who approved it or sent it back, when, and any reason), each reminder an admin sent to athletes with hours left to log (who sent it, when and its last day; not who received it), and each adjustment an admin made to an athlete's hours by hand (the hours added or taken away, the reason in up to 300 characters, who made it, when, and who removed it if it was removed). No photos or files | `community_hour_seasons`, `community_hour_extras`, `community_hour_entries` (`20261211600000_community_hours.sql`), `community_hour_reminders` (`20261212310000_community_hours_part_3.sql`), `community_hour_adjustments` (`20261212600000_community_hour_adjustments.sql`) | Show each athlete where they stand against the club's target | The athlete, their verified guardians (until 18), the committee (with a current check) and admins; the athlete's coaches and managers see totals only | Not in the keep periods today. Logs and extra hours are deleted with the athlete's account (`on delete cascade`) | No |
| 27 | Community opportunities, only while Community hours is on: each opportunity the committee or an admin posts (what it is, where, the day and times, the hours it gives, the places, who runs it when that is someone outside the club, and the club adult who will be there), each athlete's sign-up (who signed them up, a parent's yes or no and when, when they joined a full one's waiting list and when a place came to them, whether they came, who confirmed it and when), and when a member last opened the list. No photos, files, comments or messages. Nothing is sent to an outside organiser | `community_opportunities`, `community_opportunity_signups`, `community_opportunity_looks` (`20261211800000_community_opportunities.sql`) | Let athletes sign up to give time to the club and its community, and log their hours once the committee confirms they came | The opportunities: members with Community hours, with a count of places taken. Who signed up: the committee (with a current check), admins and the club adult named on that opportunity; an athlete sees their own sign-up and a verified guardian their child's (until 18) | Not in the keep periods today. Sign-ups are deleted with the athlete's account (`on delete cascade`); opportunities stay, without the name of a poster who has left | No |
| 28 | Files and photos on chat group posts, only when an admin turns them on (off by default, and left out of groups with a member under 18 unless the admin chooses otherwise): up to four on a post, each up to 10 MB; photos (redrawn on the phone as a new, smaller JPEG first, so the location and other EXIF data never leave the phone), PDF, current-format Word, Excel and PowerPoint, text and CSV; never video or audio. For each: its name, kind, size, who sent it and where it is stored | `chat_files` and the private `chat-files` bucket (`20261209300000_chat_files.sql`), `src/lib/chat-files.ts`, `src/app/messages/group/[id].tsx` | Share a draw, a form or a team photo inside a club's own group | Exactly who the post reaches, parents' copies included, through signed links that last an hour on screen; a post a coach hides takes its files with it. A safeguarding officer with approved, logged message access sees them with no way to save | With the post's text: 3 years (7 years when a child sent or received it). Files nobody posted go after a day | No |
| 29 | Fitness and strength tests, only when an admin turns on Tests and records (off by default): the club's list of tests; each athlete's results (the day, the value, reps for a lift, who recorded it, and whether a coach confirmed a time the athlete added); goals a coach set; and, for adults only, a body weight with a lift. Under 18s have no body weight and no lifts. Club records, only when an admin turns on Club records as well: the best result for each test, set by adults only, with the holder's initial and surname and never a body weight | `fitness_tests`, `fitness_results`, `fitness_goals` (`20261211720000_fitness_tests.sql`, `20261212110000_fitness_no_lifts_under_18.sql`), `fitness_club_records` (`20261212500000_club_records.sql`) | Give each athlete goals to reach; nothing is ranked | Results and goals: the athlete, their current coaches, admins, and the verified guardians of an athlete under 18. A body weight: the athlete and their coaches only. Club records: approved members 18 or over with a role; never members under 18 | Results and goals: the club's game goals period (1 year by default), and with the athlete's account. A club record keeps its holder's name, result and day until it is beaten | No |
| 30 | Club milestones, only when an admin turns them on (off by default): each milestone HQ suggested or an admin added (games, years, a debut, an adult's club record or goal reached), its words and day, who approved it or said not now, the year a member started and their games before HQ; whether an adult left the wall; and a parent's yes or no to their child's milestones showing (a consent, row 17). No photos, likes, comments or notifications | `milestones` (`20261211710000_milestones.sql`, `20261212100000_milestones_whole_club.sql`), `20261211700000_celebrate_consent.sql` | Celebrate members' milestones inside the club | Approved milestones: every approved member with a role (not guests, temporary helpers or Studio alone). A child's shows only while a verified parent has said yes, by first name and last initial. What HQ counted and the starting figures: admins only | Not in the keep periods today. A member's milestones are deleted with their account (`on delete cascade`) | No |
| 31 | Tours, only when an admin turns them on (off by default): each tour's name and dates and its touring teams; athletes marked Not touring; each task a team's managers set up (its name, one-off or daily, an optional time); and, for each day of a task, who has it, whether they accepted it, did it or handed it back, who gave it out, and whether the day was skipped. Athletes brought in for a tour: a temporary place in the team between two dates and who gave it. Nobody writes anything on a task | `tours`, `tour_teams`, `tour_tasks`, `tour_task_days`, `tour_not_touring` (`20261212900000_tours.sql`), `team_temporary_places` (`20261213100000_temporary_team_places.sql`) | Share out a touring team's jobs, such as meals | The touring team's coaches, managers and physios, everyone on the tour, their guardians (an under 18's tasks are copied to them as to-dos) and admins | Not in the keep periods today. Tasks stay with the tour; a task day loses the name of a member who has left, and a temporary place is deleted with the athlete's account | No |
| 32 | Playing up, only when an admin turns it on (off by default): what each PlayHQ competition is for and the moves it allows from one team to another, each with a games limit; each athlete brought into a higher team for one game (who asked, whether their own head coach released them and when, their temporary place for the day) and whether they played, from PlayHQ's lineup or an admin's mark | `play_up_moves`, `play_ups` (`20261213200000_playing_up.sql`), `team_temporary_places`, `supabase/functions/playhq/play-ups.ts` | Keep a clean count of games played up, because the competition limits them | Admins, the game's head coach and the head coaches of the athletes' own teams. Athletes and parents see the athlete in the team like anyone else | Not in the keep periods today. An athlete's play-ups are deleted with their account (`on delete cascade`) | The `playhq` function reads the game's lineup from PlayHQ's public API (our side's names only, never a player PlayHQ hides) to confirm who played. Nothing is sent to PlayHQ but the game's id |
| 33 | The game day card, only when an admin turns it on (off by default): for a PlayHQ game, one line from the team's coaches (up to 120 characters) with who wrote it, what to wear, and a final score the team's coach or manager or an admin added, with who added it; and what each team usually wears | `game_day_cards`, `team_kits` (`20261211500000_game_day_card.sql`) | Tell a team where to be and what to wear on game day, then the score | The team's athletes, their guardians and its coaches, managers and physios. Admins outside the team see the score and kit, never the coaches' line. Nobody replies or reacts to it | Not in the keep periods today; kept with the game | The `playhq` function asks PlayHQ's public API for the game's two totals only, never a player |
| 34 | The AI connector's log, only when an admin turns the connector on (off by default): each answer an assistant was given and each approval it made (the admin or committee member, the assistant, the tool, how many rows, when), and each time the connector was turned on or off. A refused call leaves no line | `ai_connector_log` (`20261208400000_ai_connector.sql`, `20261209100000_ai_connector_reports.sql`), `supabase/functions/hq-mcp/` | Let every admin see each use of an assistant | Admins only. An assistant can't read it | Not in the keep periods today; kept, without the name of a member who has left | See "The AI connector" below |

## What the app reads from elsewhere, sending no member data

- **The club calendar:** for a calendar the club keeps in Outlook, the phone downloads the
  club's published calendar file (ICS, usually from Microsoft 365) straight from its address
  (`src/lib/use-events.ts`). No member data goes with the request. A calendar kept in the app is
  read from the club's own database (row 25).
- **PlayHQ fixtures:** an admin's request goes through the `playhq` edge function to PlayHQ's
  public API (`supabase/functions/playhq/`). It sends competition and season ids only.
- **PlayHQ lineups and scores:** with Playing up or the game day card on, the `playhq` edge
  function reads a game's lineup (our side's names only) or its two totals from PlayHQ's public
  API (rows 32 and 33). It sends the game's id only.
- **App updates:** `expo-updates` downloads new versions of the app from Expo
  (`app.json` `updates.url`). No member data goes with it.

## The AI connector

Off in every club until an admin turns it on (`src/app/admin/club/ai-connector.tsx`). An admin, or
a committee member who reads the club's reports, can then connect their own AI assistant, such as
Claude, with their own sign-in (`supabase/functions/hq-mcp/`). What the assistant is given goes to
the company that runs it, as part of that member's conversation, so this is the one place club
data leaves the club's project at a member's request:

- **What it can be given:** counts for the club; adult members' names, roles, squads and teams;
  adults' join requests (with the email and date of birth they gave); Working With Children Check
  status, never a card number; upcoming events, never an event's note; and five reports (checks,
  attendance and medical details checks as counts, integrity training, and for admins only the
  count of under 18s).
- **What it is never given:** anything that names or describes a member under 18, and no
  messages, chat posts, concerns, injuries, documents, medical details, check-ins, selections or
  record views, for anyone.
- **Every use is logged** for all admins (row 34), and any admin can turn the connector off.

## Phone permissions

| Permission | Why | Where |
| --- | --- | --- |
| Notifications | To-do and join-request notifications, asked the first time | `src/lib/push.ts`, `app.json` `expo-notifications` |
| Camera | Take a photo of a session plan (for example a whiteboard), or a photo to send in a chat group where the club allows photos | `src/app/session-plans/edit.tsx`, `src/app/messages/group/[id].tsx`, `app.json` `cameraPermission` |
| Photo library | Choose photos of a session plan, or photos to send in a chat group where the club allows photos | `src/app/session-plans/edit.tsx`, `src/app/messages/group/[id].tsx`, `app.json` `photosPermission` |
| Files (system picker, no permission) | Attach injury letters, certificates, check receipts, session plan files, the club logo | `expo-document-picker` in `src/app/injuries/[id].tsx`, `src/app/training/submit.tsx`, `src/components/wwcc-application.tsx`, `src/app/admin/club/brand.tsx`; files for a chat group post in `src/app/messages/group/[id].tsx` |

The microphone is not used (`microphonePermission: false`). The app does not use location,
contacts, the calendar on the phone, health platforms (Apple Health, Health Connect) or Strava.

## Deleting an account

**My account** in the Me tab (`src/app/(tabs)/me.tsx`) opens `src/app/my-account.tsx`, where
**Delete my account** (also at the foot of the one screen people waiting for approval see,
`src/app/(tabs)/index.tsx`) opens `src/app/delete-account.tsx`, which calls `delete_my_account`
(`20261007110000_delete_members.sql`) and so `delete_member_now`
(`20261023130000_legal_hold.sql`). It deletes the sign-in account and the profile. Tables
that hold the member's own records delete their rows with it (`on delete cascade`), and tables
that record what the member did for the club keep the row with the member's name in place of
the link (`on delete set null`). What stays is what the delete screen says:

- injury records, seen only by the committee and admins, for the injury keep period (7 years by
  default) from when the member leaves, with documents possibly going sooner;
- code of conduct acceptances, concerns the member raised (unless they hid their name), and a
  coach's or manager's season KPIs and reviews;
- group messages they sent stay with the people who received them, for the message keep period.

It refuses when a concern names the member (legal hold; they are asked to contact a club admin)
or when they are the club's only admin. It does not change PlayHQ, club membership or their
account at any other club.

**Open question (security audit run 1):** whether the record of who opened a child's records
should stay after the child's account is deleted. Today it is deleted with the account (row 18).

## Ages

- The join flow asks everyone for a date of birth (`src/app/join.tsx`).
- An athlete under 18 stays locked, seeing only a link code, until an admin links a verified
  parent or guardian (`20261101000000_parent_link_codes.sql`, #201).
- Guests must be 18 or over (user guide section 1).
- **13 and over this year** (Matt, 18 Nov). The join step refuses a date of birth under 13 and
  saves nothing, and admins can't approve anyone under 13 (#225,
  `20261118100000_join_age_13.sql`). Members approved before it are unchanged.
