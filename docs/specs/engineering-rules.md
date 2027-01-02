# Engineering rules

**Rule prefix:** ENG

## Intent

These are the standing rules for every change to FirstPass HQ, whatever area it touches. They exist because the app holds children's records for real clubs: a migration that loses data, a table left open, or a change that quietly drops a test can't be undone after the fact. Most of them were set after something went wrong, and each is now held by a check that fails on the branch. `AGENTS.md` carries the working detail (commands, how to run things); this spec says what the rules are, who set them and what enforces them. Where the two differ, this spec wins unless Matt says otherwise.

## Rules

### ENG-1 Migrations are safe on production and never lose data without Matt's permission
Migrations are additive by default: new tables, new nullable columns or columns with defaults, new functions, new policies, run in one transaction and safe to re-run. `drop table`, `drop column`, `drop schema`, `truncate`, a `delete` or `update` that removes or overwrites existing rows, and a column type change that can lose values are written only after Matt says yes to that change; the data is moved or copied first, and the pull request says exactly what would be lost. Only Matt gives that permission, by adding the `data-loss-approved` label to the pull request before he merges it, or by running Deploy migrations by hand with "Allow data loss" ticked. Nobody else adds the label, ticks the box or weakens either check. Every migration is tested against Postgres loaded with realistic data, and row counts are unchanged.
- Decided: Matt, 7 October 2026 (#22, #23, #36); the label 15 October 2026 (#126); row counts 18 October 2026 (#150)
- Code: `scripts/check-migrations.py`, `scripts/check-data-loss-approval.py`, `scripts/check-row-counts.sh`, `.github/workflows/check-migrations.yml`, `AGENTS.md::Database migrations (Supabase)`
- Tests: `scripts/test-check-row-counts.sh`, `scripts/test-deploy-migrations.sh`

### ENG-2 Migrations deploy on merge, to test first
Deploy migrations runs `supabase db push` after a merge to main: to the test project first and to live only if test worked, and only when the data-loss check passes (ENG-1). A merge while Actions minutes are used up deploys nothing until the workflow is run again.
- Decided: Matt, 7 October 2026 (#22, #23); test first 8 October 2026 (#50, #53)
- Code: `.github/workflows/deploy-migrations.yml`, `scripts/deploy-migrations.sh`
- Tests: `scripts/test-deploy-migrations.sh`

### ENG-3 Every new table grants its access explicitly, and only what a rule backs
Since 30 October 2026 Supabase gives new tables no access at all. Every new table in `public` grants its own access in the migration that creates it, beside `enable row level security` and its policies: `authenticated` gets only the actions (`select`, `insert`, `update`, `delete`) that a row level security rule decides for it, so row level security is never the only lock, and never `truncate`, `references` or `trigger`; `service_role` all; `anon` nothing; or the table is closed to members with `revoke all` when the app reaches it only through functions (and is listed in the grants test). A `serial` column's sequence is granted to the same roles; `generated always as identity` is preferred. A security check refuses a new table or sequence no grant or revoke names, and functions that expose data.
- Decided: Matt, 14 December 2026 (flaw 2 of the architecture review, `docs/architecture/review-2026-12-05.md`): grant only the actions a rule backs; unused grants removed by `20261214000000_grants_only_where_rules.sql`
- Superseded: "`authenticated` gets what the app needs", which the guidance read as usually `select, insert, update, delete` (Matt, 21 and 22 October 2026, #165, #167), because 40 tables were left granted actions no rule decided
- Code: `scripts/check-migration-security.py`, `supabase/migrations/20261214000000_grants_only_where_rules.sql`
- Tests: `supabase/tests/table-grants.sql::every grant signed-in members hold has a rule for that action`, `supabase/tests/table-grants.sql::every table has row level security on`, `supabase/tests/table-grants.sql::tables reached through functions stay closed to signed-in members`, `supabase/tests/table-grants.sql::signed-out visitors get no table`, `scripts/test-check-migration-security.py`

### ENG-4 One version number per migration, and merged migrations are never edited
Each migration has its own version number (the digits before the first `_`), checked against main and every open pull request, because two files with one number stop every deploy after them. A merged migration is never edited: a fix is a new migration.
- Decided: Matt, 11 October 2026 (#85); open pull requests 19 November 2026 (#249, #250, after #246 and #247 clashed)
- Code: `scripts/check-migration-clashes.py`, `.github/workflows/check-migrations.yml::Merged migrations are not edited`
- Tests: `scripts/test-check-migration-clashes.py`

### ENG-5 One signature per database function
A function keeps its signature when it changes (`create or replace` with the same arguments), or the old one is dropped in the same migration: a second version with other arguments keeps the old body callable and can get round a new check. Pull requests that change the same functions merge one at a time, with a rebase between, so one never puts back another's older body.
- Decided: Matt, 12 October 2026 (#103, after #102 put back functions #101 had replaced)
- Tests: `supabase/tests/game-helper.sql::no overloads of the game functions`, `supabase/tests/game-recording-stand-down.sql::no second append_game_events overload`

### ENG-6 Every change ships tests, and CI runs them on every push
Every change includes tests that cover it well enough to make a strong regression suite. The Tests workflow runs on every push to every branch, merges to main included: lint, typecheck, Jest with a coverage floor that only goes up, the database tests, the browser smoke tests, the script tests and the spec and guide checks, so a failure shows on the branch before merge. Two groups skip a push that can't affect them: the browser smoke tests when it changes only files that never go into the web build (docs, the database, edge functions, scripts, tools, Markdown), and the tests of the repository's own scripts (the SQL runner across midnight, row counts, the club data export, the first admin code, the migration deploy, the demo club reset) when it changes no script, nothing under `supabase/` outside the edge functions, no asset and no workflow. When the changed files can't be worked out, everything runs. Tests are kept fast: no test grows with the number of feature switches or members, and the database test files run up to 4 at a time. When a change alters a rule a test checks, the pull request updates that test and says which expectations changed and why (and, where a spec rule changes, under Spec changes). A test is never skipped, deleted or weakened to get green. When CI fails, Matt is told what failed and what fixed it.
- Decided: Matt, 18 October 2026 (#148); every push again 22 November 2026; coverage floor #148; browser tests and script self-tests only when their files change, and the faster suite, Matt, 19 December 2026 ("Let's do them all apart from not running tests after merge", test suite review)
- Superseded: every step on every push, with no exceptions (22 November 2026 to 19 December 2026)
- Code: `.github/workflows/tests.yml`, `scripts/changed-areas.py`, `scripts/run-sql-tests.sh::SQL_TESTS_JOBS`, `package.json::coverageThreshold`, `docs/testing-strategy.md`
- Tests: `scripts/test-workflow-triggers.py`, `scripts/test-workflow-hygiene.py`, `scripts/test-changed-areas.py`, `scripts/test-run-sql-tests.sh`

### ENG-7 Access is tested for every kind of member, both ways
A new access rule is tested for every kind of member in `docs/testing-strategy.md`, allowed and refused, in the database and on screen. Database tests use the PASS/FAIL style of `record-access.sql` and catch expected errors with `pg_temp.fails`. Every table has role checks in `role-table-access.sql`: what each kind of member reads, that direct writes are refused, or that nobody reaches it outside functions; the test fails when a table is missing. A change to the child-safety and access rules listed in `stryker.config.json` runs the mutation tests first and reaches 95% or more. The 200-member club and two-saves-at-once tests run by hand before merging a change to the access rules or a save function they cover. Neither the mutation nor the scale tests run on their own without Matt's yes.
- Decided: Matt, 18 and 19 October 2026 (#150, #156, #158); every table covered, Matt, 14 December 2026 ("All meant the table coverage")
- Code: `stryker.config.json`, `.github/workflows/mutation-tests.yml`, `scripts/mutation-score.py`, `.github/workflows/scale-tests.yml`, `docs/testing-strategy.md`
- Tests: `src/__tests__/route-guards-roles.test.tsx::covers every member screen on disk, so a new screen must be placed in it`, `supabase/tests/role-table-access.sql::every table has role checks in this file`, `supabase/tests/large-club.sql`, `supabase/tests/concurrency.sql`, `scripts/test-mutation-workflow.py`

### ENG-8 Packages, Expo and native code
Expo changes every SDK release, so code that touches Expo, EAS or React Native follows the documentation for the SDK in `package.json`, not memory. Packages are added with `npx expo install`. The `ios/` and `android/` folders are generated and never edited; native behaviour is set in `app.json` and config plugins. Dependabot proposes updates weekly; a major update never merges without green Tests. The Security audit fails on any high or critical advisory not listed in `.github/known-vulnerabilities.json`, which takes an advisory only when no fixed release exists, with the reason it can wait, until a fix ships.
- Decided: Matt, 18 October 2026 (security audit, #148); Dependabot 24 October 2026 (#184), weekly 28 November 2026 (#333); majors after #192 (27 October 2026)
- Code: `AGENTS.md::Expo has changed`, `scripts/check-cves.py`, `.github/known-vulnerabilities.json`, `.github/dependabot.yml`, `.github/workflows/security-audit.yml`
- Tests: `scripts/test-dependabot-config.py`, `scripts/test-dependency-floors.py`

### ENG-9 The newest Supabase CLI, pinned the same everywhere
The workflows run the newest Supabase CLI release, pinned with `version:` on every `supabase/setup-cli` step and bumped together in one pull request when a new release is out, after checking the dry run still lists `migrations` with it. Check migrations alone runs `latest`. A new major version is proved on the test project before the pins move. Since version 3 the deploy script names the linked project with `--remote`, and every function deploy in a workflow passes `--yes`, because the CLI works on a local database and refuses to change a hosted project from a workflow otherwise.
- Decided: Matt, 15 October 2026 (#125); version 3 proved on the test project first, Matt, 13 December 2026 (#448)
- Code: `AGENTS.md::Supabase CLI version`, `scripts/deploy-migrations.sh`
- Tests: `scripts/test-supabase-cli-pins.py`, `scripts/test-deploy-migrations.sh`

### ENG-10 Dates follow the club, and tests don't depend on the day
The database and the app use the club's day (CLUB-6), never the UTC day or Perth written in. A test that depends on today's date pins it; CI runs in UTC. The database tests survive a run that crosses midnight by building the database again.
- Decided: Matt, 22 November 2026 (#278); midnight runs 17 November 2026 (#222)
- Code: `scripts/run-sql-tests.sh`
- Tests: `supabase/tests/club-time-zone.sql::no function uses the UTC day or names Perth`, `scripts/test-run-sql-tests.sh::a run on one day does not rebuild`

### ENG-11 No secrets or real club data in a repository
No key, token, password, `.env` file, signing file or real member's data is committed to any FirstPass repository; screenshots and fixtures use sample people only. Supabase anon keys are public by design, so row level security is what protects each club's data. A build uploads the app, never `.env` or signing files.
- Decided: Matt, 22 November 2026 (repositories made public after a full secrets scan)
- Code: `.gitignore`, `.easignore`, `scripts/check-secrets.py`
- Tests: `scripts/test-check-secrets.py`, `scripts/test-build-upload.py`
- Tests: none: no check yet for real members' data in screenshots or fixtures, or for secrets in the other FirstPass repositories

### ENG-12 Pull requests say what they change and how it ships
A pull request describes what changed and why, lists any spec rules it changes under **Spec changes** (docs/specs/README.md), includes screenshots when it changes a screen, updates the user guide for anything a member sees (DOC-1), and says whether the change goes out as an OTA update or needs a new build, and what must run first (REL-1).
- Decided: Matt, 7 October 2026 (screenshots); 1 December 2026 (OTA or build); 3 December 2026 (specs as the source of truth)
- Tests: not testable: what a pull request description says

### ENG-13 Live secrets only in the production environment, from main
The secrets that can change the live club or every installed app (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `EXPO_TOKEN`, `DEMO_PASSWORD`, `PURGE_SECRET`) are kept only in the GitHub **production** environment, which only `main` can use, never as repository secrets. Every workflow job that reads one runs in that environment, so no other branch can use them; builds, updates, data checks, the demo club reset and every deploy run from main only.
- Decided: Matt, 13 December 2026 (security audit run 2, setting D; "Ok" to doing C and D first)
- Code: `.github/workflows/ota-update.yml`, `.github/workflows/beta-build.yml`, `.github/workflows/deploy-migrations.yml`, `.github/workflows/data-checks.yml`, `.github/workflows/reset-demo-club.yml`, `docs/environments.md::Live secrets`
- Tests: `scripts/test-workflow-environments.py`

### ENG-14 Screens ask everything at once, and a screen's database answers never check every member
Screens stay quick at a club's size by waiting as few times as they can for the club's database, which is about 90 ms away from a phone in Perth for every wait whatever it then does. Opening the app waits two trips: the member's sign-in details, then everything Today, the hubs and Me show, asked all at once. Moving to a tab, or opening a page from one, waits one. Each main screen has a budget of trips and questions for each kind of member in `src/__tests__/screen-speed.test.tsx`; a change that needs more raises the budget in the same pull request and says why, and asks its new question beside the others, not after them, wherever it can. A database function a screen calls first narrows the club to the people who could possibly qualify (the member and their children; a post's holders and the admins), then makes its per-person checks on those only, never on every member of the club; a rewrite for speed gives the same answers as before, which a test proves by keeping the old function word for word and comparing.
- Decided: Matt, 21 December 2026 ("They do sometimes, yes. Go", thread "Measure and fix slow screens": screens sometimes feel slow; measure them at the 200-member sample club, fix the worst, and add a light check to CI; no larger-club testing, the club is 60-70 people)
- Code: `src/lib/auth.tsx::INITIAL_SESSION`, `src/lib/use-events.ts::fetchCalendars`, `db:safeguarding_post_member_ids`, `db:wellbeing_flag_people`, `db:my_flagged_athletes`, `db:wellbeing_flag_alerts`, `db:community_hours_home`, `db:community_hours_tracker_home`, `db:community_opportunity_waiting`, `db:safeguarding_post_acting_people`, `db:safeguarding_contacts`, `docs/screen-speed.md`
- Tests: `src/__tests__/screen-speed.test.tsx`, `supabase/tests/today-speed.sql`, `src/lib/__tests__/auth.test.tsx::loads the member once when the app opens, not again for the session it opened with`
- Why: measured on 21 December 2026, Today waited 2 to 3 seconds for every member (22 seconds for an admin when many check-ins were low) on two database answers that asked a question of every member of the club, and asked the member's sign-in details twice; see `docs/screen-speed.md`.
