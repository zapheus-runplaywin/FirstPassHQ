# How the guide's screens were retaken for each PDF build

Working notes from each rebuild, newest last. Until 24 December 2026 the PDFs came in three editions (West Coast Thunder, a West Coast Warriors pitch and FirstPass HQ), each with its own screens, shot with `shoot-ed.mjs` and the one-off scripts in `editions/`. Since then there is one set, in FirstPass HQ's own look (Matt: "Just have one set for both"; `docs/specs/docs-and-pdfs.md`, DOC-4), its screens are the guide's own in `docs/user-guide/`, and `shoot.mjs` takes them. The scripts and lists named below are in git history before that date.

## Warriors and generic screens for build 850 (26 November 2026)

417 images in each of `warriors/` and `generic/`, one for every image in the repo's `docs/user-guide/` at build 850,
each the same size as Thunder's. Sample people only.

How they were made (tools now in `tools/screenshots/`, method in its README under "Build 850"; the one-off scripts in `tools/screenshots/editions/` still name the scratch folders that build used):

1. A web export of main at build 850 per edition (club code and name swapped in the `__common` bundle; a second
   copy of each with `build:850,commit:"0452160"` for the two screens that show a build line).
2. Every fixture in every mode shot for each edition with `shoot-ed.mjs` (`editions/harvest-850.sh`, with `editions/shoot-ed-850.mjs` copied in as `shoot-ed.mjs`, job list
   `editions/jobs-850.txt`, 371 jobs), plus the four guide scripts (`editions/four-850.sh`: `guide-tabs.py`, `member-tabs.py`,
   `guide-status.py`, `msg-shots.py`, 134 images).
3. Thunder's 417 guide images were first matched against Thunder's own fresh shots (`editions/matchall850.py`),
   which is also how 28 out-of-date Thunder guide images were found and replaced. The match (which shot, which
   row) is kept in `editions/match-thunder-850.out` and `match-thunder-850-extra.out`.
