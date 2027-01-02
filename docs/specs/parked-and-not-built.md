# Parked, not built and decided against

**Rule prefix:** PARK

## Intent

Some ideas were designed and then parked, some were decided and not built yet, and some were decided against. They are kept here so nobody builds a parked idea by accident, rebuilds something Matt turned down, or loses a design that was already agreed. Nothing here is built until Matt says so; when he does, the idea moves into the spec for its area with his decision.

## Rules

### PARK-1 What clubs asked for that HQ doesn't do
Section 15 of the user guide lists what clubs asked for that HQ doesn't do today, so nobody expects it: selection decisions and appeals, risk and incident registers and an AGM pack, Strava, qualifications, KNEE warm-up tracking, media and photo consent, travel and tour forms, Microsoft Forms, written replies, overnight events, Sign in with Apple to HQ on Android or the web (Vantage and Vision have it, their AUTH-2), and a sign-in for athletes under 13. Each is decided on its own.
- Decided: Matt, 23 October 2026, customer review C13, R11, R12 and R14 (#182); community hours built as a tracker and taken off the list, 11 December 2026 (CH-1 to CH-9); its opportunities built and taken off too, with the waiting list, calendar and report left on it, 11 December 2026 (CH-10 to CH-16); the waiting list, calendar and report built and taken off, 12 December 2026 ("Go for part 3"; CH-17 to CH-19); testing results built and taken off the list, 11 December 2026 (milestones design, "Go with all sixteen"; FIT-1 to FIT-9)
- Superseded: until 12 December 2026 the list included a waiting list for community opportunities; Matt asked for part 3 to be built
- Superseded: until 11 December 2026 the list included community hours, a tracker of volunteer hours with extra hours for AUSTEAM athletes; Matt asked for it to be built (community hours design)
- Superseded: until 11 December 2026 the list included testing results; Matt asked for yo-yo, Bronco, time trial and strength records (thread "Add club milestones and records")
- Code: `docs/user-guide.md::## 15. Not in the app yet`
- Tests: not testable: these are features that don't exist
- Guide: [15. Not in the app yet](../user-guide.md#15-not-in-the-app-yet)

### PARK-2 One central sign-in, a FirstPass directory and one-button club creation
Decided (sign-in design C, SIGN-9) and then parked on 19 November 2026 to save money: they need a paid Supabase plan. Not restarted unless Matt asks. The proof on a test club waits until after the pilot. A new club's first admin uses a one-time setup code instead (SIGN-6).
- Decided: Matt, 15 November 2026 (design C); parked 19 November 2026
- Code: `docs/new-app-conventions.md::Rewritten for design C`
- Tests: not testable: parked, nothing built
- Not built: central identity, the directory, one-button club creation.

### PARK-3 Placing a child in an older age group
Built on 12 December 2026 and no longer parked. An athlete is brought into a higher team for one PlayHQ game (PLAY-3) or for a tour (TOUR-10), keeps their own team, and holds a temporary place beside it (TOUR-9, TEAM-2). The rule number stays so the history of the decision is in one place.
- Decided: Matt, 12 December 2026, thread "Add tour rosters and tasks for managers" ("Build it then we can test it in real life"; PLAY-1 to PLAY-6, TOUR-9, TOUR-10)
- Superseded: until 12 December 2026 a temporary "play up" placement, such as a 21 & Under athlete playing a set number of games in the Open team while staying in their own, was not built, to be built only when Matt asked (Matt, 20 November 2026)
- Tests: `supabase/tests/one-team-per-athlete.sql::there is one current team place per athlete in the squad`, `supabase/tests/playing-up.sql::and keeps their own team`

### PARK-4 Keeping sensitive data unreadable to the operator
A design for encrypting sensitive records on members' phones with keys the club holds, so the platform operator can't read them (recommended option C), is on hold. Decisions to make when it resumes: option A or C, whether dates of birth stay readable, which records are in, a web passphrase, and who holds the recovery key.
- Decided: Matt, 15 October 2026 ("put this on hold for now")
- Tests: not testable: on hold, nothing built
- Not built: operator encryption.

### PARK-5 Watching for a breach, and crash reports
Two plans wait for Matt's go: breach monitoring (a security events log, a nightly check, an admin alert and an incident runbook) and observability (Sentry crash reports, Supabase dashboards and a health check). Sentry crash reports are written as #280 (open): off unless both EAS variables are set, needing a new build. Until then the data promises in REC-8 are kept by hand.
- Decided: Matt, 24 October 2026 (breach monitoring plan) and 23 November 2026 (#280 waiting for his yes)
- Tests: not testable: not merged
- Not built: breach monitoring; crash reports.

### PARK-6 Later parts of features that are built
- A weekly summary for parents (HQ redesign item 14): after the pilot.
- Phone links for squad and team calendars (CAL-6).
- Publishing OTA updates on merge, and EAS Update code signing (REL-2).
- Removing the test project, with the demo club's project as the first stop for deploys (REL-5, #344 open).
- Netpoints and key stats from Vantage in game goals: build nothing until asked.
- Decided: Matt, 25 November 2026 (redesign item 14); 27 November 2026 (#331, #330); 30 November 2026 (test project)
- Tests: not testable: not built

### PARK-7 Pay-per-view live streams
A plan for pay-per-view live streams of games (1080p60 on Mux, SRT with a backup, a "playlist gate" paywall, Stripe after the HQ pilot) and a review of phone and tablet link bonding (SRTLA) are written and parked, lowest priority (PRD-4). Thirteen decisions wait for Matt, including rights, juniors' consent, music, the seller and GST, the encoder and prices.
- Decided: Matt, 16 November 2026 (lowest priority, plan only)
- Tests: not testable: a plan, nothing built

### PARK-8 Decided against
These were considered and turned down; bringing one back is a new decision for Matt.
- Affiliation records, associations and tiers in HQ (PRD-2).
- A pair code for coaches to open a game in Vision (GAME-5).
- A cross-check mode for the helper statistician (GAME-6).
- An out-of-office for safeguarding posts: admins act in an empty post instead (SG-3).
- Parents seeing concerns, even ones their child raised (SG-5).
- Admins reading every message (MSG-1, SG-9).
- Decided: Matt, 7 November 2026 (#205); 15 November 2026 (#214); 17 November 2026 (no cross-check mode); 20 November 2026 (parents never see concerns); 21 November 2026 (#268, admins lose blanket message reading); 24 November 2026 (#293, no out-of-office)
- Tests: `supabase/tests/remove-affiliation.sql::no affiliation, association or PlayHQ registration function is left`, `supabase/tests/vision-coach-view.sql::the pair code no longer works for coaches`, `supabase/tests/message-archive-and-access.sql`
