# Sign-in, finding the club and joining

**Rule prefix:** SIGN

## Intent

There is one store app, FirstPass HQ, for every club. Each club has its own Supabase project, picked by its club code, so clubs' data are kept apart. Members sign in with Google or Apple, never a password the app keeps, and ask to join; an admin approves them. This is the HQ side of the cross-product conventions in `docs/new-app-conventions.md`, which every FirstPass repo follows.

## Rules

### SIGN-1 One app, a project per club
FirstPass HQ is one app in the stores. Each club has its own Supabase project, and the app reaches it through the club's code, so one club can never read another's data. The app takes on the club's name, logo and colours once a club is picked, and never shows another club's saved look.
- Decided: Matt, 9 October 2026 (#71: "One FirstPass HQ app: pick the club by code"); architecture review `docs/architecture-review-2026-10-13.md`
- Code: `src/lib/club-choice.tsx`, `src/lib/club.tsx`, `src/lib/supabase.ts`, `docs/new-app-conventions.md`
- Tests: `src/lib/__tests__/club-choice.test.tsx::has no club and connects to nothing until a code is entered`, `src/lib/__tests__/club.test.tsx::never shows another club’s saved look`, `src/lib/__tests__/auth.test.tsx::signs nobody in until a club is picked`
- Guide: [Find your club](../user-guide.md#find-your-club)
- Manual: `find-your-club`, `clubs-kept-apart`

### SIGN-2 Finding the club
On first open the app asks for the club's code (case and spaces ignored). A member in more than one club picks from Your clubs (with each club's logo) every time the app opens, unless they ticked Remember my choice; a club can be swiped off the list. With one club the app goes straight in. Members can switch clubs.
- Decided: Matt, 9 October 2026 (#72); logos #241; swipe off #335; ask on opening with Remember my choice 2 December 2026 (#368)
- Code: `src/lib/club-choice.tsx`, `src/app/choose-club.tsx`
- Tests: `src/lib/__tests__/club-choice.test.tsx::with more than one club, connects to none so the member picks from Your clubs`, `src/lib/__tests__/club-choice.test.tsx::with more than one club, opens straight into the remembered club`, `src/lib/__tests__/club-choice.test.tsx::ignores case and spaces in the code, connects and remembers it`, `e2e/specs/signed-out.spec.ts::with no club picked, the app asks to find your club`
- Guide: [Belonging to more than one club](../user-guide.md#belonging-to-more-than-one-club)
- Manual: `find-your-club`, `more-than-one-club`

### SIGN-3 Sign in with Google or Apple
Members sign in with Google, or with Apple on an iPhone (native, where Apple says it's available). The app keeps no passwords. The one use without a sign-in is a club tablet in selector mode, which a guest opens with a PIN (SEL-37, SEL-38). Sign in with Apple is required by the App Store because Google is offered. A signed-out link to a member screen opens sign-in. The session is kept in the device's secure store. **Sign out** ends the sign-in on that device only: the member's other phones, and FirstPass Vantage and Vision, stay signed in.
- Decided: Matt, 2 January 2027 (Sign out: "Only that phone")
- Superseded: until 2 January 2027 Sign out ended the member's sign-in to the club on every device, Vantage and Vision included (how the app was built, never decided)
- Decided: Matt, 7 October 2026 (#1); Apple removed #10 and brought back on iPhone 17 November 2026 (#219); secure session #90
- Code: `src/lib/sign-in.ts`, `src/lib/auth.tsx`, `src/lib/secure-session-store.ts`, `src/app/sign-in.tsx`, `src/app/auth-callback.tsx`
- Tests: `src/lib/__tests__/sign-in.test.ts::asks for Google, returning to the app’s auth-callback, and opens it in the browser itself`, `src/lib/__tests__/sign-in.test.ts::on an iPhone where Apple says it is available`, `src/lib/__tests__/auth.test.tsx::signs out of this device only (Matt, 2 January 2027)`, `src/__tests__/sign-in-screens.test.tsx`, `e2e/specs/signed-out.spec.ts::a signed-out deep link to a member screen opens sign-in`
- Guide: [Signing in](../user-guide.md#signing-in)
- Manual: `install-and-open`

### SIGN-4 Asking to join
A new member asks to join in short steps: name, the role they're asking for, date of birth (CS-1), a parent's email for a child, and the club password if the club set one. The password is stored as a bcrypt hash; wrong tries are counted. An admin approves or turns the request down with a reason (ACC-13); admins are told of new requests. A join request opens at the action, not the member list.
- Decided: Matt, 7 October 2026 (#2, #16 club password, #21 admins told); short steps 1 December 2026 (#347); to-do opens at the action #235
- Code: `db:submit_join_request`, `db:admin_set_join_password`, `db:join_password_required`, `db:notify_admins_of_join_request`, `src/lib/join-request.ts`, `src/lib/join-steps.ts`, `src/app/join.tsx`
- Tests: `supabase/tests/admin-seasons-and-teams.sql::stored as a bcrypt hash of the trimmed password`, `supabase/tests/join-age.sql::the wrong tries are still counted`, `src/lib/__tests__/join-steps.test.ts`, `src/lib/__tests__/join-request.test.ts`, `src/__tests__/join-screen.test.tsx`, `src/__tests__/join-request-screen.test.tsx`, `e2e/specs/admin-approve.spec.ts`, `e2e/specs/admin-todo-approve.spec.ts`
- Guide: [Ask to join the club](../user-guide.md#ask-to-join-the-club)
- Manual: `ask-to-join`, `approving-members`

### SIGN-5 Inviting members
Admins invite members with a link or QR code that opens the club in the app.
- Decided: Matt, 9 October 2026 (#72)
- Code: `src/app/admin/invite.tsx`
- Tests: `src/__tests__/admin-club-setup-screens.test.tsx`
- Guide: [Inviting members](../user-guide.md#inviting-members)
- Manual: `inviting-members`

### SIGN-6 A new club's first admin uses a one-time code
A new club's first admin is made with a one-time setup code from `scripts/first-admin-code.sh`: XXXX-XXXX-XXXX without look-alike letters, lasting 7 days unless told otherwise, one open code at a time. The person signs in and enters it; five wrong codes lock them out for up to an hour. Once the club has an admin, no code can be made or used. No database script is run by hand.
- Decided: Matt, 18 November 2026 (#237)
- Code: `db:issue_first_admin_code`, `db:claim_first_admin`, `db:first_admin_setup_open`, `scripts/first-admin-code.sh`, `src/lib/first-admin.ts`
- Tests: `supabase/tests/first-admin-setup.sql::a code looks like XXXX-XXXX-XXXX, without letters that look alike`, `supabase/tests/first-admin-setup.sql::after five wrong codes: locked out, even with the right code`, `supabase/tests/first-admin-setup.sql::the same code, a second person: refused, the club has an admin`, `supabase/tests/first-admin-setup.sql::a club with an admin: no code can be made`, `scripts/test-first-admin-code.sh`, `src/lib/__tests__/first-admin.test.ts`
- Guide: [Setting up a new club](../user-guide.md#setting-up-a-new-club)
- Manual: `new-club-setup`

### SIGN-7 A new club's setup list
A new club's first admin gets a list of what to set up, in the order it's best done, each step opening its own screen and ticked when done: name and logo, time zone and season start, two admins, safeguarding posts and the governing body, squads and teams, and so on. The time zone and season start step ticks once an admin has chosen the month the season starts: every club starts on Perth and May, so neither shows by itself that anyone looked. The list is the first thing in the Club tab's Club setup area. `docs/new-club-setup.md` is FirstPass's side.
- Decided: Matt, 1 December 2026 (#351); season start, and first in Club setup, Matt, 22 December 2026 ("Is the season start date part of the initialisation? “Set up your club” should also be top of the club setup submenu items")
- Code: `src/lib/club-setup.ts`, `docs/new-club-setup.md`, `db:club_season_start_chosen`, `src/lib/club-areas.ts`
- Tests: `src/lib/__tests__/club-setup.test.ts::lists them in the order they’re best done, each opening its own screen`, `src/lib/__tests__/club-setup.test.ts::needs two admins`, `src/__tests__/club-setup-screen.test.tsx`, `src/lib/__tests__/club-setup.test.ts::needs an admin to have chosen the season’s start: every club has a time zone from the start`, `src/lib/__tests__/club-areas.test.ts::put an admin’s things in order, most used first`, `supabase/tests/report-gaps.sql::choosing May counts too`
- Guide: [Set up your club](../user-guide.md#set-up-your-club)
- Manual: `set-up-your-club`

### SIGN-8 The demo club
The Perth Pumpkins are a demo club for store reviewers and testers, with made-up members and a demo sign-in. "Reset demo club" puts it back as it was. It never holds real club data. Its 20 & Under team has one recorded game with made-up players, so a coach signed in to FirstPass Vision has a game to open; who may see it is the same as for any game (GAME-4).
- Decided: Matt, 18 November 2026 (#224, #227, #233); the demo club in Vision for closed testing, Matt, 25 December 2026
- Code: `src/lib/demo-sign-in.ts`, `supabase/demo-club-game.sql`, `scripts/check-demo-sign-in.sh`, `.github/workflows/reset-demo-club.yml`
- Tests: `src/lib/__tests__/demo-sign-in.test.ts`, `src/lib/__tests__/demo-club-look.test.ts`, `scripts/test-check-demo-sign-in.sh`, `scripts/test-reset-demo-club.sh`
- Guide: [Signing in](../user-guide.md#signing-in)
- Manual: `install-and-open`

### SIGN-9 One central sign-in is decided but parked
Matt chose sign-in design C (one central FirstPass identity, with Apple sign-in built once with it) for all products, and a FirstPass directory with one-button club creation. Both are parked to save money until he restarts them; the proof on a test club waits until after the pilot.
- Decided: Matt, 15 November 2026, cross-product review (design C); parked 19 November 2026
- Code: `docs/new-app-conventions.md::Rewritten for design C`
- Tests: `src/lib/__tests__/club-choice.test.tsx`
- Not built: central identity, directory, one-button club creation (see [parked-and-not-built.md](parked-and-not-built.md)).
