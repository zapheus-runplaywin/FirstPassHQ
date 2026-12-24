This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

Building a new FirstPass app, or changing how sign-in, club lookup or access works across products? Follow `docs/new-app-conventions.md`, the one copy of the conventions guideline for every FirstPass repo.

## Specifications: the source of truth

RULE (Matt, 3 December 2026): the specifications in `docs/specs/` are the source of truth for what the app does and why. They record every rule Matt has decided, who decided it and when, the code that carries it out, the tests that hold it, and the user guide section and manual feature that tell members. Nothing a decision depends on lives only in a chat or a project note.

- **Before changing an area, read its spec** (`docs/specs/README.md` lists them). Read `docs/specs/child-safety.md` for anything that touches children, and `docs/specs/roles-and-access.md` for anything that changes who can see or do what.
- **A change that keeps every rule** adds its new rule, code and tests to the spec in the same pull request.
- **A change that would break or alter a rule is a decision, not a refactor.** Stop and get Matt's yes first. Then update the rule with the new `Decided` line, keep the old one as `Superseded`, and list it under a **Spec changes** heading in the pull request. A pull request that changes what a spec describes without a Spec changes section is drifting and must not merge.
- **When the code and a spec disagree, the spec wins:** the code is a bug or an undeclared change. Fix the code or ask Matt; never quietly edit the spec to match the code.
- `docs/specs/engineering-rules.md` holds the rules below with their reasons and checks. `scripts/check-specs.py` fails a branch when a spec points at a file, test, database function, guide heading or manual feature that no longer exists, when a database test, browser test or edge function is cited by no spec, or when the count of known gaps changes; `scripts/check-guide-builds.py` fails it when the user guide would no longer build into the role guides and manual.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npm test                    # Jest unit tests
scripts/run-sql-tests.sh    # database tests (needs a local Postgres 16, see "Tests")
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint, typecheck and the tests before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

`.easignore` decides what a build copies up to Expo, and EAS reads it instead of `.gitignore`: repeat every new `.gitignore` line in it, and keep `.git` and `/docs` in it so builds stay small (`scripts/test-build-upload.py`; `docs/beta-builds.md`, "What goes up to Expo").

Every EAS build first runs `scripts/check-build-settings.js` (the `eas-build-pre-install` script in `package.json`). It stops a build whose EAS environment lacks the live club's address and key, or has a wrong one: an app built without them stops the moment it opens, and the build stays green. It runs before packages are installed, so keep it to Node's own modules, and keep it in the upload (`scripts/test-check-build-settings.py`; `docs/beta-builds.md`, "What a build checks first").

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## No snatching

RULE (Matt, 17 December 2026; `docs/specs/app-design.md`, UI-12): keep the user in control. Never move a screen's scroll position, focus or view unless the person has just done something that asks for it (a tap, sending, opening a field). Loading, refreshing, timers and content changing size never move them: when content gets shorter, keep its space (`src/components/keep-height.tsx`) rather than letting the screen jump. `src/__tests__/no-snatching.test.ts` counts every place the app scrolls or focuses from code, with what the person did to cause it; a new one goes there with its reason.

## Database migrations (Supabase)

RULE: migrations must be safe to run on the production database and must never throw away data without Matt's explicit permission.

