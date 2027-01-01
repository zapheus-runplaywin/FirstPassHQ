# Push notifications

Members get a push notification when something new appears on their to-do list on Today, a
session plan is first shared with them, a message comes to them (or a copy of one sent to their
child), someone posts in one of their chat groups, an upcoming event they see changes, or a head
coach shares something with them in Selections. They also get one when they're approved, and a happy
birthday at 9 am while Celebration cards is on. Admins get one for each new join request.
Members turn to-dos, messages, chat group posts and event changes off separately in
**Your details**. The rules are in [docs/specs/notifications.md](specs/notifications.md).

## How it works

- The app registers each phone's Expo push token with the club's database when a member who is
  approved, or waiting for approval, signs in (`register_push_device`), along with the club code, so a tapped notification opens the
  club it came from.
- Every 5 minutes a `pg_cron` job in each club's database (`send-todo-pushes`) works out each
  member's to-do list with `member_todos`, which calls the same functions as Today, and
  sends anything new through Expo's free push service with `pg_net`. No server or paid service is
  involved.
- Nothing is sent between 8 pm and 7 am in the club's time zone (`club_settings.timezone`,
  `Australia/Perth` by default; `push_quiet_hours` is the one place that works it out). Several
  new to-dos go in one notification.
- A session plan shared with someone for the first time sends its own notification
  (`notify_session_plan_shared`), whatever their to-do switch says. It keeps the same quiet hours:
  a plan shared between 8 pm and 7 am is held (`session_plan_notices.push_held`), and a second job
  (`send-held-session-plan-pushes`, every 5 minutes) sends it at 7 am to everyone the plan is
  still shared with, several plans in one notification.
- Each to-do is sent once (`push_todo_log`). The first time a member's list is checked, or when they
  turn notifications back on, what's already on it is noted and not sent.
- `member_todos` mirrors `buildTodos` in `src/lib/todos.ts`. A new or changed to-do needs both, the
  database side in a new migration. `src/lib/__tests__/todo-push-parity.test.ts` fails when a
  to-do key in `buildTodos` has no `todo_key` in any migration.
- Messages (`20261130100000_message_push_notifications.sql`): every new copy of a message
  (`message_recipients`) starts with `push_due` true. A `pg_cron` job (`send-message-pushes`, every
  minute) runs `send_message_pushes`, which sends one notification per member for what's new and
  clears `push_due`. It keeps the quiet hours, drops anything older than 13 hours, and skips a
  copy that is read or archived, a post a coach removed, a post by someone the member blocked (not
  a parent's copy), a group the member hid, a member whose switch is off, and anything
  `is_message_recipient` wouldn't show them (`message_push_allowed` works this out as the member).
  The text names the sender or group and, for a parent's copy, the child; never the message's
  words. Android shows them in a **Messages** channel. Switches: `push_settings.messages` and
  `push_settings.chat`, read with `my_notification_settings()` and set with
  `set_message_notifications(kind, on)`.
- Four more `pg_cron` jobs keep the same quiet hours: `send-event-change-pushes` (every minute; an
  event's changes go 15 minutes after the last one, PUSH-8), `send-approval-pushes` (PUSH-9),
  `send-birthday-pushes` (9 am in the club's time zone, PUSH-10) and `send-selection-share-pushes`
  (PUSH-11), each every 5 minutes.

## What has to be set up once

Push notifications only reach installed builds (TestFlight, the Android APK or the stores), never
Expo Go or the web. Expo's push service needs the club app's Apple and Google credentials:

**iPhone (APNs).** Needs the paid Apple Developer account. The next iOS build asks whether to set up
push notifications: answer yes to "Setup Push Notifications for your project" and "Generating a new
Apple Push Notifications service key". EAS keeps the key. To do it without building, run
`npx eas-cli@latest credentials`, choose iOS, then the push notifications key.

**Android (Firebase Cloud Messaging).**

1. In the [Firebase console](https://console.firebase.google.com), create a project (free) and add
   an Android app with the package name `au.pivt.firstpass.hq`.
2. Download its `google-services.json`, put it in the repository root and add
   `"googleServicesFile": "./google-services.json"` under `android` in `app.json`. It holds public
   identifiers only, so it can be committed. Done for FirstPass HQ on 30 November 2026 (Firebase
   project `firstpass-hq`); `scripts/test-build-upload.py` checks the file is in the repository
   and in every build's upload.
3. In Firebase, open **Project settings > Service accounts**, click **Generate new private key** and
   keep the JSON file safe. Never commit it.
4. Upload that key to EAS: `npx eas-cli@latest credentials`, then **Android > production > Google
   Service Account > Manage your Google Service Account Key for Push Notifications (FCM V1) > Upload a
   new service account key**, or on expo.dev under **Credentials > Android > FCM V1 service account
   key**.
5. Make a new Android build. Adding `google-services.json` changes the native app, so an
   over-the-air update isn't enough.

Until these are done, the rest still works: the switch saves, phones register when they can, and
the database works out what to send.

## Checking it

In the Supabase SQL editor, `select * from cron.job where jobname like 'send-%';` shows the jobs, and `select * from cron.job_run_details order by start_time desc limit 5;` its last runs.
`select * from net._http_response order by created desc limit 5;` shows Expo's replies, including
any error about missing credentials.
