# Notifications

**Rule prefix:** PUSH

## Intent

Members are told on their phone about what needs them, and choose which kinds they get, apart from what is about safety, which always comes: their to-dos, a daily reminder of a check-in or daily actions still to do, new messages and chat posts, a shared session plan, changes to upcoming events they see, a join request for admins, that they've been approved, and a happy birthday on the day. Notifications show on a locked phone and their text leaves the club's database, so they never carry anything private: no message words, injury details, check-in notes or reviewers' notes. And they respect people's nights: nothing between 8 pm and 7 am in the club's time zone. Push notifications are sent through Expo's push service from the club's database (pg_cron and pg_net), with no server of our own.

## Rules

### PUSH-1 Quiet hours, 8 pm to 7 am club time
Nothing is sent between 8 pm and 7 am in the club's time zone (CLUB-6). To-dos still there at 7 am go out then, in one notification; a session plan shared in the quiet hours is held until 7 am, and nobody it's no longer shared with by then is told; a message waits for 7 am; event changes wait for 7 am. The quiet hours are worked out in one place.
- Decided: Matt, 12 November 2026 (#84); session plans 20 November 2026 (#260); messages 30 November (#342); event changes 4 December 2026
- Code: `db:push_quiet_hours`, `db:send_todo_pushes`, `db:send_held_session_plan_pushes`, `db:send_message_pushes`, `db:send_event_change_pushes`, `db:send_daily_reminder_pushes`
- Tests: `supabase/tests/daily-reminders.sql::nothing in the quiet hours`, `supabase/tests/session-plan-quiet-hours.sql::a Sydney club: 6:30 pm in Perth is 8:30 pm there, quiet`, `supabase/tests/session-plan-quiet-hours.sql::the to-do job sends nothing at 9 pm`, `supabase/tests/session-plan-quiet-hours.sql::nothing is sent or forgotten until the quiet hours end`, `supabase/tests/message-push-notifications.sql::at 9 pm nothing is sent`, `supabase/tests/event-change-pushes.sql::it waits for 7 am`
- Guide: [To-do notifications](../user-guide.md#to-do-notifications)
- Manual: `todo-notifications`

### PUSH-2 A notification never carries private words
Notifications never include a message's words, injury details, check-in notes or reviewers' notes, or an event's name or note: only who a message is from, the group, and for a parent the child it was sent to; for an event, its kind, squad, team or calendar, and day and time. A rehab to-do for the athlete or their family never says it's about rehab or an injury (INJ-21). A tapped notification opens the right thing in the right club (every push carries the club's code).
- Decided: Matt, 12 November 2026 (#84); messages 30 November 2026 (#342); events 4 December 2026; rehab, Matt, 2 January 2027 ("Yes, worded neutrally")
- Code: `db:send_message_pushes`, `db:member_todos`, `db:send_event_change_pushes`, `src/lib/push.ts`
- Tests: `supabase/tests/event-change-pushes.sql::no notification has an event''s name or note`, `supabase/tests/event-change-pushes.sql::it opens in the club it came from, on the calendar channel`, `supabase/tests/message-push-notifications.sql::no notification has the message`, `supabase/tests/message-push-notifications.sql::it opens the message, in the club it came from`, `supabase/tests/todo-push-notifications.sql::the check-in note never goes in a notification`, `supabase/tests/rehab-exercises.sql::no notification says rehab, injury, exercise or where it hurts`, `supabase/tests/todo-push-notifications.sql::the token carries the club`
- Guide: [Message and chat group notifications](../user-guide.md#message-and-chat-group-notifications)
- Manual: `message-notifications`

### PUSH-3 To-do notifications match the app's to-do list
Every 5 minutes each member's to-do list is worked out with the same rules the app uses, and anything new is pushed. The database's list (`member_todos`) must cover every to-do the app's list (`buildTodos`) shows, apart from a named list of exceptions; a test fails when they drift apart.
- Decided: Matt, 12 November 2026 (#84); the missing ones added 30 November 2026 (#342)
- Code: `db:member_todos`, `src/lib/todos.ts`, `src/lib/member-todos.ts`
- Tests: `src/lib/__tests__/todo-push-parity.test.ts::push notifications cover every to-do`, `src/lib/__tests__/todo-push-parity.test.ts::the exceptions are still to-dos`, `src/lib/__tests__/member-todos.test.ts`, `src/lib/__tests__/todos.test.ts`, `src/lib/__tests__/todos.property.test.ts`, `supabase/tests/todo-push-notifications.sql`
- Guide: [To-do notifications](../user-guide.md#to-do-notifications)
- Manual: `todo-notifications`

### PUSH-4 Messages and chat posts
One notification per member for what's new: their messages, a parent's copies of their child's messages, and chat group posts. Never for a copy already read or archived, a removed post, a post by someone they blocked (a parent's copy still comes), a muted or hidden group, or anything the app wouldn't show them (guests, locked children, stood-down roles). Anything not sent within 13 hours is dropped, so a stopped job never sends a backlog. Reactions send nothing. A notice HQ sends by itself is titled **HQ notification**, never "Message from" (MSG-21).
- Decided: Matt, 30 November 2026 (#342: "Let's turn on notifications"); reactions 1 December (#348); HQ notifications 13 December 2026 (MSG-21)
- Code: `db:send_message_pushes`, `db:message_push_allowed`
- Tests: `supabase/tests/message-push-notifications.sql::a message waiting more than 13 hours is never sent`, `supabase/tests/message-push-notifications.sql::Emery archived it: not told`, `supabase/tests/message-push-notifications.sql::Emery blocked Casey: not told about Casey`, `supabase/tests/message-push-notifications.sql::everyone but Alex, who sent it`, `supabase/tests/message-push-notifications.sql::so does the parent''s`
- Guide: [Message and chat group notifications](../user-guide.md#message-and-chat-group-notifications)
- Manual: `message-notifications`

### PUSH-5 Members choose which kinds they're told about
**Notifications**, in Me & Help, has a switch for each kind: Messages, Chat group posts, Event changes, Check-ins and streaks, Goals and KPIs, Awards and surveys, Selections and session plans, Community hours, Tours, Club jobs (integrity training, the code of conduct, policies, absences to review, join requests and record keeping) and Birthdays. All are on until changed, each saves on its own, and a member sees only the ones their roles and the club's features can send them (guests and temporary helpers have no Messages or Chat group posts). The database decides what is sent, so an older app or a second phone can't get round a switch. A switch stops only the notification: the to-do or message is still in the app, and turning a kind back on never sends what built up. A member under 18 sets their own; a parent sets only their own and neither sees the other's. What is about safety has no switch (PUSH-12). A member who had turned To-do notifications off before this starts with every to-do kind off. An older app's To-do switch still works: it turns every to-do kind on or off. Every approved member's phone registers, whatever is off, so safety can reach them; someone signed out or not approved doesn't, except someone waiting for approval, so they can be told when they're approved (PUSH-9), who gets nothing else until then. One phone's token belongs to one member at a time; signing out releases it.
- Decided: Matt, 2 January 2027, thread "Let members turn off notification types" ("Enable the member to turn off certain notifications under “Me and Help”"; the child sets their own; "Split tours and community hours / Put streaks and check ins together. / But have goals and KPIs separate."). Goals and KPIs sharing one switch is Claude's reading of the last, and where the code of conduct and absences to review sit is Claude's choice, both put to Matt in the pull request
- Decided: guests and helpers 1 December 2026 (#359); tokens #101; waiting members register, Matt, 17 December 2026 ("Yes let's make that change", to telling members when they're approved)
- Superseded: four switches in Your details, to-dos, messages, chat groups and event changes (Matt, 12 November, 30 November and 4 December 2026), where one To-do switch also silenced concerns; and "a member who turned everything off doesn't register a phone" (12 November 2026), because safety notifications have to reach them
- Superseded: "a member waiting for approval doesn't register a phone" (12 November 2026), because Matt asked for members to be told when they're approved
- Code: `supabase/migrations/20270102200000_notification_kinds.sql`, `db:push_kind_on`, `db:push_todo_kind`, `db:my_notification_kinds`, `db:set_notification_kind`, `db:set_todo_notifications`, `db:register_push_device`, `db:unregister_push_token`, `src/app/notifications.tsx`, `src/lib/notification-kinds.ts`, `src/lib/push.ts`
- Tests: `supabase/tests/notification-kinds.sql`, `supabase/tests/notification-kinds.sql::one goes off on its own`, `supabase/tests/notification-kinds.sql::nothing of the kinds they turned off`, `supabase/tests/notification-kinds.sql::turned back on, what built up isn''t sent`, `supabase/tests/notification-kinds.sql::the old To-do switch turns off every kind of to-do`, `supabase/tests/event-change-pushes.sql::not to Kai, who turned it off`, `src/__tests__/notifications-screen.test.tsx::gives an athlete in a club that uses everything all eleven, in order`, `src/__tests__/notifications-screen.test.tsx::gives a child under 18 their own`, `src/__tests__/notifications-screen.test.tsx::leaves out what the club doesn’t use, and says only what’s left`, `src/lib/__tests__/push.test.tsx::a failed save puts the switch back`, `supabase/tests/message-push-notifications.sql::all three on until changed`, `supabase/tests/message-push-notifications.sql::only messages are off`, `supabase/tests/security-follow-ups.sql::another member cannot take it`, `supabase/tests/security-follow-ups.sql::signing out releases it`, `src/lib/__tests__/push.test.tsx::someone waiting for approval registers`, `src/lib/__tests__/push.test.tsx::nobody %s registers`, `supabase/tests/approval-pushes.sql::waiting members get no to-do or approval notifications`
- Guide: [Choosing your notifications](../user-guide.md#choosing-your-notifications)
- Manual: `choosing-notifications`

### PUSH-6 Admins are told about join requests
Admins are pushed when someone asks to join, unless they turned **Club jobs** off (PUSH-5).
- Decided: Matt, 7 October 2026 (#21); its switch, 2 January 2027
- Superseded: it followed the one To-do notifications switch (7 October 2026)
- Code: `db:notify_admins_of_join_request`
- Tests: `supabase/tests/todo-push-notifications.sql`, `supabase/tests/notification-kinds.sql::no join request for an admin with Club jobs off`
- Guide: [Approving members](../user-guide.md#approving-members)
- Manual: `approving-members`

### PUSH-7 Push needs a new build to change; the keys are set up by hand
Push uses an Apple push key and Android's Firebase settings (`docs/push-notifications.md`). Changing how the app registers for push needs a new build, not an OTA update.
- Decided: Matt, 30 November 2026 (#342, #343)
- Code: `docs/push-notifications.md`
- Tests: `src/lib/__tests__/push.test.tsx::makes a Messages channel on Android`
- Manual: `message-notifications`

### PUSH-8 Event changes: one notification, 15 minutes after the last change
When an upcoming squad, team or in-app calendar event is cancelled, put back on, removed, or moves to another day, time or place, the people who see it in the app are told: the squad's or team's members and its athletes' verified parents (coaches and managers only, for a "coaches and managers only" event), or the calendar's audience. Nothing is sent until 15 minutes pass with no more changes to that squad, team or calendar, or an hour after its first change; then each member gets one notification for everything ready. Cancelled and put back on within the wait sends nothing. A new name, kind or note, a new event, a suggestion, an accepted suggestion and an event that has started send nothing, and neither does an event that has started by the time it would go. The person who made the change isn't told, nor is an admin who sees the event only because they're an admin. Anything not sent within 13 hours is dropped.
- Decided: Matt, 4 December 2026 ("make sure there is not too many alerts. A push per change is okay, but maybe delay it by 15 mins just in case there are more changes and group if there have been more than one event changed rather than one per change")
- Code: `db:note_team_event_change`, `db:note_hq_event_change`, `db:event_change_push_allowed`, `db:event_push_when`, `db:send_event_change_pushes`
- Tests: `supabase/tests/event-change-pushes.sql::5 minutes on, nothing is sent`, `supabase/tests/event-change-pushes.sql::to the squad''s members and Jordan''s parents: not the head coach who cancelled it, the lapsed coach, the admins, the committee or another squad`, `supabase/tests/event-change-pushes.sql::nothing is sent`, `supabase/tests/event-change-pushes.sql::one notification each, saying it all`, `supabase/tests/event-change-pushes.sql::an hour after the first change it goes anyway`, `supabase/tests/event-change-pushes.sql::to the other coach and the manager only`, `supabase/tests/event-change-pushes.sql::14 hours on, it''s too old to send`, `supabase/tests/event-change-pushes.sql::a new name or note notes nothing`, `supabase/tests/event-change-pushes.sql::a suggestion is nobody else''s news`, `supabase/tests/event-change-pushes.sql::to everyone the club calendar is shown to, but the admin who cancelled it`
- Guide: [Event change notifications](../user-guide.md#event-change-notifications)
- Manual: `event-notifications`

### PUSH-9 Members are told when they're approved
When an admin approves someone whose phone is registered (PUSH-5), they get one notification, "You're approved", naming the club and nothing else; a tap opens the app, which loads their membership again, and so does the waiting screen if it's open when the notification comes. Approved in the quiet hours, it goes at 7 am (PUSH-1), unless they've opened the app approved by then. A child under 18 approved before a verified parent or guardian is linked is locked out, so they're told once the link unlocks them, not before. Rejected before it goes, or not sent within 30 days, it's forgotten. Someone with no phone registered when approved (an older app) isn't told.
- Decided: Matt, 17 December 2026 ("Yes let's make that change", to telling members when they're approved)
- Code: `db:note_member_approved`, `db:send_approval_pushes`, `db:register_push_device`, `src/lib/push.ts`
- Tests: `supabase/tests/approval-pushes.sql::Quinn is told at once, and nobody else`, `supabase/tests/approval-pushes.sql::it names the club and nothing else`, `supabase/tests/approval-pushes.sql::Riley, with no phone, isn''t noted`, `supabase/tests/approval-pushes.sql::Sasha is told at 7 am, not Val, who opened the app`, `supabase/tests/approval-pushes.sql::Taylor, 14 with no parent linked, is locked out: not told yet`, `supabase/tests/approval-pushes.sql::Taylor is told once Logan is linked`, `supabase/tests/approval-pushes.sql::Uma, rejected before 7 am, isn''t told`, `supabase/tests/approval-pushes.sql::a notice waiting more than 30 days is never sent`, `src/lib/__tests__/push.test.tsx::loads their membership again, then opens the app`, `src/lib/__tests__/push.test.tsx::the waiting screen loads their membership again`
- Guide: [Wait for approval](../user-guide.md#wait-for-approval)
- Manual: `approving-members`

### PUSH-10 Happy birthday at 9 am
On a member's birthday their phone gets one notification at 9 am in the club's time zone, "Happy birthday!", from the club. A child's verified parents and guardians get one too, "A birthday in your family today", until the child turns 18. It goes to the people who get the birthday card on Today (UI-21) and nobody else, and only while **Celebration cards** is on for them. It never gives a child's name, a date or an age. Each person gets one a day at most. If the job was stopped it catches up until midday, then sends nothing. The **Birthdays** switch turns it off (PUSH-5). Christmas and New Year send nothing.
- Decided: Matt, 24 December 2026 ("Let's have the notification go out at 9am to be safe and just do happy birthday"). Telling a child's parents without the child's name and catching up until midday were chosen in the build and put to Matt in its pull request; its own switch, Matt, 2 January 2027 (the list of switches)
- Superseded: no switch of its own (24 December 2026)
- Code: `db:send_birthday_pushes`, `db:my_childrens_birthdays`
- Tests: `supabase/tests/birthday-pushes.sql::off by default: nobody is told`, `supabase/tests/birthday-pushes.sql::at 9 am: Alex, Jordan and Jordan''s verified parent and guardian, nobody else`, `supabase/tests/birthday-pushes.sql::5 minutes later, nobody is told twice`, `supabase/tests/birthday-pushes.sql::nothing before 9 am`, `supabase/tests/birthday-pushes.sql::but not from midday`, `supabase/tests/birthday-pushes.sql::no notification names a child, or gives a date or an age`, `supabase/tests/birthday-pushes.sql::an unverified parent isn''t told`, `supabase/tests/birthday-pushes.sql::nor someone who turned every notification off`, `supabase/tests/birthday-pushes.sql::an adult''s parents aren''t told`, `supabase/tests/birthday-pushes.sql::pilot teams only: Alex, an admin, is told, not Jordan outside the pilot`
- Guide: [Celebration cards](../user-guide.md#celebration-cards)
- Manual: `celebration-cards`

### PUSH-11 Something new in Selections
When a head coach shares feedback or parts of their signed summary with an athlete (SEL-24), the athlete and, for a child under 18, their verified parents and guardians get one notification, "There's something new in Selections", all in the same run. It says nothing else: no name, round or coach, and no word of what was shared. A tap opens Selection. It goes only to someone who can open and read what was shared, worked out as them, so a child locked out until a parent is verified, an unverified parent and anyone outside the round aren't told. Taken back before it goes, nobody is told. It goes within about 5 minutes and keeps the quiet hours (PUSH-1); several things shared, or two children, are one notification each person. It follows the **Selections and session plans** switch (PUSH-5).
- Decided: Matt, 27 December 2026 ("All 14 changes", selections review item 11); its switch, 2 January 2027
- Superseded: it followed the one To-do notifications switch (27 December 2026)
- Code: `db:note_selection_shared`, `db:send_selection_share_pushes`
- Tests: `supabase/tests/selection-share.sql::at 7 am the child and each verified parent are told in the same run, once each, and the unverified one isn''t`, `supabase/tests/selection-share.sql::it says only that there is something new`, `supabase/tests/selection-share.sql::nothing goes at 9 pm`, `supabase/tests/selection-share.sql::nobody is told about something taken back first`, `supabase/tests/selection-share.sql::neither a locked child nor their unverified parent is told`, `supabase/tests/selection-share.sql::someone who turned To-do notifications off isn''t told`, `supabase/tests/selection-share.sql::nobody is told about a draft`
- Guide: [To-do notifications](../user-guide.md#to-do-notifications)
- Manual: `todo-notifications`

### PUSH-12 What is about safety always comes
No switch turns these off: concerns and their clocks, blocks in chat groups and message access; Working With Children Checks, exemptions and missing safeguarding posts; injuries, rehab exercises included (INJ-22), and medical details; wellbeing, check-in and training load flags; missing guardians and dates of birth, and members turning 18; a parent's consents, their copies of messages and group posts sent to their child, and HQ's own notices. The Notifications screen says so above the switches. A new to-do counts as safety until someone gives it a kind, and a test fails until they decide. Only the phone's own settings can stop them, and then the screen says so.
- Decided: Matt, 2 January 2027, thread "Let members turn off notification types" (picked "Everything about safety": concerns, checks, injuries and medical, wellbeing flags, parents' consents and copies, HQ safeguarding notices)
- Code: `db:push_todo_kind`, `db:send_todo_pushes`, `db:send_message_pushes`, `src/app/notifications.tsx`
- Tests: `supabase/tests/notification-kinds.sql::no safety to-do has a kind`, `supabase/tests/notification-kinds.sql::an admin with everything off is still told about a concern`, `supabase/tests/notification-kinds.sql::but is told about the copy of their child''s`, `supabase/tests/notification-kinds.sql::and about an HQ notification`, `supabase/tests/notification-kinds.sql::a to-do nobody has sorted is always sent`, `src/lib/__tests__/todo-push-parity.test.ts::each to-do can be turned off or always comes`, `src/lib/__tests__/push.test.tsx::a member who turned every kind off still registers, for the safety ones`, `src/__tests__/notifications-screen.test.tsx::tells a %s that safety always comes through, with no switch for it`
- Guide: [Choosing your notifications](../user-guide.md#choosing-your-notifications)
- Manual: `choosing-notifications`

### PUSH-13 One daily reminder, in the morning, the afternoon or both
The day's check-in and the day's daily actions (TODO-8) come as one reminder, at 7 am, 4 pm or both in the club's time zone, as the member picks under **Check-ins and streaks**; morning until they change it. Nothing is sent when everything is done, and with both, the afternoon one holds only what is left. It gives the number of daily actions, never their names, and never says a day was missed. Rest days, paused actions, actions the member said they won't do today (TODO-11), a feature that is off and a locked child send nothing. An action added or carried on after the time waits for the next one. Members under 18 get it too, and can turn it off.
- Decided: Matt, 2 January 2027, thread "Let members turn off notification types" ("Have notifications but allow the user to configure if it is sent in the morning or afternoon or both. Don’t send if actioned already of course."). 7 am, 4 pm, morning to start with, and covering the check-in as well as streaks are Claude's choices, put to Matt in the pull request
- Superseded: the check-in came with the other to-dos, once a day, and streaks sent nothing (TODO-8)
- Code: `db:send_daily_reminder_pushes`, `db:my_daily_reminders`, `db:set_daily_reminders`, `src/app/notifications.tsx`
- Tests: `supabase/tests/daily-reminders.sql`, `supabase/tests/daily-reminders.sql::at 7 am only Kai, whose check-in is still to do`, `supabase/tests/daily-reminders.sql::morning: Jordan and Kai, counted and never named`, `supabase/tests/daily-reminders.sql::ticked off before 7 am: Jordan isn''t told`, `supabase/tests/daily-reminders.sql::Kai''s afternoon one leaves out the check-in done since`, `supabase/tests/daily-reminders.sql::a paused action isn''t sent`, `supabase/tests/daily-reminders.sql::a locked child isn''t told`, `src/__tests__/notifications-screen.test.tsx::lets them pick morning, afternoon or both while check-ins are on`
- Guide: [Check-in and streak reminders](../user-guide.md#check-in-and-streak-reminders)
- Manual: `choosing-notifications`
