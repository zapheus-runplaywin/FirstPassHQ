# Specifications

These specifications are the source of truth for what FirstPass HQ does and why (Matt, 3 December 2026: "These specs will become the source of truth"). They record the intent behind each area of the app and every rule Matt has decided, with who decided it, when and where, and they point at the code that carries each rule out and the tests that hold it in place.

They exist so the app can be worked on safely by someone who was not there when the decisions were made. Nothing a decision depends on should live only in a chat, a project note or someone's memory: if it matters, it is here.

<!-- known-gaps: 2 -->

## How to use them

1. **Before changing an area, read its spec.** The index below lists them. A change that touches child safety also reads [child-safety.md](child-safety.md), and one that touches who can see or do what reads [roles-and-access.md](roles-and-access.md).
2. **If the change keeps every rule, build it** and add the new rule, code and tests to the spec in the same pull request.
3. **If the change would break or alter a rule, stop.** Changing a rule is a decision, not a refactor. It needs Matt's yes first. Then the pull request changes the rule, updates its `Decided` line with the new decision (who, when, where), keeps the old one as a `Superseded` line, and describes the change under a **Spec changes** heading in the pull request. A pull request that changes behaviour a spec describes, without a Spec changes section, is drifting and should not merge.
4. **If code and a spec disagree,** the spec wins: the code is either a bug or an undeclared change. Fix the code, or ask Matt whether the spec should change. Never quietly edit the spec to match the code.
5. **If the user guide disagrees with the app,** the guide is wrong (`AGENTS.md`, "User guide"): fix the guide, and rebuild the PDFs as [docs-and-pdfs.md](docs-and-pdfs.md) says.

Where a rule in [engineering-rules.md](engineering-rules.md) and an instruction anywhere else differ, the engineering rule wins unless Matt says otherwise.

## What a spec looks like

Each spec is one Markdown file with:

- a `**Rule prefix:** XXX` line;
- `## Intent`: what the area is for, who it serves, and the principles behind it, in plain words;
- `## Rules`: numbered rules, each a `### XXX-n Title` heading and a short statement of the rule, followed by these lines:

| Line | Required | What it holds |
|---|---|---|
| `- Decided:` | yes | Who decided it, when, and where (a pull request, a design document, an assessment). |
| `- Code:` | no | Where the rule is carried out: a file, `file::text` it contains, or `db:function_name` defined by a migration. |
| `- Tests:` | yes | The tests that hold the rule in place, in the same forms; a test file with `::text` names the test. `none` marks a known gap; `not testable:` with a reason marks a rule no test can hold, such as a priority. |
| `- Guide:` | no | The user guide section that tells members, as a link to its heading. |
| `- Manual:` | no | The product manual feature, by its id in `tools/guides/manual.yaml`. |
| `- Superseded:` | no | An earlier decision this rule replaced, and when. |
| `- Why:` | no | The reason, where it isn't obvious. |
| `- Not built:` | no | A part that was decided but isn't in the app yet. |

Rule numbers are never reused. A rule that no longer applies is kept with a `Superseded` line saying what replaced it, so the history of a decision stays in one place.

## How specs, code, tests, guides and PDFs fit together

```
spec rule  ──Code──▶  app code and migrations
    │
    ├──Tests──▶  Jest, database and browser tests (run by "Tests" on every push)
    │
    ├──Guide──▶  docs/user-guide.md section ──▶ role guide PDFs, phone pages, AI-ready text
    │
    └──Manual─▶  tools/guides/manual.yaml feature ──▶ product manual PDF
```

- The spec says what must be true. The code makes it true. The tests prove it, and fail on the branch when it stops being true.
- The user guide describes what is merged, for members, organised by role. The role guide PDFs, the phone pages and the AI-ready text are built from it, so a rule's `Guide` link is also its place in every published guide.
- The product manual describes the same features one by one; its text is `tools/guides/manual.yaml`, built into a PDF by the builders in `tools/guides/` ([docs-and-pdfs.md](docs-and-pdfs.md)).

`scripts/check-specs.py` keeps these joined. The "Tests" workflow runs it on every push, and it fails when:

- a file, test name, database function, guide heading or manual feature a spec points at no longer exists, so renaming or deleting something a spec relies on fails on the branch and the spec has to be looked at in the same pull request;
- a database test file, browser test or edge function is cited by no spec, so a new feature can't arrive without a rule;
- a rule lacks its `Decided` or `Tests` line, or its id is repeated;
- the number of rules marked `Tests: none` differs from the count at the top of this file. Gaps are listed, never hidden: when a gap is closed, lower the count in the same pull request.

`scripts/test-check-specs.py` tests the check itself.

## Changing a spec

- **New feature:** add rules to the spec for its area (or a new spec, added to the index below) with Matt's decision as the `Decided` line, its code, tests, guide section and manual feature.
- **Changed rule:** Matt's yes first. Then rewrite the rule, add the new `Decided` line, keep the old one as `Superseded`, and list it under **Spec changes** in the pull request with the tests whose expectations changed and why.
- **Renamed or moved code or test:** update the reference in the same pull request; the check names every one that broke.
- **A gap closed:** replace `Tests: none` with the test, and lower `known-gaps` above by one.

The pull request still follows every other project rule: tests in CI, the user guide updated for anything a member can see, and the note on whether the change needs an OTA update, a new build, or a deploy ([releases-and-environments.md](releases-and-environments.md)).