4. `editions/fill-ed.py <edition>` then filled each edition: 126 images copied from the four guide scripts, 242
   cropped from the edition's copy of the shot Thunder's image matched, 5 made on their own (`opening`, `sign-in`,
   `report-pdf` from the edition's `reports MODE=pdf` `wwcc.pdf` at 1560 px wide, `concerns-lights`, `vantage-home`),
   and 44 kept from `screens-744` (17 Vision and Vantage screens, which don't change with the HQ edition, and 27
   HQ screens whose Thunder image hasn't changed since build 744 and whose page was checked against a fresh shot).
5. Checked: every image the same size as Thunder's; the 73 crops that lined up least well with Thunder's looked
   at side by side in all three editions (`editions/tri850.py`). Two were retaken: Warriors `members-inactive`
   (the opening screen was still fading out) and `today-guest` in both (shot with `clock` after 6 pm, so a guest's
   Next up isn't the sample club's committee meeting).

Gotchas: `xargs -L1` joins a job line that ends with a blank to the next one, so job lists must have no trailing
spaces. `playhq-check GUIDE=1` needs `MODE=admin`. The static servers die between turns.

Build 854 (2026-11-26, HQ PR #313): opening, sign-in and me-safety were retaken in both editions and me-help added (the Me tab gained Help in #312), from copies of one fresh web export with the club code and build number swapped in. The folder keeps its name; `N=854 OUT=out854 build-all-850.sh <edition>` builds from it.

Build 860 (2026-11-26, HQ PR #316): me-safety, me-help, my-account (new), opening and sign-in retaken in both editions. Generic opening fades in too fast to catch cleanly, so its build line was swapped by pasting the footer strip from the fresh generic sign-in shot onto the 854 image (same font, size and background).

## Build 910 (28 November 2026)

72 screens replaced in each edition: the 56 guide images changed between builds 860 and 910 (selection release 2, team tab, team events, in-app calendars, phone link, award voting dates), 16 more found stale in the review (assessment screens with the phase and round name and Release assessment, audit report with Auditors, squads screens' team rows, Club features with Squad and team events, selection feedback), plus opening and sign-in with Build 910.
How: `screenshots/editions/run-ed.sh <edition> <port> jobs-910.txt four` shoots every fixture and the four guide scripts into one folder per job (about 2 hours an edition at PAR=2; needs a web export per edition with the club code and name swapped). `crop.py <edition> ed-list.txt` cuts each image from the listed shot at the listed y to the Thunder guide image's size; `tri.py` makes three-edition sheets to check by eye. `pairs.py` puts guide images beside fresh shots. Fixture dates follow today's date, so a low match score is usually dates only: look before replacing.
Generic opening.png comes from `firstpass/intro-thunder-1100.png` (rows 288 to 1688); the other editions use `intro-thunder-1500.png`.

## Build 964 (1 December 2026, HQ PR #358)

- Built at 960 first, then again at 964 because #355 and #356 merged meanwhile: re-check `git rev-list --count origin/main` before installing the PDFs.
- `manual-960-edits.py` (run on `manual-910.yaml`) then `manual-964-edits.py` give `manual.yaml`. 147 features, 243 pages.
- Edition screens: about 80 changed or new images per edition, cut with `editions/crop-964.py <edition> <list>` from shots made by `editions/run-ed-964.sh` (pass an ABSOLUTE jobs file). `member-wwcc-validation.png` removed (the screen is gone).
- The matcher picks wrong sources for some names; these were cut by hand: opening (`jobs/firstpass/intro-thunder-1500.png` y=288), sign-in (`jobs/user-guide__MODE-signin/sign-in-guide.png` y=0), tablet-injuries (`four/tablet-injuries.png` 0), new-award (`jobs/award-steps/new-award.png` 0), club-settings-admin-athletes (`jobs/club-settings__MODE-zone/club-settings-time-zone.png` 900), club-settings-assessments/-registers/-training-load come from `assessments MODE=settings` (5020), `registers MODE=settings` (4400), `training-load MODE=admin` (6250).
- Generic opening: the frame is caught mid-animation, so the 910 image is kept and only the build-line strip (rows 1280 to 1400) is pasted from `intro-thunder-1100.png` cropped at 288.
- Your clubs screens need the demo club in the bundle: sed `url:void 0,anonKey:void 0` to `url:"https://demo.supabase.co",anonKey:"x"` in `__common-*.js`. Generic Set up your club uses `fixtures/club-setup-generic.mjs`.
- `cardstyle.py`: a dense part opener (17 to 20 features) now has a shorter band so part 04 fits one page.
- `build-role-guide.py`: new trims (an admin's own card out of five role guides; the under-18 group notification note out of the guardians' guide) and "Message and chat group notifications" in the guardians' section-3 list.
- Stale Thunder guide images found by comparing every guide image with a fresh shot: admin-calendars, club-settings-physios, club-settings-squads, guest-details-check, your-details-coach, members.

## Build 968 (1 December 2026): PDFs, phone pages and AI-ready versions

HQ PR #358. Main moved 964 -> 966 (#357) -> 968 (#359) during the work; each move got its own
manual edits script (manual-964b-edits.py, manual-966-edits.py, manual-968-edits.py) and jobs file
(screenshots/editions/jobs-964b.txt, jobs-966*.txt, jobs-968*.txt).

New: every role guide is also built as a phone page and an AI-ready text version.
- `webguide.py` makes the page (WebP screens, folded topics, search, dark mode, stacked tables,
  `wrap_screens` floats a screen on its own beside its text).
- Build them with `BUILD_REF=origin/main WEB=1 ROLE=<role> python3 build-role-guide.py <edition>
  <repo> <images dir> <out dir>` for editions thunder (images = repo docs/user-guide) and generic
  (images = screens-850/generic); copy the .html, .txt and img/ into the repo's
  docs/guides-web/<edition>/. They must be the same build as docs/pdfs or
  scripts/test-build-guides-site.py fails.
- Matt's names and wishes: the text copy is the "AI-ready version"; wrap text beside screens on
  the phone pages; the print PDF stays as it is.
- Opening screen shots can catch the animation: keep the old opening image and paste only the
  build-line strip from the new shot.
- A web export from a non-main commit has build:null in __common-*.js; patch it to the build and
  commit before shooting opening and sign-in.

## Build 989 (1 December 2026)

HQ PR #364, after One Inbox (#360), one-tap copy of the AI-ready guide (#361) and sender archive
(#362). manual.yaml = manual-968.yaml + manual-989-edits.py.

- Messages screens for an edition: `run-ed.sh <edition> <port> jobs-989.txt` (fixtures
  inbox-unified and sent-archive carry their own shots), then crop 1400 rows from y=0, except
  inbox-more (y=120) and message-sent-archived (y=360). The sent swipe needs `ROW_Y=565`
  (jobs-989b.txt) to land on the question row; the default 400 swipes the notice above it.
- inbox-archived, inbox-search, inbox-empty, messages-guardian: `msg-shots.py`; tablet-messages
  and messages-sent (now height 700, the Sent chip): `guide-tabs.py`.
- The foot of the Me tab shows the build, so me-safety.png is retaken at every rebuild along with
  opening and sign-in.
- shoot-ed.mjs here now handles `drag` and `tap` shots (the copy before 1 December did not).
- To find stale Thunder screens after a Messages change, lay the tops of every guide image whose
  name has inbox/messag/chat/group side by side and look for the old bar. Four were stale here.
- review.py has an 'old messages wording' check; extend it when wording is retired.
- A rebuild of three editions took about 8 minutes.

## Build 1060 (5 December 2026)

After #371 to #388 (team placement on approval, report click-throughs, Members filters, repeat
event edits, copy or move, the time picker, the month view's day list, events over several days,
whole squad and team chat groups, the chat rules review, physios confirming injuries).

- 39 screens retaken in each edition: the 29 guide images changed or added since the edition
  screens came into the repository (#370), the 3 calendar screens below, `your-clubs` and
  `your-clubs-remove`, `tablet-group`, `club-settings-wellbeing-flags`, and `opening`, `sign-in`
  and `me-safety` with Build 1060. `tools/screenshots/editions/ed-list-1060.txt` lists each one's
  shot and the row it is cut from; `jobs-1060.txt` is the job list.
- Stale Thunder guide screens found by matching every guide image against a fresh shot
  (`editions/matchall850.py`) and looking at the weak matches side by side: `calendar`,
  `calendar-shared` and `calendar-fixtures` had no **Today** button (#374), and
  `injury-report-new` still said the physio "acknowledges" the injury (#388 made it "confirms").
  `admin-safety-todos`, `today-admin` and `records-removal-stalled` match weakly only because the
  fixture's admin now has an **Add your Working With Children Check** to-do; an admin with a
  check on file sees the guide's image, so they were kept.
- One web export of main at 1060 (`node scripts/write-build-info.js` first), copied for Warriors
  and generic with the club code and name swapped in `__common-*.js`, and the demo club's address
  filled in all three for the Your clubs screens.
- Five screens no job makes are shot through `fixtures/wrap.mjs`: the three report lists behind a
  total (`reports.mjs`, `/admin/reports/medical` click 17 & Under Squad then Athletes;
  `/admin/reports/attendance` click Reported absences; `/admin/reports/wwcc` click Expired; height
  1500), `calendar-month` (`calendar-months.mjs`, click Month then day 2 of the Country trip, which
  is today + 7 days) and `join-request-decline` (`date-of-birth.mjs` MODE=request).
- `shoot-ed.mjs` gained `last` (a round of fills after the `then` clicks), which the injury report
  form needs for the outside physio's name and practice. `club-remove.mjs` gained
  `your-clubs-remember`, the guide's `your-clubs.png` with Remember my choice on.
- Generic `opening.png` is `firstpass/intro-thunder-1100.png` from row 288, as at build 910.
- The manual had missed five merges from before it came into the repository: wellbeing flags
  going to physios (#365), parents never handling their own child's concern (#367), Remember my
  choice (#368), a chat group beside the inbox on a tablet (#369) and the people behind a report
  total (#373). It also still said a changed event sends nothing (#375 made it send one).

## Build 1123 (8 December 2026)

After #391 to #412 (physios clearing athletes, injury markers on the Team tab, video tutorials and
playlists, the coach title when approving a coach, chat group roles narrowing the squads and teams
chosen, head and assistant coaches, and admins deleting a group).

- 11 screens retaken in each edition: the 8 guide images changed or added since build 1060
  (`admin-chat-group`, `join-request-coach`, `join-request-no-wwcc`, `team-manager`,
  `me-video-tutorials`, `video-tutorials`, `video-playlist`, `video-tutorials-admin`), and
  `opening`, `sign-in` and `me-safety` with Build 1123 (those three in Thunder too).
- One web export of main at 1123 (`node scripts/write-build-info.js` first), copied for Warriors and
  generic with `code:'THUNDER',name:'West Coast Thunder'` swapped in `__common-*.js`. The tab shots
  came from `guide-tabs.py` with `SHOOT=shoot-ed.mjs ED=<edition> BASE=<export>`; the others through
  `fixtures/wrap.mjs` with the heights the fixtures use (join-request-coach 1400, crop from 620;
  join-request-no-wwcc 900, from 292; admin-chat-group 1100 with Admins, 17 & Under Squad, Coaches,
  Managers and Head coaches clicked, from 370), and `opening` from `firstpass.mjs` MODE=athlete
  `intro-thunder-1500` (generic `intro-thunder-1100`) at row 288. Each Thunder crop matched its guide
  image except for the build line.
- The manual already had every change since 1060; no gaps found. No how-to video shows setting up an
  admin's group or deleting one, so no video was out of date.

## Build 1163 (9 December 2026)

After #414 to #422 and the Messages and chat polish (MSG-18), right after it merged as #423 (the AI connector and its reports, physio clearances HQ accepts after governance checks,
who gets wellbeing flags, files and photos in chat groups, and Messages and chat groups reading
like a chat app).

- 38 screens retaken in each edition: the 35 guide images changed or added since build 1123 (26
  Messages and chat screens, `chat-photo-viewer`, `admin-chat-files`, `ai-connector`,
  `ai-connector-uses`, `committee-ai-reports`, `clearance-governance-checks`,
  `club-settings-wellbeing-flags`, `video-tutorials`, `video-playlist`), and `opening`, `sign-in`
  and `me-safety` with Build 1163 (those three in Thunder too).
- One web export, numbered 1163 (`src/constants/build-info.json` written by hand for the export, then
  put back), copied for Warriors and generic with `code:'THUNDER',name:'West Coast Thunder'`
  swapped in `__common-*.js`. Every job ran with `shoot-ed.mjs ED=<edition>`: `msg-shots.py`,
  `guide-tabs.py` (me-safety and the video screens), and the fixtures `inbox-unified` (coach,
  admin), `chat-files` (coach, admin), `chat-reactions`, `sent-archive` (inbox, archived, open),
  `message-questions` MODE=answers, `ai-connector` (admin, committee), `injuries` MODE=auto,
  `club-settings` MODE=wellbeing, `firstpass` and `user-guide` MODE=signin. Each Thunder shot was
  matched to its guide image and the same rows cut from the other editions.
- Traps: with other work running, a shot can catch the opening screen still fading (the chat
  settings page needed `wait: 12000`); compare each edition's cut with Thunder's and reshoot the
  weak ones. `ai-connector.png` is the top 1620 rows of the 780-wide shot made 674 wide.
  Generic `opening.png` is `intro-thunder-1100.png` from row 288, as before.
- The manual had missed files and photos in chat groups (#421): `chat-files` is new, and
  `chat-groups-admin` gained the switch and its card. Manual 266 pages.
- Eight how-to videos drew the old Inbox or chat group and were redrawn from the screens and
  built again: coach-08, coach-09, athlete-07, everyone-02, physio-10, headphysio-03, manager-05
  and parent-05. `tools/videos/source/common.js` now has the shared drawings (`mtop`, `mrow`,
  `gtop`, `gpost`, `gmine`, `gbox`, `mopen`). No length changed, so the video list screens stand.
- 10 December 2026, same build: Matt took the time and read count from under a member's own
  posts (MSG-18). `chat-group`, `chat-group-swipe`, `chat-files`, `chat-files-attach`,
  `chat-reactions` and `tablet-group` were retaken in all three editions from a new export, the
  PDFs and phone pages built again, and coach-09, athlete-07 and physio-10 drawn and built again.
- 10 December 2026, later the same day: reactions over the edge of a member's own bubble, the
  slimmer **New** button and the box to write in on one row. The 24 Messages and chat screens
  were retaken in all three editions (`msg-shots.py`, `inbox-unified` coach and admin,
  `chat-files` coach, `chat-reactions`, `sent-archive` inbox and archived), the PDFs and phone
  pages built again, and coach-09, athlete-07 and physio-10 built again with the one-row box.
- 10 December 2026, evening: pins went from three to five (MSG-5) and a chat group can have its
  own icon and colour (MSG-19). One new screen, `chat-group-icon` (`chat-groups.mjs` MODE=icons,
  top 1560 rows made 700x1400), in all three editions from a new export; the PDFs and phone
  pages built again, and everyone-02 built again to say five. The manual is still 266 pages.

## Build 1229 (12 December 2026)

After #424 to #441: the game day card (#428), community hours in three parts and hours adjusted by
hand (#429, #431, #435, #440), the milestones wall, tests and club records (#430, #432, #433,
#436), Club features listed A to Z (#439) and the how-to videos for them (#434, #437, #438, #441).

- 36 new guide images given Warriors and generic versions, from the fixtures `fitness-tests`
  (athlete, coach, admin, parent, records), `milestones` (athlete, child, parent, admin),
  `community-hours` (athlete, log, guardian, coach, approve, committee, admin, settings),
  `community-opportunities` (list, child, parent, post, signups, committee, waiting, report,
  reminder, adjust, adjusted) and `game-day-card` (PHASE before, after, edit). Each was shot in
  Thunder too, matched to the Thunder guide image, and the same shot and rows cut from each edition
  (`consent-milestones` is cut from `milestones-consent`, `milestones-card` the top 560 rows of
  `milestones-team-card`).
- Five Thunder guide images no longer matched the app and were retaken with the editions:
  `club-settings-milestones` (Club features now A to Z, and the Milestones text names club
  records), `community-opportunities-list` and `community-hours-athlete` (now with the Hours and
  Opportunities tabs and the waiting list), `milestones-add` (whole-club wording from #433) and
  `milestones-card` (now with the Tests card under it). Seven others moved only by a day in their
  sample dates and were retaken so the three editions match.
- `opening`, `sign-in`, `me-safety` and `me-video-tutorials` (now "38 short videos") retaken in
  all three editions from one web export numbered 1229, with the club code swapped in
  `__common-*.js` for Warriors and generic. Opening keeps the old image with the new build strip
  pasted in (rows 1305 to 1365, from `intro-thunder-1100` rows 1593 to 1653).
- Trap: Warriors `milestones-team-card` first caught the opening screen still fading, and was shot
  again.
- The manual had fallen behind in two places: Club features still listed the switches in the old
  order, and named Video tutorials as a switch without the game day card, milestones, tests and
  club records; and Video tutorials didn't mention the new features' videos and still counted the
  install video removed in #410 (the guide said so too). Both fixed. Manual 276 pages.

## Build 1283 (14 December 2026)

After #443 to #458: tours (#443, #444, #445), playing up and its report (#446, #447), award
nominations and score cards (#451), who community hours apply to (#452), lifts by ratio for body
weight (#457), the security fixes (#449, #450), the HQ notification tag (#458) and keep periods
(#456).

- One web export of main at 1283 (`node scripts/write-build-info.js` first, then put back), copied
  for Warriors and generic with `code:'THUNDER',name:'West Coast Thunder'` swapped in
  `__common-*.js`.
- 18 guide images given Warriors and generic versions, from the fixtures `award-nominations`
  (athlete, coach, admin), `community-hours` (roles, settings), `playing-up` (moves, games, game,
  report) and `tours` (athlete, day, manager, managerday, event, coach, adminbring). Thunder was
  shot too and every Thunder image retaken with them, so the three editions show the same dates:
  `tours-roster-athlete` and `tours-tasks-manager` no longer showed the **Going** tab.
  `playing-up-game`, `-games`, `-moves` and `tours-edit-admin` are whole shots scaled down.
  `tours-edit-admin` is the `adminbring` shot (Bring in athletes on), named `tours-edit-admin`,
  with the phone's clock pinned to 12 December 2026 so day 12 can be tapped.
- `tests-bests` and `tests-record-lift` (changed by #457) given edition copies; `tests-record-lift`
  is the top 128 rows of the shot with rows 458 onwards under them, as the Thunder image is.
- Retaken in all three editions because the screen changed: `awards` and `awards-coach` ("Votes
  and nominations are secret", #451), `fixtures` and `playhq-check` (the competition's kind and
  **What it's for**, #446; `playhq-check.mjs` with MODE=admin GUIDE=1).
- `opening` (build strip pasted in, rows 1305 to 1365 from `intro-thunder-1100` rows 1593 to
  1653), `sign-in` (`user-guide` MODE=signin, `sign-in-guide`) and `me-safety` (`guide-tabs.py`)
  retaken at 1283.
- Trap: `awards.mjs` MODE=admin stops at `7-new-award` (it waits for "Season and voting dates"),
  so `9-fixtures` was shot through a wrapper fixture holding only that shot.
- The manual had fallen behind in three places: Community hours still said only athletes have a
  target (#452), Club features didn't list Playing up and Tours among the switches that start off,
  and Remove access didn't say the person's messages close too (#449). All fixed. Manual 282 pages.

## Build 1311 (17 December 2026)

After #459 to #468: approval notifications (#464), the Holidays and tours card and Holiday calendar
(#465), all-day events up to a year (#466), no snatching (#467), a child who gave an older age
(#462) and, above all, Me beside the name on Today with a tab button for each hub (#468). Built
from #468's branch before it merged, numbered by a local merge of it into main (`git commit-tree
-p origin/main -p <#468 head>`, then `BUILD_REF=<that commit> N=1311`), which is what main counts
once #468 merges with a merge commit.

- One web export (`npm run e2e:build` with `build-info.json` set to 9999, then put back), copied
  per edition with the club code swapped in `__common-*.js`; the build expression set to 1311
  before the opening, sign-in and Me shots.
- The 68 Thunder images #468 retook given Warriors and generic copies: `guide-tabs.py` run with
  `SHOOT=shoot-ed.mjs ED=<edition> BASE=<port>` (every Thunder shot came out identical to #468's,
  so the editions match it), `club-admin*` from `club-hub.mjs`, and `calendar-month` shot with
  `then: {click: ['24']}` (the day a week from today) and cut 160-1560 px.
- 13 Thunder images #468 missed still showed the Me button in the tab bar or the name row with no
  round icon, found by matching the old Me button and the old name row across every guide image:
  `chat-groups` and `inbox-swipe` (`inbox-unified.mjs` coach), `inbox-sent-swipe` and
  `inbox-archived-sent` (`sent-archive.mjs` default and archived), `inbox-empty` and `inbox-search`
  (`msg-shots.py`), `check-in-saved` (`check-ins.mjs` sheet), `today-next-up`, `-coach` and
  `-parent` (`session.mjs`), `today-up-next-together` (rows 288-1688), `today-holidays-tours`
  (`holidays-tours.mjs`, rows 0-1300) and `admin-own-wwcc-todo` (`admin-own-record.mjs` today,
  rows 0-1400). Retaken in all three editions.
- New in the editions: `event-all-day` (`hq-calendars.mjs` admin `hq-event-all-day-admin`, rows
  1050-1960) and `today-holidays-tours`.
- `opening` (build strip pasted in, rows 1305-1365 from `intro-thunder-1100` rows 1593-1653),
  `sign-in` (`user-guide.mjs` signin, `sign-in-guide`), `me-safety` and `me-help` retaken at 1311.
- The manual had fallen behind: Waiting for approval didn't have the You're approved
  notification (#464), Today, Tours and The club's calendars didn't have the Holidays and tours
  card or Holiday calendar (#465), Team events had no all-day card (#466), and Nobody under 13 and
  child safety didn't have a child who gave an older age (#462, now its own feature). All fixed.

## Build 1339 (19 December 2026)

After #470 to #477: emoji pictures (#470, Your picture), Invert colours for chat group circles
(#472, #473), an admin given Athlete is asked for a date of birth (#474), training partners left
off tours unless taken on one (#476), and an athlete's attendance, injuries, community hours,
Season KPIs and awards moved from Me to Team, with Community hours on a child's page (#477).
Numbered by a local merge of one commit into main (`git commit-tree`), which is what main counts
once this pull request merges as one commit with a merge commit.

- One web export (build-info left empty), copied per edition with `code:'THUNDER',name:'West
  Coast Thunder'` swapped in `__common-*.js` and `build:null,commit:null` set to 1339.
- `shoot-ed.mjs` has `CLOCK_SHIFT_HOURS`: it moves the fixtures' now and the phone's clock, so a
  shoot at 2 am UTC gives the same Today and Yesterday groups as one in the working day (7 used).
- New in the editions: `your-picture` (`picture-emoji.mjs` MODE=member, rows 120-1520) and
  `tours-going-partners` (`tours.mjs` MODE=partners, rows 2460-3800). Retaken in the editions
  from the feature pull requests' Thunder images: `chat-group-icon` (`chat-groups.mjs` icons,
  rows 100-1500), `me-athlete`, `team-athlete`, `video-playlist` (`guide-tabs.py`).
- Thunder images the feature pull requests missed, retaken in all three editions:
  `safeguarding-me` (still the Me of before #468, with no round icon), `me-video-tutorials`
  (Your picture pushed Help down: `guide-tabs.py` now scrolls 870), `admin-chat-groups-settings`
  (`chat-reactions.mjs` admin, rows 0-1400; the Chat groups text had changed) and `tablet-group`
  (the side rail still had Me). `inbox-unified.mjs` and `chat-reactions.mjs` now answer
  `my_chat_group` (#473), or an open group says it isn't available.
- `opening` (build strip from `intro-thunder-1100`), `sign-in` (`sign-in-guide`), `me-safety` and
  `me-help` retaken at 1339.
- Heavier group icon lines (#472) change every chat screen by a few pixels; left as they are.
- The manual had fallen behind: the child's page had no Community hours (#477), Admins can also be
  athletes had no date of birth step (#474), Club awards didn't say the card is in Team (#477) and
  Report an injury didn't say where athletes find Injuries. All fixed.

## Build 1443 (24 December 2026)

After #478 to #516: chiefly the UX review's 16 changes (outlined fields and buttons, bigger
headings, one date picker, settings as rows, arrows on rows, a shorter Me with Help on its own
screen, Raise a concern in three steps), which changed nearly every screen. So this time every
picture was taken again, in all three editions, not only the ones a pull request named.

- 555 of the 576 Thunder pictures retaken; the rest are Vision, Vantage and the two sample
  documents, which the changes don't touch. The editions took the same shots, cut at the same
  rows, and filled the gaps they had. `report-pdf` and `report-attendance-pdf` are pages 1 and 2 of
  the PDFs `reports.mjs` MODE=pdf saves (`wwcc.pdf` 1560 px wide, `attendance.pdf` 1287).
- Pictures are saved with 256 colours where nothing visible is lost, a bit over a third of the size.
- `tools/screenshots/guide-cuts.py` with `guide-cuts.tsv` does the cut ones; `guide-tabs.py`,
  `member-tabs.py`, `msg-shots.py` and `guide-status.py` the rest. All with `shoot-ed.mjs`,
  `TZ=Australia/Perth CLOCK_SHIFT_HOURS=9`. New rows were found by matching each line of text in
  the old and new shot, then every picture was looked at beside the old one.
- Dates and times are now Australian (24 Dec, 6:00 pm): the shooters used an American phone.
- Trap, now fixed in the shooters: with other work running, a shot caught the opening screen still
  fading. They wait for it to go. `your-clubs*` needs an export with the demo club in it.
- `opening`: rows 286 to 1686 of firstpass.mjs `intro-thunder-2000` (Thunder, Warriors) and
  `intro-thunder-1100` (generic).
- #516's celebration cards were retaken in all three editions once it had merged, from one export
  copied per edition with the club and the build number swapped in `__common-*.js`.

## One edition (24 December 2026)

The FirstPass HQ (generic) screens of build 1443 became the guide's own. Only `opening`, `sign-in` and `me-safety`, which show the build, were taken again for build 1447. `docs/user-guide.md`, `manual.yaml` and the brochure name only the made-up Bayside Netball Club, or say "your club".

## Build 1475 (27 December 2026)

After #523 to #531 (the selections review and its two process guides). Each of those pull requests retook its own pictures, so only `opening`, `sign-in` and `me-safety`, which show the build, were taken again. The three Video tutorials pictures were retaken and compared: nothing in them had changed, because their sample clubs have Selections off. The Selections row of the "Who can see what" table had grown to a full page, so it is now seven short rows with the same facts.

## Build 1542 (2 January 2027)

After #533 to #556 (the selectors' answers and the auditor's comparison, selector mode, Me & Help, the seven new process guides, Finish game, and Sign out for one phone). Most of those pull requests retook their own pictures. To find what they missed, every picture with a script was taken again (`guide-cuts.py`, `guide-tabs.py` and `member-tabs.py`, about 535 in all, 10 minutes) and compared with the guide's, and each one that differed by more than its dates was looked at.

- Retaken for the build number: `opening` (rows 286 to 1686 of firstpass.mjs `intro-thunder-1100`), `sign-in` and `me-safety`.
- Retaken because the app had moved on: `me-help`, `me-video-tutorials` and `video-tutorials` (more videos), `member-guest-check` (a guest who is a selector needs a check), `team-no-squad` (Not selected this time), `audits-summaries` (the Compare tab), `admin-assessments-follow-up` (the auditor's two answers) and `admin-assessments-audit-selectors` (video as a kind of observation).
- Fixed on the way: `optional-squads.mjs` answers that no proposed team is waiting (the page came out blank), `guide-tabs.py` opens the coaches' playlist, not everyone's (both have 13 videos now), and the three audit report cuts in `guide-cuts.tsv` start at their new rows.
- Not from these scripts, so their rows here don't fit: `assessments-propose`, `audits-round`, `audits-sign-off`, `cut-squad` and `name-team-proposed`, which are scaled by hand (README, "Selectors agree and the auditor compares"). `family-guardian` comes from `guide-cuts.py`; the `guide-tabs.py` one has an empty calendar.
