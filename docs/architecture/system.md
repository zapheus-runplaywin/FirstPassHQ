# System design

Six pictures of how FirstPass HQ is put together, from the widest view to the narrowest. They are drawn by hand in Mermaid, which GitHub shows as diagrams. [What runs where](inventory.md) is the list they are drawn from, read from the repository; `scripts/build-data-model.py --check` fails when a workflow or an edge function isn't named on this page, or the counts below change, so a new moving part can't land without someone looking at these.

<!-- drawn-from: 6 storage buckets, 10 scheduled jobs -->

The rules behind each picture are in the specs: [sign-in-and-clubs.md](../specs/sign-in-and-clubs.md), [roles-and-access.md](../specs/roles-and-access.md), [game-day.md](../specs/game-day.md), [releases-and-environments.md](../specs/releases-and-environments.md), [notifications.md](../specs/notifications.md) and [docs-and-pdfs.md](../specs/docs-and-pdfs.md). Where a picture and a spec disagree, the spec wins and the picture is wrong.

## 1. The whole system

Four products, one database per club. Every product signs in to the club's own Supabase project and reads or writes the same records; none has a server or database of its own (SIGN-1, GAME-1, PRD-3).

```mermaid
flowchart LR
  subgraph people["People"]
    member["Members<br/>athletes, parents, coaches,<br/>managers, committee, admins"]
    stat["Statistician"]
    coach["Coach on game day"]
    operator["Stream operator"]
  end

  subgraph apps["FirstPass apps"]
    hq["FirstPass HQ<br/>phone and tablet app<br/>(this repository)"]
    vantage["FirstPass Vantage<br/>tablet app, records a game"]
    vision["FirstPass Vision<br/>phone, tablet and web,<br/>follows a game"]
    studio["FirstPass Studio<br/>Mac app, stream graphics"]
  end

  subgraph club["One Supabase project per club"]
    auth["Sign-in<br/>Google, Apple"]
    db[("Club database<br/>tables, access rules")]
    files["File storage"]
    fns["Edge functions"]
    live["Live channel<br/>(game events)"]
  end

  subgraph outside["Outside services"]
    expo["Expo<br/>builds, updates, push"]
    playhq["PlayHQ<br/>fixtures and results"]
    stores["App Store and Google Play"]
    pages["GitHub Pages<br/>role guides"]
    site["Public pages<br/>policies, support"]
  end

  member --> hq
  stat --> vantage
  coach --> vision
  operator --> studio

  hq -->|"picks the club by its code,<br/>then signs in"| auth
  hq -->|"reads and writes"| db
  hq --> files
  hq --> fns
  vantage -->|"writes game events"| db
  vision -->|"reads games it may see"| db
  vision --> live
  studio -->|"reads streamed games only"| db
  studio --> live
  vantage -.->|"venue network:<br/>events handed over"| studio
  vision -.->|"venue network"| studio

  fns -->|"reads competitions"| playhq
  db -->|"sends pushes"| expo
  expo -->|"notifications,<br/>app updates"| hq
  stores -->|"installs"| hq
  hq -->|"Help opens"| pages
  stores -.->|"policy links"| site
```

Solid lines cross the internet; dotted lines stay on the venue's network or are links, not data. The club list (a code, a name, the project's address and its public key) is built into each app: `src/constants/clubs.ts` here, `packages/clubs/clubs.json` (one list for Vantage and Vision) in `firstpassvisionvantage`, and `hqclubs.json` in `firstpassstudio`. One central sign-in and a club directory are decided but parked (SIGN-9).

## 2. Inside one club's project

What a club's Supabase project holds, and what leaves it.

