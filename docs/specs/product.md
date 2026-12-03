# Product

**Rule prefix:** PRD

## Intent

FirstPass HQ is the administration app for a sports club, starting with netball in Western Australia: who is in the club, their checks and safeguarding, injuries and wellbeing, attendance, messages, calendars and the season's work, in one app every member uses with their own role. It is a club administration tool, never social media, and it is built for clubs only. It sits beside three other FirstPass products that share the club's game data. Its promise is in the guides: "safe, secure and flexible; putting your club in your pocket".

## Rules

### PRD-1 A club administration tool, not social media
HQ runs a club's administration. For members under 18 it never has replies to messages, direct messages, feeds, profile pictures or browsable profiles, following or friends, likes or sharing, or posts seen outside their own squads and teams, except the narrow, assessed features in CS-17 (questions with set answers, chat groups inside a coach-led team, reactions where an admin lets them in). A change that would break this needs Matt's explicit yes, and the privacy and social media assessment is redone before it is built.
- Decided: Matt, 13 October 2026 (`docs/security/privacy-and-social-media-assessment-2026-10-13.md`, #114)
- Code: `AGENTS.md::No social media features for children`, `docs/security/privacy-and-social-media-assessment-2026-10-13.md`
- Tests: `supabase/tests/chat-groups.sql`, `supabase/tests/message-questions.sql`, `supabase/tests/chat-reactions.sql`
- Guide: [12. Child safety and safeguarding](../user-guide.md#12-child-safety-and-safeguarding)
- Manual: `safe-messaging`

### PRD-2 Clubs only
FirstPass HQ is for clubs: no affiliation records, associations, member types or tiers, or PlayHQ registration inside HQ ("simple simple simple"). Its Affiliation area and tables were removed. Any future association idea is designed afresh, not brought back.
- Decided: Matt, 7 November 2026 (#205); #204 closed
- Code: `supabase/migrations/20261107140000_remove_affiliation.sql`
- Tests: `supabase/tests/remove-affiliation.sql::no affiliation, association or PlayHQ registration function is left`, `supabase/tests/remove-affiliation.sql::no member_type or tier column is left`, `src/__tests__/administration-by-feature.test.tsx::has no Affiliation tile, even for a club that turned the old switch on`, `src/lib/__tests__/club.test.tsx::ignores the old Affiliation records switch a club may still have saved`
- Guide: [Club features](../user-guide.md#club-features)
- Manual: `club-features`

### PRD-3 The FirstPass products and where each lives
- **FirstPass HQ** (this repository, `firstpasshq`): the club app, and the database every product reads.
- **FirstPass Vantage** (`firstpassvisionvantage`): the statistician's tablet app that records a game.
- **FirstPass Vision** (`firstpassvisionvantage`): the coach's live view and review of a game, on a phone, tablet or the web, and the public site with the policy pages and guides.
- **FirstPass Studio** (`firstpassstudio`, released through `firstpassstudio-releases`): the live-stream graphics app, which reads the club's games read-only.

Each repository keeps its own specs in `docs/specs/`. Rules that cross products (sign-in, club lookup, who may record or see a game) are written once here, in [sign-in-and-clubs.md](sign-in-and-clubs.md) and [game-day.md](game-day.md), and `docs/new-app-conventions.md` is the one copy of the conventions every FirstPass repository follows.
- Decided: Matt, 15 November 2026, cross-product review; repository names 2026 (FirstPassVisionVantage was firstPass, FirstPassStudio was PlayHQ-graphics, FirstPassHQ was thunderapp)
- Code: `docs/new-app-conventions.md`
- Tests: `src/lib/__tests__/club-choice.test.tsx`
- Manual: `game-day-apps`

### PRD-4 Priorities
Work is taken in this order: 1. HQ, 2. Vantage, 3. Vision, 4. the pay-per-view streaming idea (a plan only, parked). Studio is close to finished; its improvements come with the other products' work. Within HQ, Matt wants prioritised lists, not proposals.
- Decided: Matt, 16 November 2026 (priorities); 2 November 2026 (prioritised lists)
- Tests: not testable: a priority for choosing work, not a behaviour of the app

### PRD-5 A pilot with one team first
HQ isn't live yet. The pilot is one team (the 20 & Under), with features turned on in waves (TEAM-9 lets a feature be on for pilot teams only), before the app goes to the public stores. Push notifications were left out of the pilot at first and turned on on 30 November 2026 (PUSH-7).
- Decided: Matt, 2 November 2026 (pilot first); 16 November 2026, year-end launch plan (20 & Under team, weekly feature waves from 1 December)
- Code: `src/lib/pilot.ts`, `db:in_pilot`
- Tests: `supabase/tests/team-pilot.sql`, `src/lib/__tests__/pilot.test.ts`
- Guide: [Club features](../user-guide.md#club-features)
- Manual: `club-features`

### PRD-6 The code is all rights reserved
The repositories belong to PIVT Media Pty Ltd and are all rights reserved: the source may be read for reference only, with no right to use, copy, modify or distribute it, and npm is told the package is private and unlicensed.
- Decided: Matt, 22 November 2026 (#276)
- Code: `LICENSE`, `package.json`
- Tests: `scripts/test-licence.py`
