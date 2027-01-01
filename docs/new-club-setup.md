# Adding another club

There is one FirstPass HQ app in the stores, and every club gets **its own Supabase project**
(database, sign-in and file storage), so clubs never share member data. The app connects to one
club at a time, picked by its **club code**:

- The first open shows **Find your club**, where members type their club's code. A link such as
  `firstpasshq://club/HAWKS` fills it in. The app remembers the club after that.
- **Change club** on the sign-in screen and **Switch club** in Me & Help go back
  to the code screen. Every club's sign-in stays saved on the device, so people in two clubs
  switch without signing in again.
- Each club's look (Club settings) is saved on the device per club, so one club never opens in
  another's colours and logo.

The club the build is made with comes from the build's Supabase settings
(`EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`), with code `THUNDER` and name
West Coast Thunder unless `EXPO_PUBLIC_CLUB_CODE` and `EXPO_PUBLIC_CLUB_NAME` say otherwise.
Every other club is listed in `src/constants/clubs.ts`.

## 1. Create the club's Supabase project

A free Supabase account has 2 active free projects, and West Coast Thunder uses both (test and
live). So either:

- the club creates a free project under its own Supabase account and invites you to its
  organisation, so the club owns its data; or
- you create it under your account, which needs the Pro plan.

Then follow steps 1 to 3 of the [README's one-time setup](../README.md#one-time-setup): pick the
Sydney region, allow the sign-in redirects and turn on Google sign-in. Use the same Google client
as the other clubs, and add this project's callback address to it. Then turn on Sign in with Apple
as step 3 describes: **Authentication > Providers > Apple**, enabled, with `au.pivt.firstpass.hq` in
**Client IDs** (and `host.exp.Exponent` too on a test project). It needs no secret key. Without it,
iPhone members who tap **Continue with Apple** see an error.

When a member who signed in with Apple deletes their account, the app also revokes their Apple
sign-in through the `revoke-apple` edge function, as Apple asks. Give that function the developer
team's Sign in with Apple key (the same key serves every club) and deploy it:

```bash
npx supabase secrets set --project-ref <the club's project id> \
  APPLE_TEAM_ID=<Team ID> APPLE_KEY_ID=<Key ID> APPLE_PRIVATE_KEY="$(cat AuthKey_<Key ID>.p8)"
npx supabase functions deploy revoke-apple --project-ref <the club's project id> --use-api
```

West Coast Thunder's own test and live projects get it, and every other function below, from
GitHub: each function's own workflow deploys it when a change to it merges, after the database
deploy, and can be run by hand under **Actions**. Like **Deploy migrations**, they don't reach
other clubs yet, so deploy each function to another club again whenever it changes.

Game goals show an athlete's coaches that athlete's own figures from a game recorded in FirstPass Vantage. The
`game-stats` edge function works them out, and needs no secrets:

```bash
npx supabase functions deploy game-stats --project-ref <the club's project id> --use-api
```

Until it is deployed, the goals pages work as before, without the stats card.

A club-wide calendar kept in the app can have a phone link, which members add to their phone's
calendar. The `calendar-feed` edge function serves it. It needs no secrets, and no sign-in,
because the link is the key:

```bash
npx supabase functions deploy calendar-feed --project-ref <the club's project id> --no-verify-jwt --use-api
```

Until it is deployed, a phone link an admin turns on doesn't open.

Fixtures, the game day card's final score and the lineups that confirm who played up all come
from PlayHQ through the `playhq` edge function. It needs no secrets, and only signed-in members
can call it:

```bash
npx supabase functions deploy playhq --project-ref <the club's project id> --use-api
```

Until it is deployed, **Fixtures** can't import from PlayHQ, the game day card shows no PlayHQ score and games
played up stay **To confirm**.

The nightly clean-up, which removes old records once an admin turns on **Remove old records**, is
the `purge-expired-injuries` edge function. Deploy it and give it a purge key, a long random value
nobody else knows, so only a caller holding the key can start a run:

```bash
npx supabase secrets set --project-ref <the club's project id> PURGE_SECRET=<a long random value>
npx supabase functions deploy purge-expired-injuries --project-ref <the club's project id> --no-verify-jwt --use-api
```

The **Purge expired injury records** workflow calls West Coast Thunder's projects each night and
doesn't reach other clubs yet, like **Deploy migrations**. Until it does, call the club's function
on a timer of your own with the purge key, or nothing is removed for that club and its **Record
keeping** page shows no last run.

The AI connector for admins and the committee is the `hq-mcp` edge function. It needs no secrets
of its own; it is deployed without the gateway's sign-in check because it tells an assistant where
to sign in, and every call carries the member's own sign-in:

```bash
npx supabase functions deploy hq-mcp --project-ref <the club's project id> --no-verify-jwt --use-api
```

This one deploys itself to the demo club only; the live club gets it when **Actions > Deploy HQ
connector function** is run by hand with **Where** set. The connector stays off until an admin turns it on in **Club setup > AI connector**
([ai-connector.md](specs/ai-connector.md)). An assistant signs in through the club's own Supabase
sign-in, so the project also needs, under **Authentication**: the OAuth server turned on, with
dynamic client registration, its authorization path set to `/connect/<the club's project id>/`,
and the guides site's `/connect/**` address added to the redirect addresses (keep
`firstpasshq://auth-callback` in them). The approval page itself is published with the guides.
These settings were worked out on the demo club; check each against it before a second club's
admins connect an assistant.