```mermaid
flowchart TB
  app["A FirstPass app<br/>with a member's sign-in"]
  phone["A phone's calendar app<br/>(no sign-in)"]
  nightly["Purge expired injury records<br/>(GitHub, 2:17 am Perth)"]
  assistant["An AI assistant, such as Claude,<br/>with an admin's or committee<br/>member's sign-in"]

  subgraph project["The club's Supabase project"]
    auth["Sign-in (Supabase Auth)<br/>Google and Apple,<br/>and AI assistants (OAuth)"]
    api["Database API"]

    subgraph database["Postgres"]
      fnsdb["Database functions<br/>every change, most reads,<br/>and the access rules"]
      rls["Read rules<br/>(row-level security)"]
      tables[("Tables, by area<br/>(see the data model)")]
      jobs["10 jobs on a timer<br/>pushes every 1 to 5 min,<br/>concern escalation and<br/>temporary team places hourly"]
    end

    subgraph storage["File storage: 6 buckets"]
      private["Private: injury-documents,<br/>training-certificates,<br/>session-plans, wwcc-receipts,<br/>chat-files"]
      public["Public: club-branding"]
    end

    subgraph edge["Edge functions"]
      playhqfn["playhq"]
      statsfn["game-stats"]
      revokefn["revoke-apple"]
      feedfn["calendar-feed"]
      purgefn["purge-expired-injuries"]
      mcpfn["hq-mcp"]
    end

    realtime["Live channel<br/>one topic per game"]
  end

  expo["Expo push service"]
  playhq["PlayHQ"]
  apple["Apple"]

  app -->|"signs in"| auth
  app -->|"calls a function"| api
  app -->|"reads rows"| api
  api --> fnsdb
  api --> rls
  fnsdb --> tables
  rls --> tables
  app -->|"files, by signed address"| private
  app --> public
  app -->|"with the member's sign-in"| playhqfn
  app --> statsfn
  app --> revokefn
  phone -->|"secret key in the link"| feedfn
  nightly -->|"purge key in a header"| purgefn
  assistant -->|"signs in, approved<br/>on the approval page"| auth
  assistant -->|"with the admin's sign-in"| mcpfn

  playhqfn --> playhq
  revokefn --> apple
  statsfn --> fnsdb
  feedfn --> fnsdb
  purgefn --> fnsdb
  purgefn --> private
  mcpfn -->|"agent_* functions only"| fnsdb
  jobs --> fnsdb
  fnsdb -->|"posts the push itself"| expo
  tables -->|"a new game event"| realtime
```

Three things to hold on to:

- **The app never changes a table directly, with five exceptions.** Every change is a call to a database function, and the function carries the rule for who may make it. The exceptions, which members' apps may change straight in the table under a rule, are `teams`, `team_members`, `calendars`, `absence_categories` and `personal_tasks`. Each area's page in [the data model](data-model/README.md) says which tables the app can read directly and which only functions reach.
- **Two edge functions take no sign-in.** `calendar-feed` is opened by a calendar app, so the secret key in the link is the way in; `purge-expired-injuries` is called by GitHub with a purge key. The other four (`playhq`, `game-stats`, `revoke-apple`, `hq-mcp`) need a signed-in member. `hq-mcp`, the connector for AI assistants, is deployed without the gateway's sign-in check so that it can tell an assistant where to sign in, and every call it makes carries the admin's or committee member's own sign-in to the database ([ai-connector.md](../specs/ai-connector.md)). `playhq` also gives the game day card its score: it asks the database, as the caller, which PlayHQ game they may ask about (`game_day_playhq_game`), then asks PlayHQ for the two totals only ([game-day.md](../specs/game-day.md), GAME-11).
- **One database function answers without a sign-in.** A club tablet in selector mode holds a random token instead of a member's sign-in. It asks `selector_mode_call`, which checks the token, then calls one of a fixed list of selection functions as that guest, for that round only ([selections.md](../specs/selections.md), SEL-37).
- **An AI assistant's sign-in is fenced in.** A sign-in an assistant got through Supabase's OAuth server carries the assistant's `client_id`. PostgREST's pre-request check (`agent_request_guard`) lets such a sign-in call only the connector's `agent_*` functions, and a restrictive policy on every table, the file store and the live channel shows it nothing (AI-1).
- **The database sends its own notifications.** Jobs inside the database decide who is due a push and post it to Expo. No server sits between.

## 3. How a request is let in

Nearly every function that does something for a member starts by asking whether they hold the role it needs, and one function, `has_role`, answers that (ACC rules in [roles-and-access.md](../specs/roles-and-access.md); CS rules in [child-safety.md](../specs/child-safety.md)).

```mermaid
flowchart TB
  ask["The app calls a function<br/>as the signed-in member"]
  who["Who is this?<br/>the sign-in's id is a row in profiles"]
  role{"has_role<br/>do they hold the role<br/>this needs?"}
  approved{"Approved member?"}
  child{"A child with no<br/>verified parent?"}
  stood{"Stood down?"}
  check{"Role needs a check<br/>(coach, manager, physio,<br/>committee, statistician):<br/>is it current, or exempt?"}
  place{"Right squad, team,<br/>child or post<br/>for this record?"}
  log["Sensitive record?<br/>the look is written to<br/>record_access_log"]
  yes["Rows come back,<br/>or the change is saved"]
  no["Refused"]

  ask --> who --> role
  role -->|"no"| no
  role -->|"yes"| approved
  approved -->|"no"| no
  approved -->|"yes"| child
  child -->|"yes: locked"| no
  child -->|"no"| stood
  stood -->|"yes"| no
  stood -->|"no"| check
  check -->|"lapsed"| no
  check -->|"fine"| place
  place -->|"no"| no
  place -->|"yes"| log --> yes
```