## Index

| Spec | Prefix | Covers |
|---|---|---|
| [engineering-rules.md](engineering-rules.md) | ENG | Standing rules for every change: migrations, tests, CI, Supabase CLI, Expo, builds |
| [product.md](product.md) | PRD | What FirstPass HQ is, who it is for, the products around it, priorities |
| [roles-and-access.md](roles-and-access.md) | ACC | Roles, which roles combine, who can see and do what, stand-downs |
| [child-safety.md](child-safety.md) | CS | Who counts as a child, parents and guardians, locking, consent, no social media for under 18s |
| [screening-checks.md](screening-checks.md) | WWC | Working With Children Checks, applications, exemptions, temporary helpers |
| [safeguarding.md](safeguarding.md) | SG | Safeguarding posts, concerns, clocks and escalation, message access, wellbeing flags |
| [messages-and-chat.md](messages-and-chat.md) | MSG | Messages, questions, the Inbox, chat groups, blocking, reactions |
| [injuries-and-medical.md](injuries-and-medical.md) | INJ | Injuries, clearances, concussion, documents, medical details |
| [wellbeing-and-load.md](wellbeing-and-load.md) | WB | Daily check-ins, averages, session logs, training load |
| [attendance.md](attendance.md) | ATT | Taking attendance, absences and reasons |
| [squads-teams-seasons.md](squads-teams-seasons.md) | TEAM | Squads, teams, captains, seasons, starting setups, the team pilot |
| [selections.md](selections.md) | SEL | Selection assessments, criteria sets, rounds, auditors, release |
| [goals-kpis-stats.md](goals-kpis-stats.md) | GOAL | Game goals, team goals, season KPIs, game stats in HQ |
| [awards.md](awards.md) | AWD | Club awards and voting |
| [milestones.md](milestones.md) | MILE | The club milestones wall: suggestions, admin approval, a parent's yes for children |
| [fitness-tests.md](fitness-tests.md) | FIT | Tests, personal bests and coach-set goals: who records, who sees, under-18 limits, nothing ranked |
| [community-hours.md](community-hours.md) | CH | Community hours: the season's target, extra hours, logging, approving, who sees them; opportunities, sign-ups, a parent's yes, who came; the waiting list, calendar, season report, the admin's reminder and adjusting hours by hand |
| [surveys.md](surveys.md) | SUR | Surveys and polls |
| [calendar.md](calendar.md) | CAL | Calendars, audiences, events in the app, phone links |
| [tours.md](tours.md) | TOUR | Tours: admins set up a tour and its touring teams; managers run the roster (meals, one-off and daily tasks, sharing out, skipping a day); accepting, doing or handing back a task; to-dos copied to parents |
| [playing-up.md](playing-up.md) | PLAY | Playing up: what each PlayHQ competition is for (main, preseason, tour), the moves each allows, bringing an athlete in for one game, the athlete's own head coach told or asked first, games played confirmed from PlayHQ or by an admin |
| [integrity-and-registers.md](integrity-and-registers.md) | REG | Integrity training, code of conduct, policy and conflict registers, reports |
| [records-and-retention.md](records-and-retention.md) | REC | Keep periods, removal, legal hold, record views, deleting accounts, data promises |
| [sign-in-and-clubs.md](sign-in-and-clubs.md) | SIGN | Sign-in, finding the club, joining, a club per project, the demo club |
| [notifications.md](notifications.md) | PUSH | Push notifications, quiet hours, what a notification may say |
| [to-dos-and-session-plans.md](to-dos-and-session-plans.md) | TODO | The to-do list, personal tasks, session plans |
| [club-settings.md](club-settings.md) | CLUB | Feature switches, club options, the club's look, the club's day |
| [app-design.md](app-design.md) | UI | Tabs, screens, wording, layout and the club's look inside the app |
| [ai-connector.md](ai-connector.md) | AI | The AI connector for admins and the committee: a member's own assistant, reports for checked committee members, children only counted, every use logged, approvals checked against PlayHQ |
| [game-day.md](game-day.md) | GAME | Statisticians, games, FirstPass Vantage, Vision and Studio from HQ's side |
| [docs-and-pdfs.md](docs-and-pdfs.md) | DOC | The user guide, manual, PDFs, phone pages, store pack, architecture diagrams |
| [releases-and-environments.md](releases-and-environments.md) | REL | Builds, OTA updates, deploys, environments, after-merge notes |
| [parked-and-not-built.md](parked-and-not-built.md) | PARK | Ideas decided against, parked, or decided and not built yet |

Specs for the other FirstPass products live in their own repositories, in `docs/specs/`: FirstPass Vantage and Vision in `firstpassvisionvantage`, FirstPass Studio in `firstpassstudio`. Rules that cross products (sign-in, club lookup, who may see a game) are written once here, in [sign-in-and-clubs.md](sign-in-and-clubs.md) and [game-day.md](game-day.md), and the other repositories point at them.

## Where the decisions came from

The rules were gathered on 3 December 2026 from the merged pull requests (#1 to #368), the design and review documents, the assessments in `docs/security/`, the project's working notes and Matt's decisions in the project threads. Each `Decided` line names its source: a pull request number (`#201`), a document in this repository, or a dated decision of Matt's. From now on, a decision is recorded here when it is made.