The key comes from the Apple Developer site: **Certificates, Identifiers & Profiles > Keys**, a new
key with **Sign in with Apple** ticked and the app's App ID chosen as its primary App ID. Apple
lets you download the `.p8` file once, so keep it somewhere safe. Until the secrets are set the
function answers 503 and the account is still deleted; only the Apple revoke is skipped. The revoke
can't succeed in Expo Go, because Apple issues the code to Expo Go (`host.exp.Exponent`) rather
than the app, so test it on a signed build.

## 2. Bring its database up to date

The **Deploy migrations** workflow only deploys to West Coast Thunder's projects so far. For a new
club, apply the migrations with the Supabase CLI from a copy of the repository:

```bash
supabase link --project-ref <the club's project id>
FIRST_RUN_OK=true scripts/deploy-migrations.sh
```

A new club starts with no squads or teams. The first time the club's admin opens **Squads and
teams** (step 5), they choose a starting setup: **AMMNA State Teams** (West Coast Thunder's five
squads, squads on), **WA Netball League** (Mens, Opens, 21 & Under and Futures teams, squads off) or
**Blank**. Nothing needs setting in the app or its environment for this.

## 3. Add the club to the app

In `src/constants/clubs.ts`, add the club to `OtherClubs`:

```ts
{
  code: 'HAWKS', // what members type: capitals and digits
  name: 'Hawks Netball Club',
  supabaseUrl: 'https://<project id>.supabase.co',
  anonKey: '<Project Settings > API: the anon public key>',
},
```

The public key is meant to be public: it only reaches what the database's security rules allow.
Merge it and publish an update (`scripts/publish-update.sh production "Add Hawks"`). No new store
build is needed.

The other FirstPass apps keep their own club lists, so a club that records games or streams them
is added there too, with the same code, name, address and public key:

- **Vantage and Vision:** `packages/clubs/clubs.json` in the FirstPassVisionVantage repository,
  one list for both apps. They have no over-the-air updates, so the club appears in the next
  build of each, and in Vision on the web after **Deploy web**.
- **Studio:** `hqclubs.json` in the FirstPassStudio repository, in the next Studio release. The
  club's project also allows `http://127.0.0.1:*/**` as a redirect address, which Studio's
  sign-in uses.

## 4. Make the first admin

Nobody can approve the first admin from inside the app, so the club's database hands out a
one-time **setup code** instead. Nothing is typed into the SQL editor.

1. Make the code, with the club's database connection string (Supabase dashboard, **Connect**,
   session pooler, with the database password):

   ```bash
   CLUB_DB_URL='postgresql://...' scripts/first-admin-code.sh
   ```

   It prints a code such as `7KQ4-MD2P-XY9Z`, once. Only a hash is kept, so it can't be read
   back. It lasts 7 days; `scripts/first-admin-code.sh 14` makes one that lasts 14 (1 to 30).
   Running it again makes a new code and cancels the last.
2. Send the code privately to the person setting the club up.
3. They open the app, enter the club code, sign in with Google or Apple, tap **Request to join**,
   and enter their name and the code under **Setting up this club?**. The admin's areas (People, Club
   setup and the rest) appear in their Club tab.

The code works once, and only while the club has no approved admin. Once it has one, the script
refuses and the box is gone from the app: the admin approves everyone else, including other
admins, from **Members**. Five wrong codes in an hour lock that sign-in out for the rest of the
hour. `scripts/test-first-admin-code.sh` and `supabase/tests/first-admin-setup.sql` test it, and
the "Tests" workflow runs both.

## 5. Set up the club in the app

The admin opens the **Club** tab, then **Club setup** (Club brand, Club features and Club options), and sets:

- **Club name** and **short name**. The short name finds the club's teams in PlayHQ fixtures and
  names exported files.
- **Logo**: a square PNG with a see-through background.
- **Colours**: background, hero colour (buttons, links and highlights) and light or dark text.
  The preview shows how they look together and warns when they're hard to read.
- **Squads**: the starting setup in **Squads and teams** sets this, so it only needs changing for
  a Blank club. Switch off **Members join a squad first** if the club selects straight into teams,
  with final team athletes and training partners from the start. Squads and teams then becomes
  **Teams**.
- **Club features**: each feature is a switch. Attendance, Awards, Calendar, Captains' polls, Daily
  check-ins, Game goals, Injuries, Integrity training, Live streams, Messages, Session plans and
  Surveys start on; turn off any the club doesn't use. The rest start off until the admin turns
  them on, such as Selections, Season KPIs, Community hours, Tours and Chat groups (the user
  guide, [Club features](user-guide.md#club-features), lists them all). Nothing is deleted when a
  feature is off.

Then, still in the **Club** tab: set a **Club password** (Club setup), open **Squads and teams** (People) and choose a starting setup, add
**Calendars**, check **Absence reasons** (the starting list includes **West Coast Fever**, Western
Australia's Super Netball team: switch it off, or any other reason that isn't the club's, and add
the club's own), and approve members as they ask to join. **Club > People > Invite members** shows
the club's QR code, code and link to share. Members scan it or enter the code, sign in, and ask to
join with the club password.

The app icon, splash screen and app name are the same for every club. Inside the app there is no FirstPass logo: every screen carries the club's own look.
