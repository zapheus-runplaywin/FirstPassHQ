# Screen speed

How fast FirstPass HQ's screens are at a club's size, how that is measured, and what keeps it that way (`docs/specs/engineering-rules.md`, ENG-14).

Matt, 21 December 2026: screens "do sometimes" feel slow. The club is 60 to 70 people, so no larger club is tested; the screens were timed against the 200-member sample club, which is about three times that, so anything slow at the club's size shows plainly.

## How it's measured

A screen is slow for two reasons: what the database does for each question, and how many times the phone waits for an answer before it can ask the next one. A phone in Perth is about 90 ms from the club's database in Sydney (more on mobile data), so each wait costs that much on top of whatever the database does, and questions asked in a chain add up.

**By hand, on the real app** (`tools/screen-speed/run.sh`): a database built from every migration with the 200-member sample club (`supabase/tests/setup/large-club.sql`) and a season of its content (`tools/screen-speed/fill.sql`: every feature on, a chat group for every squad and team with 80 posts each, about 1,700 messages to 43,000 recipients, a year each way of club nights, games and twice-weekly trainings for every team, and 90 days of check-ins, one in ten low). PostgREST answers the app's requests over it, as Supabase does. The web build opens in Chromium at phone size, signed in as each kind of member, with 90 ms added to every request and the page slowed four times, as on a mid-range phone. For each screen it records the requests, how many trips they took and how long until the last answer arrived.

**On every push** (`src/__tests__/screen-speed.test.tsx`): the real app's screens on the test backend, with every answer held until everything asked so far has been asked, then all let go together. The number of rounds is the trips the screen waits for, which doesn't depend on the computer running it. Each main screen has a budget of trips and questions for seven kinds of member, so a change that adds a wait or many questions fails on its branch. `supabase/tests/today-speed.sql` proves the database answers made faster still give exactly the answers they gave before.

## What was slow, and what changed (21 December 2026)

Opening the app on Today, on a simulated phone (90 ms a request, a phone's speed), before and after:

| Member | Before | After |
|---|---|---|
| Admin | 17.7 s, 92 questions, 5 trips | 2.7 s, 72 questions, 3 trips |
| Coach | 4.4 s, 65 questions, 3 trips | 1.9 s, 51 questions, 2 trips |
| Committee | 4.4 s, 66 questions, 4 trips | 2.0 s, 48 questions, 2 trips |
| Athlete | 3.8 s, 67 questions, 4 trips | 1.9 s, 49 questions, 2 trips |
| Parent | 3.7 s, 66 questions, 4 trips | 2.2 s, 48 questions, 2 trips |

The Calendar tab went from three trips to two (about 0.75 s to 0.6 s; admins 1.3 s to 1.1 s), and Me from about 0.9 s to 0.55 s. The other tabs didn't change. The whole-page times include drawing the page on a slowed phone; the trips in the browser count a request that started just after another finished as waiting for it, so they can read one higher than the held-answer count in the test.

What was slow:

1. **Community hours** (everyone, while Community hours is on): the card's answer took about 2 seconds, because three functions asked "can this member log hours for them?" of every member of the club, when only the member and their own children ever qualify. Now they ask only those (about 30 ms).
2. **Wellbeing flags** (admins, the Child Safety Officer, physios and anyone else who gets flags): the count on Today took 1.5 to 2.5 seconds, and 23 seconds when many check-ins were low. For each flagged athlete it asked every member of the club whether they hold the Child Safety Officer or Complaints Manager post, up to three times, and Postgres asked who gets an athlete's flags once for every low check-in instead of once for each athlete. Now each post's people are found from its holders and the admins, once, and the question is asked once for each athlete (about 0.2 s; 1.2 s in the 23-second case).
3. **Sign-in details asked twice**: every time the app opened it loaded the member's 15 sign-in questions twice, once from the saved session and again when supabase-js reported the same session to its listener, and Today's loads that depend on the member ran twice too. Now the second is skipped (a sign-in or refresh still loads them again).
4. **The calendar waited for itself**: the events (PlayHQ games, team events, events kept in HQ, tours, community hours) were asked only after the list of calendars and the squads' colours came back. Now they're all asked together and drawn with the colours once both arrive.
5. **Safeguarding contacts on Me** took about 0.3 s while a post was empty: it worked out who acts in each post three times, and asked every member whether they act before checking they were an admin. Now 10 ms.

All of these are backwards compatible: the database functions keep their names, arguments and answers, and the app changes work against a database that hasn't had the migration yet (they're just slower there).

## Opening a chat group (21 December 2026, later)

Matt: "Opening a group chat can take 0.5-2 seconds … 2 seconds is too much. Even on empty group chats with very few people in them."

Timed with `PLAN=tools/screen-speed/plan-group.json` (a small, empty group of a coach and one athlete), the database answered every question in under 0.1 s, and the group opened in two trips. The wait was the screen: it stayed blank until the slowest of the seven questions it asks as it opens had come back (the group, its posts, who is in it, whether reactions and files work there, the mute, the unread count), and opened while the Inbox was still loading it took 1.2 s.

| Opening the small group (phone in Perth) | Before | After |
|---|---|---|
| Coach, first time | 0.6 s | 0.4 s |
| Coach, again after the Inbox reloads | 1.2 s | 0.4 s |
| Athlete, first time | 0.5 s | 0.3 s |

The group now shows at the tap from what the Inbox and the last visit already know (`src/lib/chat-group-cache.ts`; MSG-24), and the database's answer replaces it when it comes. What's left is the phone drawing the screen.

## Still slower than the rest

Measured after the changes, in order of who it touches:

- **Messages tab, about 1.2 s on a phone**: the lists arrive in one trip, then the members' pictures are asked after them. `my_chat_groups` takes about 0.3 s for athletes and parents.
- **A coach's Team tab, about 0.9 s**: `athlete_attendance_summary` takes about 0.35 s.
- **Season KPIs on Today, 0.25 to 0.8 s** where a club turns them on (off by default): `season_kpi_people` works out each squad and team member's relation to the reader one by one.
- **An admin's calendar, 0.6 to 0.9 s**: `team_events_between` returns every team's events for a year each way.
- **Every tab asks the unread count again** when it opens (about 80 ms each).

None of these is worth a change on its own at the club's size; they're the next to look at if a screen still feels slow.

## Doing it again

```
npm run e2e:build
PGHOST=localhost PGUSER=postgres PGPASSWORD=... tools/screen-speed/run.sh 90 4 /tmp/after.json
```

`run.sh 0 1` leaves out the phone's distance and speed, to see the database and app alone. `SKIP_DB=1` reuses the last database, and `PLAN=<file>` times another plan, such as `plan-group.json`. A step with `see` (words) or `seeBox` (a box's placeholder) also times how long until the screen shows them. To compare with main, build main's web app into another folder, serve it, and pass `BASE` (see `tools/screen-speed/measure.cjs`). Run `VACUUM ANALYZE` after changing the data, or the timings are far off.