- Migrations are additive by default: new tables, new nullable columns or columns with defaults, new functions, new policies.
- Every new table in `public` grants its own access in the migration that creates it, next to `enable row level security` and its policies. Since 30 October 2026 Supabase gives new tables no access at all, so a table nobody grants can't be reached from the app. Grant `authenticated` only the actions that a row level security policy decides for it (a table with only a read policy gets only `select`; never `truncate`, `references` or `trigger`), so row level security is never the only lock (Matt, 14 December 2026; `supabase/tests/table-grants.sql` fails any grant with no policy behind it), `service_role` `all`, and never `anon`; grant `usage` on the sequence of any `serial` column to the same roles (prefer `generated always as identity`, which needs no sequence grant); or `revoke all ... from public, anon, authenticated` when the app reaches the table only through functions. `scripts/check-migration-security.py` refuses a new table or sequence that no grant or revoke names, and `supabase/tests/table-grants.sql` lists the tables reached only through functions.
- Never write any of these without Matt saying yes to that specific change first: `drop table`, `drop column`, `drop schema`, `truncate`, a `delete` or `update` that removes or overwrites existing rows, or a column type change that can lose values.
- When a change needs one of those, move or copy the data first, say in the PR exactly what would be lost, and wait for permission before merging.
- Never edit a migration that has already been merged. Fix things with a new migration.
- Give every migration its own version number (the digits before the first `_`): check main and every open pull request first. "Check migrations" stops a version that main or another open pull request already uses (`scripts/check-migration-clashes.py`), because two files with one number stop every deploy after them (#246 and #247, 19 November 2026).
- Write migrations so they can be re-run or fail cleanly: run them in one transaction, and use `if not exists` / `create or replace` where it fits.
- Test every migration against a local Postgres loaded with realistic data before opening the PR, and confirm row counts are unchanged: `scripts/check-row-counts.sh` does this on the sample data, and "Check migrations" runs it on every pull request. Add or update its tests in `supabase/tests/` (see "Tests").
- Migrations deploy automatically: `.github/workflows/deploy-migrations.yml` runs `supabase db push` after a merge to main. It and the pull request check run `scripts/check-migrations.py`, which stops anything that can lose data.
- Only Matt gives permission for data loss: he adds the `data-loss-approved` label to the PR before merging it. After the merge, the deploy goes ahead when `scripts/check-data-loss-approval.py` confirms Matt added that label to the PR that added each flagged migration and it was still there when the PR merged. Otherwise he runs "Deploy migrations" by hand with "Allow data loss" ticked. Never add that label, tick that box, or weaken either check yourself.
- A migration that adds or changes a table, column or link also redraws the architecture diagrams: run `scripts/build-data-model.py` (same local Postgres as the tests) and commit what it writes. A new table first goes into its area in `docs/architecture/data-model.json` with one line on what it holds; a new id column with no foreign key goes into `unenforced_links` there, or gets one. A new workflow, edge function, storage bucket or timed job is added to `docs/architecture/system.md`. "Tests" runs `scripts/build-data-model.py --check` and says what was missed (`docs/specs/docs-and-pdfs.md`, DOC-9). Never edit a file in `docs/architecture/data-model/` or `docs/architecture/inventory.md` by hand.

## Tests

RULE: every change includes tests that cover it well enough to make a strong regression suite, and CI runs them (Matt, 2026-10-18). A failure should show on the branch, before merge.

The test strategy, layers and the kinds of member every access test considers are in `docs/testing-strategy.md`. Role-based access is the priority: a new access rule is tested for every kind of member, both ways.

- The "Tests" workflow runs on every push to every branch: lint, typecheck, Jest (`npm test`, with a coverage floor in `package.json` that may only go up), the database tests (`scripts/run-sql-tests.sh`, up to 4 files at a time) and the browser smoke tests; keep `scripts/test-workflow-triggers.py` passing. Only the browser smoke tests and the script self-tests skip a push that can't affect them (`scripts/changed-areas.py`; `docs/specs/engineering-rules.md`, ENG-6). Keep every test's cost flat: never loop over every combination of feature switches or every member when a fixed sample proves the rule (one such loop took 26 minutes of every run by 19 December 2026). Tests whose first line is `-- Manual test` (the 200-member club in `large-club.sql` and two saves at once in `concurrency.sql`) are skipped there and run by hand: `scripts/run-sql-tests.sh large-club concurrency`, or the "Scale tests" workflow. Run them before merging a change to the access rules or to a save function they cover. Never make that workflow run on its own without Matt's yes.
- App logic goes in tests next to it, such as `src/lib/__tests__/<module>.test.ts`. Pin today's date in any test that depends on it; CI runs in UTC.
- Database changes get a file in `supabase/tests/`, named for the feature: who may call each function and who is refused, the rows it changes, and the child-safety and visibility rules. Copy the PASS/FAIL style of `record-access.sql`, and catch expected errors with `pg_temp.fails`, because any `ERROR` fails the run. Add sample people to `supabase/tests/setup/seed-members.sql` only when no existing one fits, and keep the existing ones working.
- Run them locally against Postgres 16: `PGHOST=localhost PGUSER=postgres PGPASSWORD=... scripts/run-sql-tests.sh [name ...]`.
- A change to the child-safety and access rules covered by the mutation tests (`mutate` in `stryker.config.json`) runs `npm run test:mutation` first (locally, or the "Mutation tests" workflow by hand) and reaches 95% or more. Never make that workflow run on its own (on push, pull request or a schedule) without Matt's yes: Actions minutes are limited.
- When a change alters a rule a test checks, update that test in the same pull request and say in the pull request which expectations changed and why. Never skip, delete or weaken a test to get green.
- The "Security audit" workflow (`scripts/check-cves.py`) checks npm packages for known vulnerabilities after every merge to main, weekly, and on pull requests that change packages. It fails on any high or critical advisory not in `.github/known-vulnerabilities.json`. Only add an advisory there when no fixed release exists, with the reason it can wait, and remove it once a fix ships.

## Supabase CLI version

RULE: always run the newest Supabase CLI release (Matt, 2026-10-15).

- The workflows pin the CLI with `version:` on each `supabase/setup-cli` step (Deploy migrations, PlayHQ function, Purge expired injuries, Apple revoke function, Game stats function, Calendar feed function, HQ connector function, Reset demo club, Data checks). When a newer release is out (the CLI prints "A new version of Supabase CLI is available", or check https://github.com/supabase/cli/releases), bump every pin to it in one pull request.
- `scripts/deploy-migrations.sh` reads the JSON from `supabase db push --dry-run --output-format json`. Before bumping, run that dry run with the new version against a local Postgres and confirm it still lists `migrations`.
- Since version 3 the CLI works on a local database unless a command says `--remote`, and it refuses to change a hosted project from a workflow without `--yes`. The deploy script passes `--remote`, and every `supabase functions deploy` in a workflow passes `--yes` (`scripts/test-supabase-cli-pins.py`). A new major version is proved on the test project first (Matt, 13 December 2026).
- Update any local or session copy of the CLI to the same release before using it.

## No social media features for children

RULE: the app is a club administration tool, not social media (see `docs/security/privacy-and-social-media-assessment-2026-10-13.md`). For members under 18 it must never have replies to messages (written answers of any kind) or direct messages, feeds, profile pictures or browsable profiles, following or friends, likes or sharing, or posts visible outside their own squads and teams.

- A message may ask one question with answers the sender sets: members pick one, once, with no free text; only the sender, the group's coaches and managers and the member's own parents see who answered what (assessment section 2, "Questions on messages").
- Any comment feature sits inside a coach-led squad or team, is about a coaching item, is readable by parents and guardians, and can be removed by coaches.
- Chat groups (Matt's yes and reassessment, 24 November 2026, assessment section 2, "Chat groups"): a member under 18 posts only in an automatic group of their own squad or team while one of its coaches is in it; every post in a group with a child is copied to the child's parents; a child with no verified parent or guardian has their groups hidden until one is linked, and a newly linked parent gets copies of the child's group posts; the group's coaches can hide any post from everyone but its author, the coaches and the author's parents (the text is kept). In groups admins set up, under 18s read only, and while one is in it nobody posts unless a coach or admin is in it too (Matt, 5 December 2026). A club captain under 18 may message the whole club, parents copied (Matt, 5 December 2026). Blocking (25 November 2026): a member under 18 can block anyone, an adult can't block a member under 18, a block never hides a parent's copy, and every block is told to admins and the safeguarding officers to follow up.
- Whole squad and team groups (Matt's yes and reassessment, 5 December 2026, assessment section 2, "Whole squad and team groups"): off until an admin turns one on for a squad or team, after a warning when it has under 18s; it holds that squad's or team's athletes, coaches, managers and physios and, unless the admin leaves them out, the verified parents of its under 18s. The under-18 rules above all apply (a child posts only while a coach is in it). Parents read only, except a verified parent of a child with no account, who posts and reacts for that child, named "Pat for Sam", only while a coach is in it, and only until the child turns 18 or has an account of their own (Matt, 5 December 2026); then the parent reads only. Turning a group off warns about unread posts and keeps every post.
- Reactions in chat groups (Matt's yes and reassessment, 1 December 2026, assessment section 2, "Reactions in chat groups"): seven set emoji (and the club's own, chosen by an admin from a set list), one per member per post, no text and no notifications. Off until an admin turns on **Reactions**; **Leave out groups with under 18s** is on by default and then no group with a member under 18 in it has reactions from anyone (parents and guardians don't count as under 18). Where an admin lets them in, a member under 18 reacts only where they may post, sees counts but never who reacted, and their parents see the child's reactions on their copy; no reactions on a hidden post. Neither switch is pilot-only.
- Files and photos in chat groups (Matt's ask and assessment, 9 December 2026, assessment section 2, "Files and photos in chat groups"): off until an admin turns on **Files and photos**; **Groups with under 18s** starts at **Leave out**, and then no group with a member under 18 in it has files or photos from anyone (parents and guardians don't count as under 18). An admin can choose **Adults send** (under 18s, and a parent posting for a child with no account, see but can't send) or **Under 18s send too** (only where they may post). A file reaches exactly who its post reaches, parents' copies included, and a hidden post's files go with it. Photos, PDF, current-format Office (.docx, .xlsx, .pptx) and text files only, never video or audio, up to 10 MB each; every photo is redrawn on the phone so its location and other EXIF data never leave it, and each file is checked to be what its name says (Matt, cyber risks, 9 December 2026).
- The milestones wall (Matt's yes and assessment, 11 December 2026, assessment section 2, "The milestones wall"): off until an admin turns on **Milestones**; nothing shows until an admin approves it. A child's milestone shows only while a verified parent has said yes, by first name and last initial, on the club's whole wall, seen by the club's approved members with a role (Matt, "Whole club, parent's yes kept", 11 December 2026, assessment redone); members under 18 see the same wall. For a child HQ suggests games and years only, never debuts; club records and goals reached are suggested for adults only, and members under 18 never see club records (assessment section 2, "Open club records", 12 December 2026). No likes, comments, replies, sharing, photos or notifications.
- Emoji pictures (Matt's ask and assessment, 17 December 2026, assessment section 2, "Emoji pictures"): a member picks one emoji from a set list of 104 (animals, sport, nature, transport, a few things; never a face, person, hand, flag or skin tone) to show in place of their initials, only where their name already shows. Adults always may; members under 18 only while an admin has turned on **Emoji pictures for under 18s**, which starts off, and turning it off hides every child's and deletes none. No photos, uploads or text, and tapping a picture opens nothing.
- A change that would break this rule needs Matt's explicit yes first, and the assessment is redone before it is built.

## User guide

RULE: `docs/user-guide.md` is the club's user guide, organised by role, with screenshots in `docs/user-guide/`. It must always match the app.

- Any pull request that adds, removes or changes something a member can see or do updates the matching guide sections, the role tables in sections 1 and 11, and any screenshot that no longer matches, in the same pull request.
- Child safety is critically important to club admins, boards, committees, parents and the sport's governing body. Any pull request that changes how the app protects children also updates section 12, "Child safety and safeguarding", which summarises every protection for those readers.
- Make screenshots with the tooling in `tools/screenshots/` (`shoot.mjs`, `serve.py`, fixtures; `fixtures/user-guide.mjs` covers screens only the guide uses; its README says how). Use sample people only, never real club data.
- Keep images as relative paths and `<img width="210">` tags so the guide prints to PDF cleanly. Crop screenshots to at most 1400 px tall.
- The role guides are published on the web by the "Publish guides" workflow, each as a page made for a phone and an AI-ready version in plain text (`docs/guides-web/`) and a PDF to print (`docs/pdfs/`), and the app's Help cards open the phone pages (`src/lib/guides.ts`; `docs/pdfs/README.md`, "Published guides"). A new role or a renamed guide changes all of them, a rebuild of the PDFs rebuilds the phone pages and AI-ready versions too, and `scripts/test-build-guides-site.py` keeps them in step.
- The PDFs in `docs/pdfs/` (role guides, product manual and brochure: one set, in FirstPass HQ's own look with a made-up club, never a club's own edition; Matt, 24 December 2026) are kept at the latest build and built from the guide and `tools/guides/manual.yaml` with `tools/guides/build-all.sh`. `scripts/check-guide-builds.py` builds every role guide and the manual on each push, so a guide change that would break the next PDF build fails on its branch (`docs/specs/docs-and-pdfs.md`).
- Describe what is merged, not what is planned.
