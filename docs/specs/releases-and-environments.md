# Releases and environments

**Rule prefix:** REL

## Intent

Matt publishes builds and updates himself, on his own schedule, and real clubs will depend on the app, so releasing has to be predictable: every merge says what it needs to reach members, nothing goes out on its own except database changes that passed every check, and a build can't ship with the wrong club's settings. The live club's data is never used for trying things out. GitHub Actions minutes are limited, so long runs are deliberate.

## Rules

### REL-1 Every merge says how it reaches members
After every merge, Matt is told straight away whether the change can go out as an OTA update (JavaScript and assets only, the same fingerprint runtime version) or needs a new beta build (a new package with native code, an Expo or package upgrade that changes the fingerprint, `app.json` or a config plugin, how the app registers for push), and whether a database deploy or another workflow (an edge function deploy, Publish guides) must run and be green first. Every pull request says the same in its description.
- Decided: Matt, 1 December 2026 ("After I merge, always tell me if I can do an OTA for the change. Or if it required a beta build"; project rule)
- Code: `docs/environments.md::Will installed apps run it?`, `scripts/publish-update.sh`
- Tests: `scripts/test-publish-update.sh::an update from main is published`, `scripts/test-ota-update-workflow.py`
- Guide: [Which version you have](../user-guide.md#which-version-you-have)
- Manual: `install-and-open`

### REL-2 OTA updates go out by hand, from main, only to builds that can run them
The OTA update workflow runs only when someone presses Run workflow; nothing is published on its own after a merge. Every update, production or preview, comes from main only, since the Expo token is kept in the production environment (ENG-13). Before publishing, it works out the code's runtime version and stops unless each platform has a finished build on that channel with the same one, and it builds the update with the channel's live settings, never a `.env` address or the demo club on the live project. Publishing on merge and EAS Update code signing are not built.
- Decided: Matt, 27 November 2026 (#330); fingerprint runtime 7 October 2026 (#35); preview updates from main too, Matt, 13 December 2026 (security audit run 2, setting D)
- Superseded: a preview update could come from any branch (27 November 2026, #330), replaced 13 December 2026 when the Expo token moved into the production environment
- Code: `.github/workflows/ota-update.yml`, `scripts/publish-update.sh`, `app.json::fingerprint`
- Tests: `scripts/test-ota-update-workflow.py`, `scripts/test-publish-update.sh::a demo club on the live project is refused`, `scripts/test-publish-update.sh::it uses the live project`
- Guide: [Which version you have](../user-guide.md#which-version-you-have)
- Manual: `install-and-open`
- Not built: publishing on merge to main; EAS Update code signing.

### REL-3 A build can't ship without the live club's settings
Beta builds run on EAS from the Beta build workflow. Every build first runs `scripts/check-build-settings.js`, which stops a build whose EAS environment lacks the live club's address and key or has a wrong one (an app built without them stops the moment it opens, while the build stays green). It runs before packages are installed, so it uses only Node's own modules. `.easignore` keeps the guides, PDFs and git history out of the upload and repeats every `.gitignore` line.
- Decided: Matt, 18 November 2026 (#232, after the first signed builds crashed on opening)
- Code: `scripts/check-build-settings.js`, `.easignore`, `.github/workflows/beta-build.yml`, `docs/beta-builds.md`
- Tests: `scripts/test-check-build-settings.py`, `scripts/test-build-upload.py`, `scripts/test-store-build.py`
- Guide: [Which version you have](../user-guide.md#which-version-you-have)
- Manual: `install-and-open`

### REL-4 Builds are numbered by main
A build number is the number of commits on main (`git rev-list --count`), and the Tag build workflow tags each one `build-N`. The app shows its version and build (UI-5); the PDFs are numbered the same way (DOC-4).
- Decided: Matt, 16 October 2026 (build tags); 7 October 2026 (numbering)
- Code: `.github/workflows/tag-build.yml`, `scripts/write-build-info.js`
- Tests: `scripts/test-write-build-info.sh`, `scripts/test-publish-update.sh::it carries the build number of main`
- Guide: [Which version you have](../user-guide.md#which-version-you-have)
- Manual: `install-and-open`

### REL-5 Test, live and the demo club
The app talks to the live project (real members, preview and store builds) or a test project (sample people, Expo Go on a computer). Real members are never copied into a test project, and sample data is never loaded into the live one. Database changes deploy on merge, to test first and live only if test worked (ENG-2). Each club is its own project (SIGN-1); test clubs 2 and 3 stay off unless `TEST_CLUBS` is set. The demo club is for store reviewers and testers and never holds real data (SIGN-8).
- Decided: Matt, 8 and 15 October 2026 (#50, #53, #124); test clubs off 1 November 2026 (#199)
- Code: `docs/environments.md`, `.github/workflows/deploy-migrations.yml`, `supabase/test-data.sql`
- Tests: `scripts/test-workflow-test-clubs.py`, `scripts/test-deploy-migrations.sh`, `scripts/test-reset-demo-club.sh`
- Guide: [Signing in](../user-guide.md#signing-in)
- Manual: `install-and-open`
- Not built: removing the test project, with the demo club's project as the first stop for deploys (Matt, 30 November 2026; #344 open).

### REL-6 Edge functions deploy themselves when they merge
Each edge function (PlayHQ, Purge expired injuries, Apple revoke, Game stats, Calendar feed, HQ connector) has its own deploy workflow. It runs by itself when the function's code or its workflow merges to main, and Matt can also run it by hand. It first waits for that commit's database deploy (Deploy migrations) to finish green, and stops if it failed, so a function never reaches a database that lacks what it calls; then it deploys to the test project, and to live only if that worked. Tests type-checks every function on every push. The HQ connector deploys itself to the demo club only; it reaches the live club only when Matt runs it by hand with "Where" set (AI-1, demo club first). The nightly clean-up runs on a GitHub schedule (REC-3).
- Decided: Matt, 14 December 2026, thread "Draw architecture and data model diagrams" ("Let's fix 4 and 5", flaws 4 and 5 of `docs/architecture/review-2026-12-05.md`): wait for the database deploy, then test, then live
- Superseded: "to the live and test projects together" (Matt, 14 December 2026, thread "Review docs and specs against the code", "Every function deploys itself"), which is otherwise kept
- Decided earlier: Matt, 14 December 2026, thread "Review docs and specs against the code" ("Every function deploys itself")
- Superseded: "Each edge function has its own deploy workflow that Matt runs after a change to it merges; the after-merge note names it (REL-1)." Matt, October and November 2026, as each function was added (#39, #115, #221, #273, #331); the HQ connector, 8 December 2026 (#414). In practice PlayHQ and Purge expired injuries already deployed on merge.
- Code: `.github/workflows/playhq-function.yml`, `.github/workflows/purge-expired-injuries.yml`, `.github/workflows/revoke-apple-function.yml`, `.github/workflows/game-stats-function.yml`, `.github/workflows/calendar-feed-function.yml`, `.github/workflows/hq-mcp-function.yml`, `scripts/wait-for-database-deploy.py`, `.github/workflows/tests.yml`
- Tests: `scripts/test-workflow-triggers.py`, `scripts/test-wait-for-database-deploy.py`, `supabase/functions/playhq/__tests__`, `supabase/functions/game-stats/__tests__`, `supabase/functions/calendar-feed/__tests__/feed.test.ts`, `supabase/functions/revoke-apple/__tests__/revoke.test.ts`, `supabase/functions/purge-expired-injuries/__tests__/purge.test.ts`

### REL-7 Long runs go on GitHub, and Actions minutes are spent deliberately
Full test suites, builds and anything over 10 minutes run on GitHub from a pushed branch, and their checks are read there; short runs (the tests a change touches, lint, typecheck) run locally. HQ's repository is public for now, because the account's private Actions minutes ran out (Matt, 14 December 2026); a public repository's minutes are free, but the rules here stay, ready for when it goes private again. Studio is public too (Matt made it public again, 2 January 2027). Vantage and Vision's is private (GitHub, checked 2 January 2027), so its minutes count. Mutation, scale and data-check workflows run only by hand, and no workflow is made to run on its own (on push, pull request or a schedule) without Matt's yes. Ask Matt again where long runs go after 25 December 2026.
- Decided: Matt, 2 January 2027 (the Vantage and Vision repository stays private: "Keep it private")
- Decided: Matt, 19 October 2026 (minutes are limited; mutation and scale tests by hand); 25 November 2026 (long runs on GitHub); repositories private again 2 December 2026; HQ and Vantage public for now, 14 December 2026 ("I've run out of GitHub minutes so they have to stay public for now")
- Code: `.github/workflows/mutation-tests.yml`, `.github/workflows/scale-tests.yml`, `.github/workflows/data-checks.yml`, `.github/workflows/tests.yml`
- Tests: `scripts/test-workflow-triggers.py`

### REL-8 Testers and the stores
The app is not live yet: a pilot with one team comes first. iPhone and iPad testers use the external TestFlight group "FirstPass Helpers" through a public link; Android testers use Google Play's closed test. Store answers are in `docs/store/` (DOC-7). Nobody under 13 signs in this year, and the stores are told 13 and over (CS-3).
- Decided: Matt, 16 November 2026 (pilot first, year-end launch plan); TestFlight public link 1 December 2026 (#291); 13 and over 18 November 2026 (#225)
- Code: `docs/testflight-external-testing.md`, `docs/play-closed-testing.md`, `docs/store/README.md`
- Tests: `scripts/test-store-build.py`
- Guide: [Signing in](../user-guide.md#signing-in)
- Manual: `install-and-open`