The role, the approval, the stand-down and the check card are all columns on the member's one `profiles` row, so one row decides most of this. The check is asked again on every call: a stand-down or a lapsed check takes effect on the next thing the member does, with no wait for the app to notice (ACC, GAME-3).

## 4. From a merge to a member's phone

One merge can change up to five things, and each reaches members a different way. This is why every merge says what it needs (REL-1).

```mermaid
flowchart LR
  pr["Pull request"]
  checks["On the branch:<br/>Tests,<br/>Check migrations,<br/>Security audit"]
  merge["Merge to main"]
  tag["Tag build<br/>build-N"]

  subgraph auto["Goes out by itself"]
    dbdeploy["Deploy migrations<br/>test first, then live"]
    guides["Publish guides<br/>to GitHub Pages"]
    fnauto["Deploy PlayHQ function,<br/>Purge expired injury records,<br/>Deploy calendar feed function,<br/>Deploy game stats function,<br/>Deploy Apple revoke function<br/>(after this commit's database deploy,<br/>test first, then live);<br/>Deploy HQ connector function<br/>(demo club only)"]
  end

  subgraph hand["Goes out when Matt presses Run"]
    ota["OTA update<br/>JavaScript and pictures"]
    beta["Beta build<br/>a new app, for native changes"]
    fnhand["Deploy HQ connector function<br/>to the live club, with Where set"]
  end

  subgraph reach["Where it lands"]
    clubdb[("Club databases")]
    installed["Installed apps"]
    testers["TestFlight and<br/>Google Play closed test"]
    web["Guide pages"]
  end

  pr --> checks --> merge --> tag
  merge -->|"a migration changed"| dbdeploy --> clubdb
  merge -->|"the PDFs or phone pages changed"| guides --> web
  merge -->|"that function changed"| fnauto --> clubdb
  dbdeploy -.->|"waits for it"| fnauto
  merge -.->|"app code changed"| ota -->|"same runtime only"| installed
  merge -.->|"package, app.json or plugin changed"| beta --> testers --> installed
  fnhand --> clubdb
```

Because the database deploys by itself and the app does not, the database is usually ahead of the app on members' phones. A migration therefore has to keep working with the app that is already installed.

Run by hand only, and not part of a release: Mutation tests, Scale tests and Data checks (Actions minutes are limited, REL-7), and Reset demo club, which puts the demo club back as it was (SIGN-8).

## 5. Game day

One record of the game, in the club's database. Vantage is the only writer (GAME-1 to GAME-8).

```mermaid
sequenceDiagram
  participant V as Vantage (statistician)
  participant DB as Club database
  participant L as Live channel
  participant C as Vision (coach)
  participant S as Studio (stream)
  participant H as HQ (athlete, later)

  V->>DB: create_game, then append_game_events
  Note over V,DB: Every write re-checks the statistician's role,<br/>check and stand-down
  DB-->>L: each new event
  V->>DB: save_game_snapshot at each break
  C->>DB: follow_game (only games they may see)
  L-->>C: events as they happen
  S->>DB: studio_games, studio_live, studio_lineup
  Note over S,DB: Main stream only. A child is named only<br/>with a verified parent's publish consent
  L-->>S: events as they happen
  S->>DB: role re-checked every minute
  H->>DB: game-stats function: one athlete's own figures
```

Vantage, Vision, Studio and HQ's `game-stats` function all turn events into figures with the same shared package, `@firstpass/engine`, pinned to the same version in each, so the four agree. The package and `@firstpass/schema` live in `firstpassvisionvantage`; `@firstpass/playhq` lives in `firstpassstudio`.

## 6. Specs, guides and these diagrams

What is written once, and what is built from it (DOC rules in [docs-and-pdfs.md](../specs/docs-and-pdfs.md)).

```mermaid
flowchart LR
  matt["Matt's decisions"]
  specs["docs/specs<br/>the source of truth"]
  code["App code and migrations"]
  tests["Tests"]
  guide["docs/user-guide.md"]
  pdfs["Role guide PDFs, phone pages,<br/>AI-ready text, manual"]
  map["data-model.json<br/>(areas, one line per table)"]
  dm["Data model diagrams<br/>and What runs where"]
  sys["System design<br/>(this page)"]

  matt --> specs
  specs -->|"Code lines"| code
  specs -->|"Tests lines"| tests
  specs -->|"Guide lines"| guide --> pdfs
  code -->|"build-data-model.py<br/>reads the database"| dm
  map --> dm
  dm -->|"names and counts<br/>must match"| sys
  tests -->|"Tests workflow fails<br/>when any of these drift"| specs
```

The data model diagrams are never edited: `scripts/build-data-model.py` draws them from a database built from the migrations. This page is the only part drawn by hand.
